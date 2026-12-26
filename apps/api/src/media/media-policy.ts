import { BadRequestException, ForbiddenException } from "@nestjs/common";
import type { AuthenticatedUser } from "../auth/auth.guard.js";

export const MEDIA_LIMITS = {
  maxFileBytes: 4 * 1024 * 1024,
  accountBytes: 150 * 1024 * 1024,
  maxBackgrounds: 5,
  maxImagePixels: 25_000_000,
  maxImageDimension: 12_000,
  globalStorageBytes: 4_000_000_000,
  classAOperations: 500_000,
  classBOperations: 5_000_000,
  // Keep media reads below the Neon Free shared transfer allowance, reserving headroom for Postgres and Functions.
  monthlyTransferBytes: 1_610_612_736,
  warningRatio: 0.8,
  uploadReservationMinutes: 15,
  // S3-compatible presigned PUTs are capped at 15 minutes; wait 5 additional minutes
  // after LastModified before deleting an unreferenced object.
  stagingOrphanGraceMinutes: 20,
  stagingOrphanSweepIntervalMinutes: 24 * 60,
  orphanSweepMaxPagesPerRun: 5,
  deletionGraceHours: 72,
  signedReadSeconds: 180,
} as const;

export type MediaCategory = "AVATAR" | "BACKGROUND";
export type ImageContentType = "image/jpeg" | "image/png" | "image/webp";
export type BackgroundScope = "APPLICATION" | "WORKSPACE" | "PANEL";
export const PANEL_BACKGROUND_KEYS = ["page-content", "content-card"] as const;
export type BackgroundSettings = {
  fit: "cover" | "contain";
  position: "center" | "top" | "bottom" | "left" | "right";
  opacity: number;
  blur: number;
  overlayColor: string | null;
};

export function isImageContentType(value: unknown): value is ImageContentType {
  return value === "image/jpeg" || value === "image/png" || value === "image/webp";
}

export function isMediaCategory(value: unknown): value is MediaCategory {
  return value === "AVATAR" || value === "BACKGROUND";
}

export function getBackgroundScopeKey(scope: BackgroundScope, rawKey?: string): string {
  const key = rawKey ?? "";
  if (scope === "APPLICATION") {
    if (key !== "") throw new BadRequestException("Application background scope does not accept a scope key.");
    return "";
  }
  if (scope === "WORKSPACE") {
    if (["VOCABULARY", "GRAPH", "IMPORT", "GRAPH_CANVAS"].includes(key)) return key;
    if (/^GRAPH_CANVAS:[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(key)) return key;
    throw new BadRequestException("Workspace scope key must be VOCABULARY, GRAPH, IMPORT, GRAPH_CANVAS, or a Graph Canvas Workspace override.");
  }
  if (!(PANEL_BACKGROUND_KEYS as readonly string[]).includes(key)) {
    throw new BadRequestException("Panel scope key must be page-content or content-card.");
  }
  return key;
}

export function parseBackgroundSettings(value: unknown): BackgroundSettings {
  const fallback: BackgroundSettings = {
    fit: "cover",
    position: "center",
    opacity: 1,
    blur: 0,
    overlayColor: null,
  };
  if (value === undefined || value === null) return fallback;
  if (typeof value !== "object" || Array.isArray(value)) {
    throw new BadRequestException("Background settings must be an object.");
  }
  const body = value as Record<string, unknown>;
  const allowed = new Set(["fit", "position", "opacity", "blur", "overlayColor"]);
  if (Object.keys(body).some((key) => !allowed.has(key))) {
    throw new BadRequestException("Background settings contain an unsupported field.");
  }
  const fit = body.fit ?? fallback.fit;
  const position = body.position ?? fallback.position;
  const opacity = body.opacity ?? fallback.opacity;
  const blur = body.blur ?? fallback.blur;
  const overlayColor = body.overlayColor ?? fallback.overlayColor;
  if (fit !== "cover" && fit !== "contain") throw new BadRequestException("fit must be cover or contain.");
  if (!["center", "top", "bottom", "left", "right"].includes(String(position))) {
    throw new BadRequestException("position is invalid.");
  }
  if (typeof opacity !== "number" || !Number.isFinite(opacity) || opacity < 0 || opacity > 1) {
    throw new BadRequestException("opacity must be between 0 and 1.");
  }
  if (typeof blur !== "number" || !Number.isFinite(blur) || blur < 0 || blur > 20) {
    throw new BadRequestException("blur must be between 0 and 20.");
  }
  if (overlayColor !== null && (typeof overlayColor !== "string" || !/^#[0-9a-fA-F]{6}$/.test(overlayColor))) {
    throw new BadRequestException("overlayColor must be null or a six-digit HEX color.");
  }
  return {
    fit,
    position: position as BackgroundSettings["position"],
    opacity,
    blur,
    overlayColor: typeof overlayColor === "string" ? overlayColor.toLowerCase() : null,
  };
}

export function assertCanManageMedia(
  actor: AuthenticatedUser,
  ownerUserId: string,
): void {
  if (actor.role !== "ADMIN" && actor.id !== ownerUserId) {
    throw new ForbiddenException("You cannot change another user's media.");
  }
}

export function canReadMedia(
  actor: AuthenticatedUser,
  asset: {
    ownerUserId: string | null;
    category: MediaCategory;
    source: "USER_UPLOAD" | "SYSTEM";
    visibility: "PRIVATE" | "AUTHENTICATED" | "PUBLIC";
    publishedAt: Date | null;
  },
): boolean {
  if (asset.source === "SYSTEM") {
    return asset.visibility === "PUBLIC" && asset.publishedAt !== null;
  }
  if (asset.category === "AVATAR" && asset.visibility === "AUTHENTICATED") {
    return true;
  }
  return actor.role === "ADMIN" || actor.id === asset.ownerUserId;
}
