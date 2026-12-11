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
import { DomainService } from "./domain.service.js";

interface AuthenticatedRequest {
  user: AuthenticatedUser;
}

type BodyRecord = Record<string, unknown>;

function objectBody(value: unknown): BodyRecord {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new BadRequestException("Request body must be an object.");
  }
  return value as BodyRecord;
}

function requiredText(value: unknown, field: string, max = 10_000): string {
  if (typeof value !== "string" || value.trim().length === 0 || value.length > max) {
    throw new BadRequestException(`${field} must be a non-empty string of at most ${max} characters.`);
  }
  return value.trim();
}

function optionalText(value: unknown, field: string, max = 10_000): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (typeof value !== "string" || value.length > max) {
    throw new BadRequestException(`${field} must be a string of at most ${max} characters or null.`);
  }
  return value.trim();
}

const cefrBands = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;

function optionalCefrBand(value: unknown): typeof cefrBands[number] | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  if (typeof value !== "string" || !cefrBands.includes(value as typeof cefrBands[number])) {
    throw new BadRequestException("cefrBand must be A1, A2, B1, B2, C1, C2, or null.");
  }
  return value as typeof cefrBands[number];
}

function uuid(value: string, field: string): string {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)) {
    throw new BadRequestException(`${field} must be a UUID.`);
  }
  return value;
}

const lexicalTypes = ["WORD", "PHRASE", "IDIOM"] as const;
const partsOfSpeech = [
  "NOUN", "VERB", "ADJECTIVE", "ADVERB", "PRONOUN",
  "DETERMINER", "PREPOSITION", "CONJUNCTION", "INTERJECTION",
] as const;

@Controller()
@UseGuards(AuthGuard, RolesGuard)
export class DomainController {
  constructor(private readonly domain: DomainService) {}

  @Post("word-profiles")
  createWordProfile(@Req() req: AuthenticatedRequest, @Body() raw: unknown) {
    const body = objectBody(raw);
    const ownerUserId = body.userId === undefined ? req.user.id : uuid(requiredText(body.userId, "userId", 36), "userId");
    if (req.user.role !== "ADMIN" && ownerUserId !== req.user.id) {
      throw new BadRequestException("USER accounts may only create their own records.");
    }
    if (typeof body.lexicalType !== "string" || !lexicalTypes.includes(body.lexicalType as typeof lexicalTypes[number])) {
      throw new BadRequestException("lexicalType must be WORD, PHRASE, or IDIOM.");
    }
    return this.domain.createWordProfile({
      userId: ownerUserId,
      headword: requiredText(body.headword, "headword", 256),
      lexicalType: body.lexicalType as typeof lexicalTypes[number],
      pronunciation: optionalText(body.pronunciation, "pronunciation", 256),
      cefrBand: optionalCefrBand(body.cefrBand),
    });
  }

  @Get("word-profiles")
  listWordProfiles(@Req() req: AuthenticatedRequest, @Query("userId") userId?: string) {
    return this.domain.listWordProfiles(req.user, userId ? uuid(userId, "userId") : undefined);
  }

  @Get("word-profiles/:id")
  getWordProfile(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.domain.getWordProfile(req.user, uuid(id, "id"));
  }

  @Patch("word-profiles/:id")
  updateWordProfile(@Req() req: AuthenticatedRequest, @Param("id") id: string, @Body() raw: unknown) {
    const body = objectBody(raw);
    if ("userId" in body) throw new BadRequestException("Record ownership cannot be changed.");
    const data: { headword?: string; lexicalType?: typeof lexicalTypes[number]; pronunciation?: string | null; cefrBand?: typeof cefrBands[number] | null } = {};
    if ("headword" in body) data.headword = requiredText(body.headword, "headword", 256);
    if ("lexicalType" in body) {
      if (typeof body.lexicalType !== "string" || !lexicalTypes.includes(body.lexicalType as typeof lexicalTypes[number])) {
        throw new BadRequestException("lexicalType must be WORD, PHRASE, or IDIOM.");
      }
      data.lexicalType = body.lexicalType as typeof lexicalTypes[number];
    }
    if ("pronunciation" in body) data.pronunciation = optionalText(body.pronunciation, "pronunciation", 256) ?? null;
    if ("cefrBand" in body) data.cefrBand = optionalCefrBand(body.cefrBand) ?? null;
    if (Object.keys(data).length === 0) throw new BadRequestException("At least one supported field is required.");
    return this.domain.updateWordProfile(req.user, uuid(id, "id"), data);
  }

  @Delete("word-profiles/:id")
  deleteWordProfile(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.domain.deleteWordProfile(req.user, uuid(id, "id"));
  }

  @Post("sense-nodes")
  createSenseNode(@Req() req: AuthenticatedRequest, @Body() raw: unknown) {
    const body = objectBody(raw);
    if (typeof body.partOfSpeech !== "string" || !partsOfSpeech.includes(body.partOfSpeech as typeof partsOfSpeech[number])) {
      throw new BadRequestException("partOfSpeech is invalid.");
    }
    return this.domain.createSenseNode(req.user, {
      wordProfileId: uuid(requiredText(body.wordProfileId, "wordProfileId", 36), "wordProfileId"),
      partOfSpeech: body.partOfSpeech as typeof partsOfSpeech[number],
      vietnameseMeaning: requiredText(body.vietnameseMeaning, "vietnameseMeaning"),
      definition: optionalText(body.definition, "definition"),
      context: optionalText(body.context, "context"),
      register: optionalText(body.register, "register"),
      connotation: optionalText(body.connotation, "connotation"),
      intensity: optionalText(body.intensity, "intensity"),
    });
  }

  @Get("sense-nodes")
  listSenseNodes(@Req() req: AuthenticatedRequest, @Query("wordProfileId") wordProfileId: string) {
    return this.domain.listSenseNodes(req.user, uuid(wordProfileId, "wordProfileId"));
  }

  @Get("sense-nodes/:id")
  getSenseNode(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.domain.getSenseNode(req.user, uuid(id, "id"));
  }

  @Patch("sense-nodes/:id")
  updateSenseNode(@Req() req: AuthenticatedRequest, @Param("id") id: string, @Body() raw: unknown) {
    const body = objectBody(raw);
    if ("wordProfileId" in body) throw new BadRequestException("A SenseNode cannot be moved between WordProfiles through this endpoint.");
    const data: Record<string, string | null> = {};
    if ("partOfSpeech" in body) {
      if (typeof body.partOfSpeech !== "string" || !partsOfSpeech.includes(body.partOfSpeech as typeof partsOfSpeech[number])) {
        throw new BadRequestException("partOfSpeech is invalid.");
      }
      data.partOfSpeech = body.partOfSpeech;
    }
    for (const field of ["vietnameseMeaning", "definition", "context", "register", "connotation", "intensity"] as const) {
      if (field in body) {
        data[field] = field === "vietnameseMeaning"
          ? requiredText(body[field], field)
          : optionalText(body[field], field) ?? null;
      }
    }
    if (Object.keys(data).length === 0) throw new BadRequestException("At least one supported field is required.");
    return this.domain.updateSenseNode(req.user, uuid(id, "id"), data);
  }

  @Delete("sense-nodes/:id")
  deleteSenseNode(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.domain.deleteSenseNode(req.user, uuid(id, "id"));
  }

  @Post("sense-nodes/:senseNodeId/examples")
  createSenseExample(@Req() req: AuthenticatedRequest, @Param("senseNodeId") senseNodeId: string, @Body() raw: unknown) {
    const body = objectBody(raw);
    return this.domain.createSenseExample(req.user, uuid(senseNodeId, "senseNodeId"), {
      sentence: requiredText(body.sentence, "sentence"),
      translation: optionalText(body.translation, "translation"),
    });
  }

  @Get("sense-nodes/:senseNodeId/examples")
  listSenseExamples(@Req() req: AuthenticatedRequest, @Param("senseNodeId") senseNodeId: string) {
    return this.domain.listSenseExamples(req.user, uuid(senseNodeId, "senseNodeId"));
  }

  @Patch("sense-examples/:id")
  updateSenseExample(@Req() req: AuthenticatedRequest, @Param("id") id: string, @Body() raw: unknown) {
    const body = objectBody(raw);
    const data: { sentence?: string; translation?: string | null } = {};
    if ("sentence" in body) data.sentence = requiredText(body.sentence, "sentence");
    if ("translation" in body) data.translation = optionalText(body.translation, "translation") ?? null;
    if (Object.keys(data).length === 0) throw new BadRequestException("At least one supported field is required.");
    return this.domain.updateSenseExample(req.user, uuid(id, "id"), data);
  }

  @Delete("sense-examples/:id")
  deleteSenseExample(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.domain.deleteSenseExample(req.user, uuid(id, "id"));
  }
}
