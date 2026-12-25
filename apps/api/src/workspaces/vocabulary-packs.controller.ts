import { BadRequestException, Body, Controller, Get, Param, Post, Req, UseGuards } from "@nestjs/common";
import { AuthGuard, type AuthenticatedUser } from "../auth/auth.guard.js";
import { RolesGuard } from "../auth/roles.guard.js";
import { VocabularyPacksService } from "./vocabulary-packs.service.js";

interface RequestWithUser { user: AuthenticatedUser; }
@Controller()
@UseGuards(AuthGuard, RolesGuard)
export class VocabularyPacksController {
  constructor(private readonly packs: VocabularyPacksService) {}

  @Get("vocabulary-packs")
  list() { return this.packs.list(); }

  @Get("vocabulary-packs/:packId")
  get(@Param("packId") packId: string) { return this.packs.get(packId); }

  @Post("workspaces/:workspaceId/vocabulary-packs/:packId/preview")
  preview(@Req() req: RequestWithUser, @Param("workspaceId") workspaceId: string, @Param("packId") packId: string, @Body() raw: unknown) {
    if (typeof raw !== "object" || raw === null || Array.isArray(raw)) throw new BadRequestException("Request body must be an object.");
    const key = (raw as Record<string, unknown>).idempotencyKey;
    if (typeof key !== "string") throw new BadRequestException("idempotencyKey is required.");
    return this.packs.preview(req.user, workspaceId, packId, key);
  }

  @Post("vocabulary-packs/imports/:batchId/commit")
  commit(@Req() req: RequestWithUser, @Param("batchId") batchId: string) {
    return this.packs.commit(req.user, batchId);
  }
}
