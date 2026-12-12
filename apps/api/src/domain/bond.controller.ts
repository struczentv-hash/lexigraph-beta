import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import { AuthGuard, AuthenticatedUser } from "../auth/auth.guard.js";
import { RolesGuard } from "../auth/roles.guard.js";
import { BondService } from "./bond.service.js";

interface AuthenticatedRequest { user: AuthenticatedUser }
type BodyRecord = Record<string, unknown>;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const dimensions = ["INTENSITY", "FORMALITY", "SPECIFICITY"] as const;
const relations = ["A_LESS_THAN_B", "A_GREATER_THAN_B", "A_EQUAL_TO_B"] as const;
const antonymModes = ["GRADABLE", "COMPLEMENTARY", "CONVERSE"] as const;
const meaningTypes = ["SIMILARITY", "ANTONYM"] as const;

function bodyObject(value: unknown): BodyRecord {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new BadRequestException("Request body must be an object.");
  }
  return value as BodyRecord;
}
function uuid(value: unknown, field: string): string {
  if (typeof value !== "string" || !uuidPattern.test(value)) {
    throw new BadRequestException(`${field} must be a UUID.`);
  }
  return value;
}
function text(value: unknown, field: string, max = 10_000): string {
  if (typeof value !== "string" || !value.trim() || value.length > max) {
    throw new BadRequestException(`${field} must be a non-empty string of at most ${max} characters.`);
  }
  return value.trim();
}
function optionalText(value: unknown, field: string, max = 10_000): string | undefined {
  if (typeof value !== "string" || !value.trim() || value.length > max) {
    throw new BadRequestException(`${field} must be a non-empty string of at most ${max} characters.`);
  }
  return value.trim();
}
function integer(value: unknown, field: string): number {
  if (typeof value !== "number" || !Number.isInteger(value)) {
    throw new BadRequestException(`${field} must be an integer.`);
  }
  return value;
}
function meaningType(value: unknown): typeof meaningTypes[number] {
  if (typeof value !== "string" || !meaningTypes.includes(value as typeof meaningTypes[number])) {
    throw new BadRequestException("type must be SIMILARITY or ANTONYM.");
  }
  return value as typeof meaningTypes[number];
}
function antonymMode(value: unknown, nullable = false): typeof antonymModes[number] | null {
  if (nullable && value === null) return null;
  if (typeof value !== "string" || !antonymModes.includes(value as typeof antonymModes[number])) {
    throw new BadRequestException("antonymMode must be GRADABLE, COMPLEMENTARY, or CONVERSE.");
  }
  return value as typeof antonymModes[number];
}
function directionalAttributes(value: unknown): Array<{ dimension: typeof dimensions[number]; relation: typeof relations[number] }> | null {
  if (value === null) return null;
  if (!Array.isArray(value)) throw new BadRequestException("directionalAttributes must be an array or null.");
  const seen = new Set<string>();
  return value.map((item, index) => {
    if (typeof item !== "object" || item === null || Array.isArray(item)) {
      throw new BadRequestException(`directionalAttributes[${index}] must be an object.`);
    }
    const record = item as Record<string, unknown>;
    if (Object.keys(record).length !== 2 || !("dimension" in record) || !("relation" in record)) {
      throw new BadRequestException(`directionalAttributes[${index}] must contain only dimension and relation.`);
    }
    if (typeof record.dimension !== "string" || !dimensions.includes(record.dimension as typeof dimensions[number])) {
      throw new BadRequestException(`directionalAttributes[${index}].dimension is invalid.`);
    }
    if (seen.has(record.dimension)) {
      throw new BadRequestException("Each directional dimension may appear only once.");
    }
    seen.add(record.dimension);
    if (typeof record.relation !== "string" || !relations.includes(record.relation as typeof relations[number])) {
      throw new BadRequestException(`directionalAttributes[${index}].relation is invalid.`);
    }
    return {
      dimension: record.dimension as typeof dimensions[number],
      relation: record.relation as typeof relations[number],
    };
  });
}

@Controller()
@UseGuards(AuthGuard, RolesGuard)
export class BondController {
  constructor(private readonly bonds: BondService) {}

  @Post("wordform-bonds")
  createWordformBond(@Req() req: AuthenticatedRequest, @Body() raw: unknown) {
    const body = bodyObject(raw);
    return this.bonds.createWordformBond(req.user, {
      wordProfileAId: uuid(body.wordProfileAId, "wordProfileAId"),
      wordProfileBId: uuid(body.wordProfileBId, "wordProfileBId"),
      level: integer(body.level, "level"),
      evidence: text(body.evidence, "evidence"),
    });
  }

  @Get("wordform-bonds")
  listWordformBonds(
    @Req() req: AuthenticatedRequest,
    @Query("userId") userId?: string,
    @Query("wordProfileId") wordProfileId?: string,
  ) {
    return this.bonds.listWordformBonds(
      req.user,
      userId ? uuid(userId, "userId") : undefined,
      wordProfileId ? uuid(wordProfileId, "wordProfileId") : undefined,
    );
  }

  @Get("wordform-bonds/:id")
  getWordformBond(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.bonds.getWordformBondById(req.user, uuid(id, "id"));
  }

  @Patch("wordform-bonds/:id")
  updateWordformBond(@Req() req: AuthenticatedRequest, @Param("id") id: string, @Body() raw: unknown) {
    const body = bodyObject(raw);
    const data: { level?: number; evidence?: string } = {};
    if ("level" in body) data.level = integer(body.level, "level");
    if ("evidence" in body) data.evidence = text(body.evidence, "evidence");
    if (!Object.keys(data).length) throw new BadRequestException("At least one supported field is required.");
    return this.bonds.updateWordformBond(req.user, uuid(id, "id"), data);
  }

  @Delete("wordform-bonds/:id")
  deleteWordformBond(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.bonds.deleteWordformBond(req.user, uuid(id, "id"));
  }

  @Post("meaning-bonds")
  createMeaningBond(@Req() req: AuthenticatedRequest, @Body() raw: unknown) {
    const body = bodyObject(raw);
    const type = meaningType(body.type);
    const strength = integer(body.strength, "strength");
    const mode = body.antonymMode === undefined || body.antonymMode === null
      ? null
      : antonymMode(body.antonymMode);
    if (type === "SIMILARITY" && mode !== null) {
      throw new BadRequestException("antonymMode must be null for SIMILARITY.");
    }
    if (type === "ANTONYM" && mode === null) {
      throw new BadRequestException("antonymMode is required for ANTONYM.");
    }
    return this.bonds.createMeaningBond(req.user, {
      senseNodeAId: uuid(body.senseNodeAId, "senseNodeAId"),
      senseNodeBId: uuid(body.senseNodeBId, "senseNodeBId"),
      type,
      strength,
      antonymMode: mode,
      directionalAttributes: body.directionalAttributes === undefined
        ? null
        : directionalAttributes(body.directionalAttributes),
    });
  }

  @Get("meaning-bonds")
  listMeaningBonds(
    @Req() req: AuthenticatedRequest,
    @Query("userId") userId?: string,
    @Query("senseNodeId") senseNodeId?: string,
  ) {
    return this.bonds.listMeaningBonds(
      req.user,
      userId ? uuid(userId, "userId") : undefined,
      senseNodeId ? uuid(senseNodeId, "senseNodeId") : undefined,
    );
  }

  @Get("meaning-bonds/:id")
  getMeaningBond(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.bonds.getMeaningBondById(req.user, uuid(id, "id"));
  }

  @Patch("meaning-bonds/:id")
  updateMeaningBond(@Req() req: AuthenticatedRequest, @Param("id") id: string, @Body() raw: unknown) {
    const body = bodyObject(raw);
    const data: {
      type?: typeof meaningTypes[number]; strength?: number; antonymMode?: typeof antonymModes[number] | null;
      directionalAttributes?: Array<{ dimension: typeof dimensions[number]; relation: typeof relations[number] }> | null;
      senseNodeAId?: string; senseNodeBId?: string;
    } = {};
    if ("senseNodeAId" in body) data.senseNodeAId = uuid(body.senseNodeAId, "senseNodeAId");
    if ("senseNodeBId" in body) data.senseNodeBId = uuid(body.senseNodeBId, "senseNodeBId");
    if ((data.senseNodeAId === undefined) !== (data.senseNodeBId === undefined)) {
      throw new BadRequestException("Both replacement SenseNode endpoints must be supplied together.");
    }
    if ("type" in body) data.type = meaningType(body.type);
    if ("strength" in body) data.strength = integer(body.strength, "strength");
    if ("antonymMode" in body) data.antonymMode = body.antonymMode === null ? null : antonymMode(body.antonymMode);
    if ("directionalAttributes" in body) data.directionalAttributes = directionalAttributes(body.directionalAttributes);
    if (!Object.keys(data).length) throw new BadRequestException("At least one supported field is required.");
    return this.bonds.updateMeaningBond(req.user, uuid(id, "id"), data);
  }

  @Delete("meaning-bonds/:id")
  deleteMeaningBond(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.bonds.deleteMeaningBond(req.user, uuid(id, "id"));
  }
}
