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
import { CalibrationService } from "./calibration.service.js";

interface AuthenticatedRequest { user: AuthenticatedUser }
type BodyRecord = Record<string, unknown>;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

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
function nullableText(value: unknown, field: string, max = 10_000): string | null {
  if (value === null) return null;
  if (typeof value !== "string" || value.length > max) {
    throw new BadRequestException(`${field} must be a string of at most ${max} characters or null.`);
  }
  return value.trim();
}
function score(value: unknown): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0 || value > 100) {
    throw new BadRequestException("score must be an integer from 0 to 100.");
  }
  return value;
}
function round(value: unknown): number | null {
  if (value === null) return null;
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1) {
    throw new BadRequestException("round must be a positive integer or null.");
  }
  return value;
}

@Controller("calibration-examples")
@UseGuards(AuthGuard, RolesGuard)
export class CalibrationController {
  constructor(private readonly calibration: CalibrationService) {}

  @Post()
  create(@Req() req: AuthenticatedRequest, @Body() raw: unknown) {
    const body = bodyObject(raw);
    const userId = body.userId === undefined ? req.user.id : uuid(body.userId, "userId");
    if (req.user.role !== "ADMIN" && userId !== req.user.id) {
      throw new BadRequestException("USER accounts may only create their own CalibrationExamples.");
    }
    return this.calibration.create(req.user, {
      userId,
      leftItem: text(body.leftItem, "leftItem"),
      rightItem: text(body.rightItem, "rightItem"),
      score: score(body.score),
      round: body.round === undefined ? null : round(body.round),
      notes: body.notes === undefined ? null : nullableText(body.notes, "notes"),
    });
  }

  @Get()
  list(@Req() req: AuthenticatedRequest, @Query("userId") userId?: string) {
    return this.calibration.list(req.user, userId ? uuid(userId, "userId") : undefined);
  }

  @Get(":id")
  get(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.calibration.get(req.user, uuid(id, "id"));
  }

  @Patch(":id")
  update(@Req() req: AuthenticatedRequest, @Param("id") id: string, @Body() raw: unknown) {
    const body = bodyObject(raw);
    if ("userId" in body) throw new BadRequestException("CalibrationExample ownership cannot be changed.");
    const data: {
      leftItem?: string; rightItem?: string; score?: number;
      round?: number | null; notes?: string | null;
    } = {};
    if ("leftItem" in body) data.leftItem = text(body.leftItem, "leftItem");
    if ("rightItem" in body) data.rightItem = text(body.rightItem, "rightItem");
    if ("score" in body) data.score = score(body.score);
    if ("round" in body) data.round = round(body.round);
    if ("notes" in body) data.notes = nullableText(body.notes, "notes");
    if (!Object.keys(data).length) throw new BadRequestException("At least one supported field is required.");
    return this.calibration.update(req.user, uuid(id, "id"), data);
  }

  @Delete(":id")
  delete(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.calibration.delete(req.user, uuid(id, "id"));
  }
}
