import {
  BadRequestException, Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, UseGuards,
} from "@nestjs/common";
import { AuthGuard, AuthenticatedUser } from "../auth/auth.guard.js";
import { RolesGuard } from "../auth/roles.guard.js";
import { ClusterService } from "./cluster.service.js";

interface AuthenticatedRequest { user: AuthenticatedUser }
type BodyRecord = Record<string, unknown>;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function objectBody(value: unknown): BodyRecord {
  if (typeof value !== "object" || value === null || Array.isArray(value)) throw new BadRequestException("Request body must be an object.");
  return value as BodyRecord;
}
function uuid(value: unknown, field: string): string {
  if (typeof value !== "string" || !uuidPattern.test(value)) throw new BadRequestException(`${field} must be a UUID.`);
  return value;
}
function requiredText(value: unknown, field: string, max = 256): string {
  if (typeof value !== "string" || !value.trim() || value.length > max) throw new BadRequestException(`${field} must be a non-empty string of at most ${max} characters.`);
  return value.trim();
}
function optionalText(value: unknown, field: string, max = 10_000): string | null {
  if (value === null) return null;
  if (typeof value !== "string" || value.length > max) throw new BadRequestException(`${field} must be a string of at most ${max} characters or null.`);
  return value.trim();
}

@Controller()
@UseGuards(AuthGuard, RolesGuard)
export class ClusterController {
  constructor(private readonly clusters: ClusterService) {}

  @Post("clusters")
  createCluster(@Req() req: AuthenticatedRequest, @Body() raw: unknown) {
    const body = objectBody(raw);
    const userId = body.userId === undefined ? req.user.id : uuid(body.userId, "userId");
    if (req.user.role !== "ADMIN" && userId !== req.user.id) throw new BadRequestException("USER accounts may only create their own Clusters.");
    if (!Array.isArray(body.senseNodeIds) || body.senseNodeIds.length < 4) {
      throw new BadRequestException("A new Cluster requires at least four SenseNode IDs.");
    }
    const senseNodeIds = body.senseNodeIds.map((id, index) => uuid(id, `senseNodeIds[${index}]`));
    return this.clusters.createCluster({
      userId, name: requiredText(body.name, "name"),
      description: body.description === undefined ? null : optionalText(body.description, "description"),
      parentClusterId: body.parentClusterId === undefined || body.parentClusterId === null
        ? null : uuid(body.parentClusterId, "parentClusterId"),
      senseNodeIds,
    });
  }

  @Get("clusters")
  listClusters(@Req() req: AuthenticatedRequest, @Query("userId") userId?: string, @Query("parentClusterId") parentClusterId?: string) {
    return this.clusters.listClusters(
      req.user,
      userId ? uuid(userId, "userId") : undefined,
      parentClusterId ? uuid(parentClusterId, "parentClusterId") : undefined,
    );
  }

  @Get("clusters/:id")
  getCluster(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.clusters.getClusterById(req.user, uuid(id, "id"));
  }

  @Patch("clusters/:id")
  updateCluster(@Req() req: AuthenticatedRequest, @Param("id") id: string, @Body() raw: unknown) {
    const body = objectBody(raw);
    if ("userId" in body) throw new BadRequestException("Cluster ownership cannot be changed.");
    const data: { name?: string; description?: string | null; parentClusterId?: string | null } = {};
    if ("name" in body) data.name = requiredText(body.name, "name");
    if ("description" in body) data.description = optionalText(body.description, "description");
    if ("parentClusterId" in body) data.parentClusterId = body.parentClusterId === null ? null : uuid(body.parentClusterId, "parentClusterId");
    if (!Object.keys(data).length) throw new BadRequestException("At least one supported field is required.");
    return this.clusters.updateCluster(req.user, uuid(id, "id"), data);
  }

  @Delete("clusters/:id")
  deleteCluster(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.clusters.deleteCluster(req.user, uuid(id, "id"));
  }

  @Get("clusters/:clusterId/memberships")
  listMemberships(@Req() req: AuthenticatedRequest, @Param("clusterId") clusterId: string) {
    return this.clusters.listMemberships(req.user, uuid(clusterId, "clusterId"));
  }

  @Post("clusters/:clusterId/memberships")
  addMembership(@Req() req: AuthenticatedRequest, @Param("clusterId") clusterId: string, @Body() raw: unknown) {
    const body = objectBody(raw);
    return this.clusters.addMembership(req.user, uuid(clusterId, "clusterId"), uuid(body.senseNodeId, "senseNodeId"));
  }

  @Delete("cluster-memberships/:id")
  removeMembership(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.clusters.removeMembership(req.user, uuid(id, "id"));
  }
}
