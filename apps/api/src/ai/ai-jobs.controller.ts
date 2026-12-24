import { BadRequestException, Body, Controller, Delete, Get, Param, Post, Query, Req, UseGuards } from "@nestjs/common";
import { AuthGuard, AuthenticatedUser } from "../auth/auth.guard.js";
import { Roles } from "../auth/roles.decorator.js";
import { RolesGuard } from "../auth/roles.guard.js";
import { AIJobsService } from "./ai-jobs.service.js";
interface AuthenticatedRequest { user: AuthenticatedUser }
type BodyRecord = Record<string, unknown>;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function bodyObject(value: unknown): BodyRecord {
  if (typeof value !== "object" || value === null || Array.isArray(value)) throw new BadRequestException("Request body must be an object.");
  return value as BodyRecord;
}
function requiredText(value: unknown, field: string, max: number): string {
  if (typeof value !== "string" || !value.trim() || value.length > max) throw new BadRequestException(`${field} must be a non-empty string of at most ${max} characters.`);
  return value.trim();
}
function uuid(value: string): string {
  if (!uuidPattern.test(value)) throw new BadRequestException("userId must be a UUID.");
  return value;
}
@Controller("ai-jobs")
@UseGuards(AuthGuard, RolesGuard)
export class AIJobsController {
  constructor(private readonly jobs: AIJobsService) {}
  @Post()
  enqueue(@Req() req: AuthenticatedRequest, @Body() raw: unknown) {
    const body = bodyObject(raw);
    if ("userId" in body) throw new BadRequestException("AIJob ownership is derived from the authenticated account.");
    return this.jobs.enqueue(req.user, {
      jobType: requiredText(body.jobType, "jobType", 64),
      idempotencyKey: requiredText(body.idempotencyKey, "idempotencyKey", 128),
      payload: bodyObject(body.payload),
    });
  }
  @Get()
  list(@Req() req: AuthenticatedRequest, @Query("userId") userId?: string) {
    return this.jobs.list(req.user, userId ? uuid(userId) : undefined);
  }
  @Post("resume")
  @Roles("ADMIN")
  resumeQueue(@Req() req: AuthenticatedRequest) {
    return this.jobs.resumeQueue(req.user);
  }
  @Delete(":id")
  @Roles("ADMIN")
  cancel(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.jobs.cancelPending(req.user, uuid(id));
  }
  @Get(":id")
  get(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.jobs.get(req.user, uuid(id));
  }
}
