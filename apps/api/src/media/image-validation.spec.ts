import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { stripImageMetadata, verifyImageBuffer } from "./image-validation.js";

describe("verifyImageBuffer", () => {
  it("decodes an allowed PNG and reports dimensions and a content hash", async () => {
    const input = await sharp({
      create: { width: 12, height: 8, channels: 4, background: "#789abc" },
    }).png().toBuffer();
    const result = await verifyImageBuffer(input, "image/png");
    expect(result).toMatchObject({
      contentType: "image/png",
      byteSize: input.byteLength,
      width: 12,
      height: 8,
    });
    expect(result.sha256).toMatch(/^[a-f0-9]{64}$/);
  });


  it("strips private JPEG metadata while preserving only the orientation tag", () => {
    const tiff = Buffer.alloc(53);
    Buffer.from("II", "ascii").copy(tiff, 0);
    tiff.writeUInt16LE(42, 2);
    tiff.writeUInt32LE(8, 4);
    tiff.writeUInt16LE(2, 8);
    tiff.writeUInt16LE(0x0112, 10);
    tiff.writeUInt16LE(3, 12);
    tiff.writeUInt32LE(1, 14);
    tiff.writeUInt16LE(6, 18);
    tiff.writeUInt16LE(0x010f, 22);
    tiff.writeUInt16LE(2, 24);
    tiff.writeUInt32LE(15, 26);
    tiff.writeUInt32LE(38, 30);
    Buffer.from("private-device", "ascii").copy(tiff, 38);
    const payload = Buffer.concat([Buffer.from("Exif\0\0", "binary"), tiff]);
    const app1 = Buffer.alloc(payload.length + 4);
    app1[0] = 0xff;
    app1[1] = 0xe1;
    app1.writeUInt16BE(payload.length + 2, 2);
    payload.copy(app1, 4);
    const input = Buffer.concat([Buffer.from([0xff, 0xd8]), app1, Buffer.from([0xff, 0xda, 0x00, 0x02, 0x11, 0xff, 0xd9])]);

    const sanitized = stripImageMetadata(input, "image/jpeg");
    expect(sanitized.toString("binary")).not.toContain("private-device");
    expect(sanitized.toString("binary")).toContain("Exif\0\0");
    expect(sanitized.includes(Buffer.from([0x12, 0x01, 0x03, 0x00]))).toBe(true);
    expect(sanitized.includes(Buffer.from([0x00, 0x00, 0x00, 0x00]))).toBe(true);
  });

  it("rejects JPEG bytes after EOI instead of preserving an unparsed trailer", () => {
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xda, 0x00, 0x02, 0x11, 0xff, 0xd9, 0x50, 0x52, 0x49, 0x56]);
    expect(() => stripImageMetadata(jpeg, "image/jpeg")).toThrow(/trailing bytes/);
  });

  it("keeps JPEG stuffed bytes and restart markers inside scan data while parsing a later scan", () => {
    const jpeg = Buffer.from([
      0xff, 0xd8,
      0xff, 0xda, 0x00, 0x02,
      0x11, 0xff, 0x00, 0x22, 0xff, 0xd0, 0x33,
      0xff, 0xda, 0x00, 0x02,
      0x44, 0xff, 0x00, 0x55,
      0xff, 0xd9,
    ]);
    const sanitized = stripImageMetadata(jpeg, "image/jpeg");
    expect(sanitized).toEqual(jpeg);
  });

  it("drops unknown PNG ancillary chunks but retains critical image chunks", () => {
    const makeChunk = (type: string, data: Buffer) => {
      const header = Buffer.alloc(4);
      header.writeUInt32BE(data.length);
      const typeBytes = Buffer.from(type);
      const crc = Buffer.alloc(4);
      // The parser preserves the original CRC; this fixture need not be decoded by Sharp.
      return Buffer.concat([header, typeBytes, data, crc]);
    };
    const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(1, 0); ihdr.writeUInt32BE(1, 4); ihdr[8] = 8; ihdr[9] = 2;
    const input = Buffer.concat([
      signature, makeChunk("IHDR", ihdr), makeChunk("prVT", Buffer.from("private")),
      makeChunk("IDAT", Buffer.from([1, 2, 3])), makeChunk("IEND", Buffer.alloc(0)),
    ]);
    const sanitized = stripImageMetadata(input, "image/png");
    expect(sanitized.toString("ascii")).not.toContain("private");
    expect(sanitized.toString("ascii")).toContain("IHDR");
    expect(sanitized.toString("ascii")).toContain("IDAT");
  });

  it("removes JPEG COM comment segments and keeps the image decodable", async () => {
    const jpeg = await sharp({
      create: { width: 8, height: 6, channels: 3, background: "#456789" },
    }).jpeg().toBuffer();
    const comment = Buffer.from("private-comment-metadata", "ascii");
    const segment = Buffer.alloc(comment.length + 4);
    segment[0] = 0xff;
    segment[1] = 0xfe;
    segment.writeUInt16BE(comment.length + 2, 2);
    comment.copy(segment, 4);
    const input = Buffer.concat([jpeg.subarray(0, 2), segment, jpeg.subarray(2)]);

    const sanitized = stripImageMetadata(input, "image/jpeg");
    expect(sanitized.toString("ascii")).not.toContain("private-comment-metadata");
    expect((await sharp(sanitized).metadata()).format).toBe("jpeg");
    await sharp(sanitized).stats();
  });

  it("preserves a valid WebP image through metadata sanitation", async () => {
    const input = await sharp({
      create: { width: 9, height: 7, channels: 4, background: "#789abc" },
    }).webp().toBuffer();

    const sanitized = stripImageMetadata(input, "image/webp");
    const metadata = await sharp(sanitized).metadata();
    expect(metadata.format).toBe("webp");
    expect(metadata.width).toBe(9);
    expect(metadata.height).toBe(7);
    await sharp(sanitized).stats();
  });

  it("rejects a declared content type that disagrees with the actual bytes", async () => {
    const input = await sharp({
      create: { width: 4, height: 4, channels: 3, background: "#123456" },
    }).png().toBuffer();
    await expect(verifyImageBuffer(input, "image/jpeg")).rejects.toThrow(/does not match/);
  });

  it("rejects malformed data instead of trusting a MIME header", async () => {
    await expect(
      verifyImageBuffer(Buffer.from("this is not a real image payload"), "image/png"),
    ).rejects.toThrow(/malformed|empty|too small/i);
  });

  it("rejects content above the file-size limit", async () => {
    const input = Buffer.alloc(4 * 1024 * 1024 + 1, 1);
    await expect(verifyImageBuffer(input, "image/png")).rejects.toThrow(/4 MB/);
  });
});
