import { createHash } from "node:crypto";
import sharp from "sharp";
import {
  MEDIA_LIMITS,
  type ImageContentType,
} from "./media-policy.js";

const FORMAT_CONTENT_TYPE: Record<string, ImageContentType> = {
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

function readExifOrientation(tiff: Buffer): number | null {
  try {
    if (tiff.length < 8) return null;
    const littleEndian =
      tiff[0] === 0x49 && tiff[1] === 0x49
        ? true
        : tiff[0] === 0x4d && tiff[1] === 0x4d
          ? false
          : null;
    if (littleEndian === null) return null;
    const u16 = (offset: number) =>
      littleEndian ? tiff.readUInt16LE(offset) : tiff.readUInt16BE(offset);
    const u32 = (offset: number) =>
      littleEndian ? tiff.readUInt32LE(offset) : tiff.readUInt32BE(offset);
    if (u16(2) !== 42) return null;
    const ifdOffset = u32(4);
    if (ifdOffset + 2 > tiff.length) return null;
    const entries = u16(ifdOffset);
    for (let index = 0; index < entries; index += 1) {
      const entry = ifdOffset + 2 + index * 12;
      if (entry + 12 > tiff.length) return null;
      if (u16(entry) !== 0x0112) continue;
      if (u16(entry + 2) !== 3 || u32(entry + 4) !== 1) return null;
      const orientation = u16(entry + 8);
      return orientation >= 1 && orientation <= 8 ? orientation : null;
    }
    return null;
  } catch {
    return null;
  }
}

function minimalOrientationTiff(orientation: number): Buffer {
  const tiff = Buffer.alloc(26);
  Buffer.from("II", "ascii").copy(tiff, 0);
  tiff.writeUInt16LE(42, 2);
  tiff.writeUInt32LE(8, 4);
  tiff.writeUInt16LE(1, 8);
  tiff.writeUInt16LE(0x0112, 10);
  tiff.writeUInt16LE(3, 12);
  tiff.writeUInt32LE(1, 14);
  tiff.writeUInt16LE(orientation, 18);
  tiff.writeUInt32LE(0, 22);
  return tiff;
}

function jpegOrientationSegment(orientation: number): Buffer {
  const payload = Buffer.concat([
    Buffer.from("Exif\0\0", "binary"),
    minimalOrientationTiff(orientation),
  ]);
  const segment = Buffer.alloc(payload.length + 4);
  segment[0] = 0xff;
  segment[1] = 0xe1;
  segment.writeUInt16BE(payload.length + 2, 2);
  payload.copy(segment, 4);
  return segment;
}

function stripJpegMetadata(input: Buffer): Buffer {
  if (input.length < 4 || input[0] !== 0xff || input[1] !== 0xd8) {
    throw new Error("Malformed JPEG container.");
  }
  const output: Buffer[] = [input.subarray(0, 2)];
  let offset = 2;
  let orientation: number | null = null;
  let orientationWritten = false;
  let sawScan = false;
  let sawEnd = false;

  const writeOrientation = () => {
    if (orientation && orientation !== 1 && !orientationWritten) {
      output.push(jpegOrientationSegment(orientation));
      orientationWritten = true;
    }
  };

  while (offset < input.length) {
    const markerStart = offset;
    if (input[offset] !== 0xff) throw new Error("Malformed JPEG marker sequence.");
    while (offset < input.length && input[offset] === 0xff) offset += 1;
    if (offset >= input.length) throw new Error("Truncated JPEG marker.");
    const marker = input[offset];

    if (marker === 0xd9) {
      writeOrientation();
      output.push(input.subarray(markerStart, offset + 1));
      offset += 1;
      sawEnd = true;
      break;
    }
    if (marker === 0xd8) throw new Error("Unexpected nested JPEG start marker.");
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      output.push(input.subarray(markerStart, offset + 1));
      offset += 1;
      continue;
    }
    if (offset + 2 >= input.length) throw new Error("Truncated JPEG segment length.");
    const segmentLength = input.readUInt16BE(offset + 1);
    if (segmentLength < 2) throw new Error("Invalid JPEG segment length.");
    const segmentEnd = offset + 1 + segmentLength;
    if (segmentEnd > input.length) throw new Error("Truncated JPEG segment.");
    const payload = input.subarray(offset + 3, segmentEnd);

    if (marker === 0xe1 && payload.subarray(0, 6).toString("binary") === "Exif\0\0") {
      orientation = readExifOrientation(payload.subarray(6)) ?? orientation;
    }

    const isApp = marker >= 0xe0 && marker <= 0xef;
    const keepJfif = marker === 0xe0 && payload.subarray(0, 5).toString("ascii") === "JFIF\0";
    const keepIcc = marker === 0xe2 && payload.subarray(0, 12).toString("binary") === "ICC_PROFILE\0";
    const keepAdobe = marker === 0xee && payload.subarray(0, 5).toString("ascii") === "Adobe";
    const isComment = marker === 0xfe;
    const keep = (!isApp && !isComment) || keepJfif || keepIcc || keepAdobe;
    if (marker === 0xda) {
      writeOrientation();
      output.push(input.subarray(markerStart, segmentEnd));
      sawScan = true;
      let scanOffset = segmentEnd;
      let cursor = scanOffset;
      while (cursor < input.length) {
        if (input[cursor] !== 0xff) {
          cursor += 1;
          continue;
        }
        let markerOffset = cursor + 1;
        while (markerOffset < input.length && input[markerOffset] === 0xff) markerOffset += 1;
        if (markerOffset >= input.length) throw new Error("Truncated JPEG entropy data.");
        const scanMarker = input[markerOffset];
        if (scanMarker === 0x00 || (scanMarker >= 0xd0 && scanMarker <= 0xd7)) {
          cursor = markerOffset + 1;
          continue;
        }
        output.push(input.subarray(scanOffset, cursor));
        offset = cursor;
        break;
      }
      if (cursor >= input.length) throw new Error("JPEG scan is missing an end marker.");
      continue;
    }
    if (keep) {
      if (isApp && marker !== 0xe0) writeOrientation();
      output.push(input.subarray(markerStart, segmentEnd));
    }
    offset = segmentEnd;
  }

  if (!sawScan || !sawEnd) throw new Error("JPEG is missing image data or its EOI marker.");
  if (offset !== input.length) throw new Error("JPEG contains trailing bytes after EOI.");
  writeOrientation();
  return Buffer.concat(output);
}

function crc32(data: Buffer): number {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const typeBytes = Buffer.from(type, "ascii");
  const header = Buffer.alloc(4);
  header.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBytes, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([header, typeBytes, data, crc]);
}

function stripPngMetadata(input: Buffer): Buffer {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (input.length < 20 || !input.subarray(0, 8).equals(signature)) {
    throw new Error("Malformed PNG container.");
  }

  const safeAncillary = new Set(["tRNS", "gAMA", "cHRM", "sRGB", "iCCP", "sBIT", "pHYs", "bKGD"]);
  const critical = new Set(["IHDR", "PLTE", "IDAT", "IEND"]);
  const chunks: Array<{ type: string; raw: Buffer; data: Buffer }> = [];
  let offset = 8;
  let orientation: number | null = null;
  let sawHeader = false;
  let sawEnd = false;
  let sawData = false;

  while (offset + 12 <= input.length) {
    const length = input.readUInt32BE(offset);
    const end = offset + 12 + length;
    if (end > input.length) throw new Error("Truncated PNG chunk.");
    const type = input.subarray(offset + 4, offset + 8).toString("ascii");
    if (!/^[A-Za-z]{4}$/.test(type)) throw new Error("Invalid PNG chunk type.");
    const data = input.subarray(offset + 8, offset + 8 + length);
    const raw = input.subarray(offset, end);
    if (!sawHeader && type !== "IHDR") throw new Error("PNG IHDR must be the first chunk.");
    if (type === "IHDR") {
      if (sawHeader || length !== 13) throw new Error("Invalid PNG IHDR.");
      sawHeader = true;
    }
    if (type === "eXIf") orientation = readExifOrientation(data) ?? orientation;
    if (type === "IDAT") sawData = true;
    if (type === "IEND") {
      if (length !== 0) throw new Error("Invalid PNG IEND.");
      sawEnd = true;
    }
    if (critical.has(type) || safeAncillary.has(type) || type === "eXIf") {
      chunks.push({ type, raw, data });
    } else if ((type.charCodeAt(0) & 0x20) === 0) {
      throw new Error("Unsupported critical PNG chunk.");
    }
    offset = end;
    if (sawEnd) break;
  }
  if (!sawHeader || !sawData || !sawEnd) throw new Error("PNG is incomplete.");
  if (offset !== input.length) throw new Error("PNG contains trailing or malformed bytes.");

  const output: Buffer[] = [input.subarray(0, 8)];
  let orientationWritten = false;
  for (const chunk of chunks) {
    if (chunk.type === "eXIf") continue;
    if (chunk.type === "IDAT" && orientation && orientation !== 1 && !orientationWritten) {
      output.push(pngChunk("eXIf", minimalOrientationTiff(orientation)));
      orientationWritten = true;
    }
    output.push(chunk.raw);
  }
  return Buffer.concat(output);
}

function webpChunk(type: string, data: Buffer): Buffer {
  const header = Buffer.alloc(8);
  header.write(type, 0, 4, "ascii");
  header.writeUInt32LE(data.length, 4);
  const padding = data.length % 2 === 1 ? Buffer.from([0]) : Buffer.alloc(0);
  return Buffer.concat([header, data, padding]);
}

function stripWebpMetadata(input: Buffer): Buffer {
  if (
    input.length < 16 ||
    input.subarray(0, 4).toString("ascii") !== "RIFF" ||
    input.subarray(8, 12).toString("ascii") !== "WEBP" ||
    input.readUInt32LE(4) + 8 !== input.length
  ) {
    throw new Error("Malformed WebP container.");
  }
  const chunks: Array<{ type: string; data: Buffer }> = [];
  let offset = 12;
  let orientation: number | null = null;
  while (offset + 8 <= input.length) {
    const type = input.subarray(offset, offset + 4).toString("ascii");
    const length = input.readUInt32LE(offset + 4);
    const end = offset + 8 + length;
    const paddedEnd = end + (length % 2);
    if (paddedEnd > input.length) throw new Error("Truncated WebP chunk.");
    const data = input.subarray(offset + 8, end);
    if (type === "ANIM" || type === "ANMF") throw new Error("Animated WebP images are not supported.");
    if (type === "EXIF") {
      const tiff = data.subarray(0, 6).toString("binary") === "Exif\0\0" ? data.subarray(6) : data;
      orientation = readExifOrientation(tiff) ?? orientation;
    }
    chunks.push({ type, data });
    offset = paddedEnd;
  }
  if (offset !== input.length) throw new Error("WebP contains trailing or malformed bytes.");

  const extended = chunks.find((chunk) => chunk.type === "VP8X");
  const imageChunk = chunks.some((chunk) => chunk.type === "VP8 " || chunk.type === "VP8L");
  if (!imageChunk) throw new Error("WebP image data is missing.");
  const filtered: Buffer[] = [];
  const preserveOrientation = Boolean(orientation && orientation !== 1 && extended);
  for (const chunk of chunks) {
    if (chunk.type === "EXIF" || chunk.type === "XMP ") continue;
    if (chunk.type === "VP8X") {
      const data = Buffer.from(chunk.data);
      if (data.length !== 10) throw new Error("Invalid WebP extended header.");
      if ((data[0] & 0x02) !== 0) throw new Error("Animated WebP images are not supported.");
      data[0] &= ~(0x08 | 0x04);
      if (preserveOrientation) data[0] |= 0x08;
      filtered.push(webpChunk("VP8X", data));
      continue;
    }
    if (["VP8 ", "VP8L", "ALPH", "ICCP"].includes(chunk.type)) {
      filtered.push(webpChunk(chunk.type, chunk.data));
    }
  }

  if (preserveOrientation) {
    const imageIndexes = filtered
      .map((chunk, index) => ({ type: chunk.toString("ascii", 0, 4), index }))
      .filter((item) => item.type === "VP8 " || item.type === "VP8L")
      .map((item) => item.index);
    const position = imageIndexes.length ? Math.max(...imageIndexes) + 1 : filtered.length;
    const minimalExif = Buffer.concat([
      Buffer.from("Exif\0\0", "binary"),
      minimalOrientationTiff(orientation!),
    ]);
    filtered.splice(position, 0, webpChunk("EXIF", minimalExif));
  }
  const body = Buffer.concat([Buffer.from("WEBP", "ascii"), ...filtered]);
  const riffHeader = Buffer.alloc(8);
  Buffer.from("RIFF", "ascii").copy(riffHeader, 0);
  riffHeader.writeUInt32LE(body.length, 4);
  return Buffer.concat([riffHeader, body]);
}

/**
 * Removes GPS, camera/device, comments, XMP, IPTC, and textual metadata without
 * decoding and re-encoding the compressed image stream. EXIF orientation is
 * preserved as a minimal orientation-only tag so phone photos keep their
 * display orientation. Pixel data is not resized, cropped, or recompressed.
 */
export function stripImageMetadata(
  input: Buffer,
  contentType: ImageContentType,
): Buffer {
  if (contentType === "image/jpeg") return stripJpegMetadata(input);
  if (contentType === "image/png") return stripPngMetadata(input);
  return stripWebpMetadata(input);
}

export type VerifiedImage = {
  contentType: ImageContentType;
  byteSize: number;
  originalByteSize: number;
  width: number;
  height: number;
  sha256: string;
  sanitizedBuffer: Buffer;
};

/** Performs a bounded full decode with sharp, then losslessly strips metadata. */
export async function verifyImageBuffer(
  input: Buffer,
  expectedContentType: ImageContentType,
): Promise<VerifiedImage> {
  if (!Buffer.isBuffer(input) || input.byteLength < 16) {
    throw new Error("The uploaded file is empty or too small to be an image.");
  }
  if (input.byteLength > MEDIA_LIMITS.maxFileBytes) {
    throw new Error("Image exceeds the 4 MB file limit.");
  }

  try {
    const image = sharp(input, {
      failOn: "error",
      limitInputPixels: MEDIA_LIMITS.maxImagePixels,
      sequentialRead: true,
      animated: false,
    });
    const metadata = await image.metadata();
    if (!metadata.format || !metadata.width || !metadata.height) {
      throw new Error("Image dimensions or format are missing.");
    }
    const actualContentType = FORMAT_CONTENT_TYPE[metadata.format];
    if (!actualContentType || actualContentType !== expectedContentType) {
      throw new Error("The actual image format does not match the declared content type.");
    }
    if (
      metadata.width > MEDIA_LIMITS.maxImageDimension ||
      metadata.height > MEDIA_LIMITS.maxImageDimension ||
      metadata.width * metadata.height > MEDIA_LIMITS.maxImagePixels
    ) {
      throw new Error("Image dimensions exceed the safe decoding limits.");
    }
    if ((metadata.pages ?? 1) !== 1) {
      throw new Error("Animated or multi-page images are not supported.");
    }

    // stats() forces libvips to decode pixel data rather than trusting headers.
    await image.stats();
    const sanitizedBuffer = stripImageMetadata(input, actualContentType);
    if (sanitizedBuffer.byteLength > MEDIA_LIMITS.maxFileBytes) {
      throw new Error("Sanitized image exceeds the 4 MB file limit.");
    }
    return {
      contentType: actualContentType,
      byteSize: sanitizedBuffer.byteLength,
      originalByteSize: input.byteLength,
      width: metadata.width,
      height: metadata.height,
      sha256: createHash("sha256").update(sanitizedBuffer).digest("hex"),
      sanitizedBuffer,
    };
  } catch (error) {
    if (error instanceof Error && /actual image format|dimensions|4 MB|multi-page|empty|too small|Malformed|Truncated|Invalid/.test(error.message)) {
      throw error;
    }
    throw new Error("The uploaded image is malformed or could not be safely decoded.");
  }
}
