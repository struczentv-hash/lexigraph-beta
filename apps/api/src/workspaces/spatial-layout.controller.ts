import { BadRequestException, Body, Controller, Get, Param, Put, Req, UseGuards } from "@nestjs/common";
import { AuthGuard, type AuthenticatedUser } from "../auth/auth.guard.js";
import { RolesGuard } from "../auth/roles.guard.js";
import { SpatialLayoutService, type SpatialLayoutInput } from "./spatial-layout.service.js";

interface RequestWithUser { user: AuthenticatedUser; }
function uuid(value: unknown, field: string): string {
  if (typeof value !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)) {
    throw new BadRequestException(`${field} must be a UUID.`);
  }
  return value;
}
function layoutBody(raw: unknown): SpatialLayoutInput {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) throw new BadRequestException("Request body must be an object.");
  const body = raw as Record<string, unknown>;
  const parse = (key: "nodes" | "clusters") => {
    const values = body[key] ?? [];
    if (!Array.isArray(values) || values.length > 1000) throw new BadRequestException(`${key} must be an array with at most 1000 items.`);
    return values.map((value, index) => {
      if (typeof value !== "object" || value === null || Array.isArray(value)) throw new BadRequestException(`${key}[${index}] must be an object.`);
      const item = value as Record<string, unknown>;
      if (typeof item.x !== "number" || !Number.isFinite(item.x) || Math.abs(item.x) > 1_000_000 ||
          typeof item.y !== "number" || !Number.isFinite(item.y) || Math.abs(item.y) > 1_000_000) {
        throw new BadRequestException(`${key}[${index}] coordinates are invalid.`);
      }
      if (typeof item.isAnchor !== "boolean" || !Number.isSafeInteger(item.revision) || Number(item.revision) < 1) {
        throw new BadRequestException(`${key}[${index}] anchor or revision is invalid.`);
      }
      return { id: uuid(item.id, `${key}[${index}].id`), x: item.x, y: item.y, isAnchor: item.isAnchor, revision: Number(item.revision) };
    });
  };
  return { nodes: parse("nodes"), clusters: parse("clusters") };
}

@Controller("workspaces/:id/layout")
@UseGuards(AuthGuard, RolesGuard)
export class SpatialLayoutController {
  constructor(private readonly layouts: SpatialLayoutService) {}
  @Get()
  get(@Req() req: RequestWithUser, @Param("id") id: string) {
    return this.layouts.get(req.user, uuid(id, "workspaceId"));
  }
  @Put()
  save(@Req() req: RequestWithUser, @Param("id") id: string, @Body() raw: unknown) {
    return this.layouts.save(req.user, uuid(id, "workspaceId"), layoutBody(raw));
  }
}
