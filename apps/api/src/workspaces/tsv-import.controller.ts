import { BadRequestException, Body, Controller, Get, Param, Post, Req, UseGuards } from "@nestjs/common";
import { AuthGuard, type AuthenticatedUser } from "../auth/auth.guard.js";
import { RolesGuard } from "../auth/roles.guard.js";
import { TsvImportService } from "./tsv-import.service.js";
import type { ImportMapping } from "./tsv-import.js";

interface RequestWithUser { user: AuthenticatedUser; }
function objectBody(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) throw new BadRequestException("Request body must be an object.");
  return value as Record<string, unknown>;
}
function uuid(value: string, field: string): string {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)) throw new BadRequestException(`${field} must be a UUID.`);
  return value;
}

@Controller()
@UseGuards(AuthGuard, RolesGuard)
export class TsvImportController {
  constructor(private readonly imports: TsvImportService) {}

  @Post("workspaces/:workspaceId/imports/preview")
  preview(@Req() req: RequestWithUser, @Param("workspaceId") workspaceId: string, @Body() raw: unknown) {
    const body = objectBody(raw);
    if (typeof body.tsv !== "string") throw new BadRequestException("tsv must be a string.");
    if (typeof body.idempotencyKey !== "string") throw new BadRequestException("idempotencyKey is required.");
    if (typeof body.mapping !== "object" || body.mapping === null || Array.isArray(body.mapping)) throw new BadRequestException("mapping must be an object.");
    if (body.filename !== undefined && typeof body.filename !== "string") throw new BadRequestException("filename must be a string.");
    return this.imports.preview(req.user, uuid(workspaceId, "workspaceId"), {
      tsv: body.tsv, filename: body.filename as string | undefined,
      mapping: body.mapping as ImportMapping, idempotencyKey: body.idempotencyKey,
    });
  }

  @Get("imports/:batchId")
  get(@Req() req: RequestWithUser, @Param("batchId") batchId: string) {
    return this.imports.get(req.user, uuid(batchId, "batchId"));
  }

  @Post("imports/:batchId/commit")
  commit(@Req() req: RequestWithUser, @Param("batchId") batchId: string) {
    return this.imports.commit(req.user, uuid(batchId, "batchId"));
  }
}
