import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
  Res,
  UseGuards,
} from "@nestjs/common";
import type { AuthenticatedUser } from "../auth/auth.guard.js";
import { AuthGuard } from "../auth/auth.guard.js";
import { Roles } from "../auth/roles.decorator.js";
import { RolesGuard } from "../auth/roles.guard.js";
import {
  isImageContentType,
  isMediaCategory,
  type BackgroundScope,
} from "./media-policy.js";
import { MediaService } from "./media.service.js";

interface MediaRequest { user?: AuthenticatedUser }

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function objectBody(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new BadRequestException("Request body must be an object.");
  }
  return value as Record<string, unknown>;
}

function allowedFields(body: Record<string, unknown>, fields: string[]) {
  if (Object.keys(body).some((key) => !fields.includes(key))) {
    throw new BadRequestException("Request body contains an unsupported field.");
  }
}

function requiredUuid(value: unknown, field: string): string {
  if (typeof value !== "string" || !UUID_PATTERN.test(value)) {
    throw new BadRequestException(`${field} must be a valid UUID.`);
  }
  return value.toLowerCase();
}

function optionalUuid(value: unknown, field: string): string | undefined {
  if (value === undefined) return undefined;
  return requiredUuid(value, field);
}

function currentUser(request: MediaRequest): AuthenticatedUser {
  if (!request.user) throw new BadRequestException("Authenticated user context is missing.");
  return request.user;
}

function parseScope(value: unknown): BackgroundScope {
  if (value !== "APPLICATION" && value !== "WORKSPACE" && value !== "PANEL") {
    throw new BadRequestException("scope must be APPLICATION, WORKSPACE, or PANEL.");
  }
  return value;
}

@Controller("media")
@UseGuards(AuthGuard, RolesGuard)
export class MediaController {
  constructor(private readonly media: MediaService) {}

  @Get("me")
  getMyMedia(@Req() request: MediaRequest) {
    return this.media.getMyMedia(currentUser(request));
  }

  @Post("uploads")
  createUploadIntent(@Req() request: MediaRequest, @Body() rawBody: unknown) {
    const actor = currentUser(request);
    const body = objectBody(rawBody);
    allowedFields(body, ["category", "contentType", "byteSize", "targetUserId", "replacesAssetId", "systemDefault"]);
    if (!isMediaCategory(body.category)) throw new BadRequestException("category must be AVATAR or BACKGROUND.");
    if (!isImageContentType(body.contentType)) throw new BadRequestException("Only JPEG, PNG, and WebP images are supported.");
    if (!Number.isSafeInteger(body.byteSize)) throw new BadRequestException("byteSize must be an integer.");
    if (body.systemDefault !== undefined && typeof body.systemDefault !== "boolean") {
      throw new BadRequestException("systemDefault must be a boolean.");
    }
    return this.media.createUploadIntent(actor, {
      category: body.category,
      contentType: body.contentType,
      byteSize: body.byteSize as number,
      targetUserId: optionalUuid(body.targetUserId, "targetUserId"),
      replacesAssetId: optionalUuid(body.replacesAssetId, "replacesAssetId"),
      systemDefault: body.systemDefault === true,
    });
  }

  @Post("uploads/:assetId/complete")
  completeUpload(@Req() request: MediaRequest, @Param("assetId") assetId: string) {
    return this.media.completeUpload(currentUser(request), requiredUuid(assetId, "assetId"));
  }

  @Post("uploads/:assetId/cancel")
  cancelUpload(@Req() request: MediaRequest, @Param("assetId") assetId: string) {
    return this.media.cancelUpload(currentUser(request), requiredUuid(assetId, "assetId"));
  }

  @Get("assets/:assetId/read-url")
  getReadUrl(@Req() request: MediaRequest, @Param("assetId") assetId: string) {
    return this.media.getAssetReadUrl(currentUser(request), requiredUuid(assetId, "assetId"));
  }

  @Delete("assets/:assetId")
  deleteAsset(@Req() request: MediaRequest, @Param("assetId") assetId: string) {
    return this.media.deleteAsset(currentUser(request), requiredUuid(assetId, "assetId"));
  }

  @Patch("me/avatar")
  setMyAvatar(@Req() request: MediaRequest, @Body() rawBody: unknown) {
    const body = objectBody(rawBody);
    allowedFields(body, ["mediaAssetId"]);
    if (body.mediaAssetId !== null && body.mediaAssetId !== undefined && typeof body.mediaAssetId !== "string") {
      throw new BadRequestException("mediaAssetId must be a UUID or null.");
    }
    return this.media.setAvatar(
      currentUser(request),
      currentUser(request).id,
      body.mediaAssetId === null || body.mediaAssetId === undefined
        ? null
        : requiredUuid(body.mediaAssetId, "mediaAssetId"),
    );
  }

  @Get("me/background-preferences")
  getBackgroundPreferences(@Req() request: MediaRequest) {
    return this.media.getMyMedia(currentUser(request)).then((data) => data.preferences);
  }

  @Put("me/background-preferences")
  setBackgroundPreference(@Req() request: MediaRequest, @Body() rawBody: unknown) {
    const body = objectBody(rawBody);
    allowedFields(body, ["scope", "scopeKey", "mediaAssetId", "settings"]);
    if (typeof body.mediaAssetId !== "string") throw new BadRequestException("mediaAssetId is required.");
    if (body.scopeKey !== undefined && typeof body.scopeKey !== "string") {
      throw new BadRequestException("scopeKey must be a string.");
    }
    return this.media.upsertBackgroundPreference(currentUser(request), currentUser(request).id, {
      scope: parseScope(body.scope),
      scopeKey: body.scopeKey as string | undefined,
      mediaAssetId: requiredUuid(body.mediaAssetId, "mediaAssetId"),
      settings: body.settings,
    });
  }

  @Delete("me/background-preferences")
  deleteBackgroundPreference(
    @Req() request: MediaRequest,
    @Query("scope") scope: string,
    @Query("scopeKey") scopeKey?: string,
  ) {
    return this.media.deleteBackgroundPreference(currentUser(request), currentUser(request).id, parseScope(scope), scopeKey);
  }

  @Post("me/background-preferences/shuffle")
  shuffleBackground(@Req() request: MediaRequest, @Body() rawBody: unknown) {
    const body = objectBody(rawBody);
    allowedFields(body, ["scope", "scopeKey"]);
    if (body.scopeKey !== undefined && typeof body.scopeKey !== "string") {
      throw new BadRequestException("scopeKey must be a string.");
    }
    return this.media.shuffleBackground(
      currentUser(request),
      currentUser(request).id,
      parseScope(body.scope),
      body.scopeKey as string | undefined,
    );
  }

  @Get("admin/users/:userId")
  @Roles("ADMIN")
  getUserMedia(@Req() request: MediaRequest, @Param("userId") userId: string) {
    return this.media.getAdminUserMedia(currentUser(request), requiredUuid(userId, "userId"));
  }

  @Patch("admin/users/:userId/avatar")
  @Roles("ADMIN")
  setUserAvatar(@Req() request: MediaRequest, @Param("userId") userId: string, @Body() rawBody: unknown) {
    const body = objectBody(rawBody);
    allowedFields(body, ["mediaAssetId"]);
    if (body.mediaAssetId !== null && body.mediaAssetId !== undefined && typeof body.mediaAssetId !== "string") {
      throw new BadRequestException("mediaAssetId must be a UUID or null.");
    }
    return this.media.setAvatar(
      currentUser(request),
      requiredUuid(userId, "userId"),
      body.mediaAssetId === null || body.mediaAssetId === undefined
        ? null
        : requiredUuid(body.mediaAssetId, "mediaAssetId"),
    );
  }


  @Post("assets/:assetId/promote-to-system")
  @Roles("ADMIN")
  promoteToSystem(@Req() request: MediaRequest, @Param("assetId") assetId: string) {
    return this.media.promoteAdminUploadToSystem(currentUser(request), requiredUuid(assetId, "assetId"));
  }

  @Post("system/:assetId/publish")
  @Roles("ADMIN")
  publishSystemAsset(@Req() request: MediaRequest, @Param("assetId") assetId: string) {
    return this.media.publishSystemAsset(currentUser(request), requiredUuid(assetId, "assetId"));
  }

  @Put("admin/users/:userId/background-preferences")
  @Roles("ADMIN")
  setUserBackgroundPreference(
    @Req() request: MediaRequest,
    @Param("userId") userId: string,
    @Body() rawBody: unknown,
  ) {
    const body = objectBody(rawBody);
    allowedFields(body, ["scope", "scopeKey", "mediaAssetId", "settings"]);
    if (typeof body.mediaAssetId !== "string") throw new BadRequestException("mediaAssetId is required.");
    if (body.scopeKey !== undefined && typeof body.scopeKey !== "string") {
      throw new BadRequestException("scopeKey must be a string.");
    }
    return this.media.upsertBackgroundPreference(currentUser(request), requiredUuid(userId, "userId"), {
      scope: parseScope(body.scope),
      scopeKey: body.scopeKey as string | undefined,
      mediaAssetId: requiredUuid(body.mediaAssetId, "mediaAssetId"),
      settings: body.settings,
    });
  }

  @Delete("admin/users/:userId/background-preferences")
  @Roles("ADMIN")
  deleteUserBackgroundPreference(
    @Req() request: MediaRequest,
    @Param("userId") userId: string,
    @Query("scope") scope: string,
    @Query("scopeKey") scopeKey?: string,
  ) {
    return this.media.deleteBackgroundPreference(
      currentUser(request),
      requiredUuid(userId, "userId"),
      parseScope(scope),
      scopeKey,
    );
  }

  @Post("admin/users/:userId/background-preferences/shuffle")
  @Roles("ADMIN")
  shuffleUserBackground(
    @Req() request: MediaRequest,
    @Param("userId") userId: string,
    @Body() rawBody: unknown,
  ) {
    const body = objectBody(rawBody);
    allowedFields(body, ["scope", "scopeKey"]);
    if (body.scopeKey !== undefined && typeof body.scopeKey !== "string") {
      throw new BadRequestException("scopeKey must be a string.");
    }
    return this.media.shuffleBackground(
      currentUser(request),
      requiredUuid(userId, "userId"),
      parseScope(body.scope),
      body.scopeKey as string | undefined,
    );
  }
}

@Controller("media/system")
export class PublicSystemMediaController {
  constructor(private readonly media: MediaService) {}

  @Get()
  list(@Query("category") category?: string) {
    if (category !== undefined && !isMediaCategory(category)) {
      throw new BadRequestException("category must be AVATAR or BACKGROUND.");
    }
    return this.media.listPublishedSystem(category as "AVATAR" | "BACKGROUND" | undefined);
  }

  @Get(":assetId/v:version")
  async readPublishedSystemAsset(
    @Param("assetId") assetId: string,
    @Param("version") rawVersion: string,
    @Headers("if-none-match") ifNoneMatch: string | undefined,
    @Res() response: any,
  ) {
    const version = Number(rawVersion);
    if (!Number.isSafeInteger(version) || version < 1) {
      throw new BadRequestException("Media version must be a positive integer.");
    }
    const result = await this.media.readPublishedSystemAsset(requiredUuid(assetId, "assetId"), version);
    response.setHeader("ETag", result.etag);
    response.setHeader("Cache-Control", "public, max-age=300, must-revalidate");
    response.setHeader("X-Content-Type-Options", "nosniff");
    if (ifNoneMatch?.split(",").map((value) => value.trim()).includes(result.etag)) {
      return response.status(304).end();
    }
    response.setHeader("Content-Type", result.contentType);
    response.setHeader("Content-Length", String(result.buffer.byteLength));
    return response.status(200).send(result.buffer);
  }

  @Get(":assetId/read-url")
  getReadUrl(@Param("assetId") assetId: string) {
    return this.media.getPublishedSystemReadUrl(requiredUuid(assetId, "assetId"));
  }
}


@Controller("media/read")
export class MediaReadController {
  constructor(private readonly media: MediaService) {}

  @Get(":token")
  async read(@Param("token") token: string, @Res() response: any) {
    const result = await this.media.readMediaGrant(token);
    response.setHeader("Content-Type", result.contentType);
    response.setHeader("Content-Length", String(result.buffer.byteLength));
    response.setHeader("Cache-Control", "private, no-store");
    response.setHeader("X-Content-Type-Options", "nosniff");
    return response.status(200).send(result.buffer);
  }
}
