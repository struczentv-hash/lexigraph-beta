import { BadRequestException, Body, Controller, Delete, Get, Param, Patch, Post, Put, Req, UseGuards } from "@nestjs/common";
import { AuthGuard, type AuthenticatedUser } from "../auth/auth.guard.js";
import { RolesGuard } from "../auth/roles.guard.js";
import { WorkspacesService } from "./workspaces.service.js";

interface RequestWithUser { user: AuthenticatedUser; }
function bodyObject(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) throw new BadRequestException("Request body must be an object.");
  return value as Record<string, unknown>;
}
function uuid(value: string, field: string): string {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)) throw new BadRequestException(`${field} must be a UUID.`);
  return value;
}
function name(value: unknown): string {
  if (typeof value !== "string" || !value.trim() || value.length > 80) throw new BadRequestException("name must contain 1–80 characters.");
  return value;
}

@Controller("workspaces")
@UseGuards(AuthGuard, RolesGuard)
export class WorkspacesController {
  constructor(private readonly workspaces: WorkspacesService) {}

  @Get()
  list(@Req() req: RequestWithUser) { return this.workspaces.list(req.user); }

  @Post()
  create(@Req() req: RequestWithUser, @Body() raw: unknown) {
    return this.workspaces.create(req.user, name(bodyObject(raw).name));
  }

  @Patch(":id")
  rename(@Req() req: RequestWithUser, @Param("id") id: string, @Body() raw: unknown) {
    return this.workspaces.rename(req.user, uuid(id, "id"), name(bodyObject(raw).name));
  }

  @Delete(":id")
  remove(@Req() req: RequestWithUser, @Param("id") id: string) {
    return this.workspaces.remove(req.user, uuid(id, "id"));
  }

  @Get(":id/word-profiles")
  listWordProfiles(@Req() req: RequestWithUser, @Param("id") id: string) {
    return this.workspaces.listWordProfiles(req.user, uuid(id, "id"));
  }

  @Post(":id/word-profiles")
  addWordProfile(@Req() req: RequestWithUser, @Param("id") id: string, @Body() raw: unknown) {
    return this.workspaces.addWordProfile(req.user, uuid(id, "id"), uuid(String(bodyObject(raw).wordProfileId ?? ""), "wordProfileId"));
  }

  @Delete(":id/word-profiles/:wordProfileId")
  removeWordProfile(@Req() req: RequestWithUser, @Param("id") id: string, @Param("wordProfileId") profileId: string) {
    return this.workspaces.removeWordProfile(req.user, uuid(id, "id"), uuid(profileId, "wordProfileId"));
  }

  @Put(":id/word-profiles/:wordProfileId/senses")
  setCustom(@Req() req: RequestWithUser, @Param("id") id: string, @Param("wordProfileId") profileId: string, @Body() raw: unknown) {
    const values = bodyObject(raw).senseNodeIds;
    if (!Array.isArray(values) || values.some(value => typeof value !== "string")) throw new BadRequestException("senseNodeIds must be an array of UUIDs.");
    return this.workspaces.setCustomSenses(req.user, uuid(id, "id"), uuid(profileId, "wordProfileId"), values.map(value => uuid(value, "senseNodeId")));
  }

  @Post(":id/word-profiles/:wordProfileId/all")
  setAll(@Req() req: RequestWithUser, @Param("id") id: string, @Param("wordProfileId") profileId: string) {
    return this.workspaces.setAllSenses(req.user, uuid(id, "id"), uuid(profileId, "wordProfileId"));
  }

  @Get(":id/camera")
  getCamera(@Req() req: RequestWithUser, @Param("id") id: string) {
    return this.workspaces.getCamera(req.user, uuid(id, "workspaceId"));
  }

  @Put(":id/camera")
  saveCamera(@Req() req: RequestWithUser, @Param("id") id: string, @Body() raw: unknown) {
    const body = bodyObject(raw);
    const x = body.x, y = body.y, scale = body.scale, expectedRevision = body.expectedRevision;
    if (typeof x !== "number" || !Number.isFinite(x) || Math.abs(x) > 1_000_000_000 ||
        typeof y !== "number" || !Number.isFinite(y) || Math.abs(y) > 1_000_000_000) {
      throw new BadRequestException("Camera coordinates must be finite numbers within ±1,000,000,000.");
    }
    if (typeof scale !== "number" || !Number.isFinite(scale) || scale < 0.45 || scale > 3) {
      throw new BadRequestException("Camera scale must be between 0.45 and 3.");
    }
    if (typeof expectedRevision !== "number" || !Number.isSafeInteger(expectedRevision) || expectedRevision < 0 || expectedRevision >= 2_147_483_647) {
      throw new BadRequestException("expectedRevision must be a non-negative safe integer.");
    }
    return this.workspaces.saveCamera(req.user, uuid(id, "workspaceId"), {
      x, y, scale, expectedRevision: Number(expectedRevision),
    });
  }
  @Get(":id/graph")
  graph(@Req() req: RequestWithUser, @Param("id") id: string) {
    return this.workspaces.graph(req.user, uuid(id, "id"));
  }
}
