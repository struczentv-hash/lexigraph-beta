import { BadRequestException, Body, Controller, Delete, Get, Param, Patch, Post, Put, Req, UseGuards } from "@nestjs/common";
import { AuthGuard, type AuthenticatedUser } from "../auth/auth.guard.js";
import { Roles } from "../auth/roles.decorator.js";
import { RolesGuard } from "../auth/roles.guard.js";
import { BuildingService } from "./building.service.js";
import { listBuildingPropertySchemas } from "./building-property-schema.js";
import { listApprovedBuildingDataBindings, listBuildingActions } from "./building-action-registry.js";

interface RequestWithUser { user: AuthenticatedUser; }
function body(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) throw new BadRequestException("Request body must be an object.");
  return value as Record<string, unknown>;
}
function uuid(value: string): string {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)) throw new BadRequestException("id must be a UUID.");
  return value;
}

@Controller("building")
@UseGuards(AuthGuard, RolesGuard)
@Roles("ADMIN")
export class BuildingController {
  constructor(private readonly building: BuildingService) {}

  @Get("property-schemas")
  listPropertySchemas() { return { schemaVersion: 1, components: listBuildingPropertySchemas() }; }

  @Get("property-defaults")
  getPropertyDefaults() { return this.building.getPropertyDefaults(); }

  @Put("property-defaults/:componentType")
  updatePropertyDefaults(@Param("componentType") componentType: string, @Body() raw: unknown) {
    const data = body(raw);
    if (typeof data.expectedRevision !== "number") throw new BadRequestException("expectedRevision is required.");
    return this.building.updatePropertyDefaults(componentType, data.values, data.expectedRevision);
  }

  @Get("state-definitions")
  listStateDefinitions() { return this.building.listStateDefinitions(); }

  @Put("state-definitions/:id")
  saveStateDefinition(@Param("id") id: string, @Body() raw: unknown) {
    const data = body(raw);
    if (typeof data.expectedVersion !== "number") throw new BadRequestException("expectedVersion is required.");
    return this.building.saveStateDefinition({ ...body(data.definition), id }, data.expectedVersion);
  }

  @Delete("state-definitions/:id")
  deleteStateDefinition(@Param("id") id: string, @Body() raw: unknown) {
    const version = body(raw).expectedVersion;
    if (typeof version !== "number") throw new BadRequestException("expectedVersion is required.");
    return this.building.deleteStateDefinition(id, version);
  }

  @Post("pages/:id/components/:componentId/states/:definitionId/adopt")
  adoptStateDefinition(@Req() req: RequestWithUser, @Param("id") id: string, @Param("componentId") componentId: string, @Param("definitionId") definitionId: string, @Body() raw: unknown) {
    const revision = body(raw).expectedRevision;
    if (typeof revision !== "number") throw new BadRequestException("expectedRevision is required.");
    return this.building.adoptStateDefinition(req.user.id, uuid(id), componentId, definitionId, revision);
  }

  @Get("actions")
  listActions() { return listBuildingActions("ADMIN"); }

  @Get("data-bindings")
  listDataBindings() { return listApprovedBuildingDataBindings(); }

  @Get("components")
  listDefinitions() { return this.building.listDefinitions(); }

  @Post("components")
  createDefinition(@Req() req: RequestWithUser, @Body() raw: unknown) {
    const data = body(raw);
    if (typeof data.name !== "string") throw new BadRequestException("name is required.");
    if (data.description !== undefined && data.description !== null && typeof data.description !== "string") throw new BadRequestException("description must be text.");
    if (data.parentDefinitionId !== undefined && data.parentDefinitionId !== null && typeof data.parentDefinitionId !== "string") throw new BadRequestException("parentDefinitionId must be a UUID.");
    return this.building.createDefinition(
      req.user.id, data.name, typeof data.description === "string" ? data.description : null,
      data.content, typeof data.parentDefinitionId === "string" ? uuid(data.parentDefinitionId) : null,
    );
  }

  @Patch("components/:id")
  updateDefinition(@Param("id") id: string, @Body() raw: unknown) {
    const data = body(raw);
    if (typeof data.name !== "string") throw new BadRequestException("name is required.");
    if (data.description !== undefined && data.description !== null && typeof data.description !== "string") throw new BadRequestException("description must be text.");
    return this.building.updateDefinition(uuid(id), data.name, typeof data.description === "string" ? data.description : null, data.content);
  }

  @Delete("components/:id")
  deleteDefinition(@Param("id") id: string) { return this.building.deleteDefinition(uuid(id)); }

  @Get("navigation-triggers")
  listNavigationTriggers() { return this.building.listNavigationTriggers(); }

  @Post("navigation-triggers")
  createNavigationTrigger(@Req() req: RequestWithUser, @Body() raw: unknown) {
    const data = body(raw);
    if (typeof data.label !== "string" || typeof data.pageId !== "string") {
      throw new BadRequestException("label and pageId are required.");
    }
    return this.building.createNavigationTrigger(req.user.id, data.label, uuid(data.pageId));
  }

  @Patch("navigation-triggers/:id")
  updateNavigationTrigger(@Param("id") id: string, @Body() raw: unknown) {
    const data = body(raw);
    if (typeof data.label !== "string" || typeof data.pageId !== "string") {
      throw new BadRequestException("label and pageId are required.");
    }
    return this.building.updateNavigationTrigger(uuid(id), data.label, uuid(data.pageId));
  }

  @Put("navigation-triggers/order")
  reorderNavigationTriggers(@Body() raw: unknown) {
    const ids = body(raw).ids;
    if (!Array.isArray(ids) || ids.some(value => typeof value !== "string")) {
      throw new BadRequestException("ids must be an array of Trigger UUIDs.");
    }
    return this.building.reorderNavigationTriggers(ids.map(value => uuid(value)));
  }

  @Delete("navigation-triggers/:id")
  deleteNavigationTrigger(@Param("id") id: string) {
    return this.building.deleteNavigationTrigger(uuid(id));
  }

  @Get("pages")
  list() { return this.building.list(); }

  @Post("pages")
  create(@Req() req: RequestWithUser, @Body() raw: unknown) {
    const value = body(raw).title;
    if (typeof value !== "string") throw new BadRequestException("title is required.");
    return this.building.create(req.user.id, value);
  }

  @Patch("pages/:id")
  updateSettings(@Param("id") id: string, @Body() raw: unknown) {
    const data = body(raw);
    if (typeof data.title !== "string" || !["NAVIGATION", "PAGE_LINK", "UNLISTED"].includes(String(data.exposure))) {
      throw new BadRequestException("title and a valid exposure mode are required.");
    }
    return this.building.updateSettings(uuid(id), data.title, data.exposure as "NAVIGATION" | "PAGE_LINK" | "UNLISTED");
  }

  @Get("application-pages")
  listApplicationPageBindings() { return this.building.listApplicationPageBindings(); }

  @Put("application-pages/:key")
  bindApplicationPage(@Param("key") key: string, @Body() raw: unknown) {
    const pageId = body(raw).pageId;
    if (pageId !== null && typeof pageId !== "string") throw new BadRequestException("pageId must be a UUID or null.");
    return this.building.bindApplicationPage(key, pageId === null ? null : uuid(pageId as string));
  }

  @Get("application-pages/:key/edit-mode")
  resolveApplicationPageForEdit(@Param("key") key: string) {
    return this.building.resolveApplicationPageForEdit(key);
  }
  @Get("pages/:id/edit-mode")
  resolveExistingPageForEdit(@Param("id") id: string) {
    return this.building.resolveExistingPageForEdit(uuid(id));
  }

  @Get("pages/:id")
  get(@Param("id") id: string) { return this.building.get(uuid(id)); }

  @Put("pages/:id/draft")
  saveDraft(@Req() req: RequestWithUser, @Param("id") id: string, @Body() raw: unknown) {
    const data = body(raw);
    if (typeof data.expectedRevision !== "number") throw new BadRequestException("expectedRevision is required.");
    return this.building.saveDraft(req.user.id, uuid(id), data.content, data.expectedRevision);
  }

  @Get("pages/:id/versions")
  versionHistory(@Param("id") id: string) { return this.building.versionHistory(uuid(id)); }

  @Get("pages/:id/versions/:versionNumber")
  getVersion(@Param("id") id: string, @Param("versionNumber") rawVersion: string) {
    const versionNumber = Number(rawVersion);
    if (!Number.isSafeInteger(versionNumber) || versionNumber < 1) throw new BadRequestException("versionNumber must be a positive integer.");
    return this.building.getVersion(uuid(id), versionNumber);
  }

  @Post("pages/:id/rollback")
  rollback(@Req() req: RequestWithUser, @Param("id") id: string, @Body() raw: unknown) {
    const data = body(raw);
    if (typeof data.versionNumber !== "number" || !Number.isSafeInteger(data.versionNumber) || data.versionNumber < 1 ||
        !(data.expectedActiveVersionNumber === null || (typeof data.expectedActiveVersionNumber === "number" && Number.isSafeInteger(data.expectedActiveVersionNumber) && data.expectedActiveVersionNumber >= 1))) {
      throw new BadRequestException("versionNumber and expectedActiveVersionNumber are required.");
    }
    return this.building.rollback(req.user.id, uuid(id), data.versionNumber, data.expectedActiveVersionNumber);
  }

  @Post("pages/:id/publish")
  publish(@Req() req: RequestWithUser, @Param("id") id: string, @Body() raw: unknown) {
    const revision = body(raw).expectedRevision;
    if (typeof revision !== "number") throw new BadRequestException("expectedRevision is required.");
    return this.building.publish(req.user.id, uuid(id), revision);
  }
}

@Controller("building/public")
export class BuildingPublicController {
  constructor(private readonly building: BuildingService) {}
  @Get("navigation-triggers")
  navigationTriggers() { return this.building.listNavigationTriggers(); }
  @Get(":slug")
  get(@Param("slug") slug: string) { return this.building.publicPage(slug); }
}


@Controller("building/application-pages")
@UseGuards(AuthGuard)
export class BuildingApplicationController {
  constructor(private readonly building: BuildingService) {}

  @Get(":key")
  getApplicationPage(@Param("key") key: string) {
    return this.building.getApplicationPage(key);
  }
}