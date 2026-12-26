import { BadRequestException, ForbiddenException } from "@nestjs/common";
import { describe, expect, it } from "vitest";
import {
  assertCanManageMedia,
  canReadMedia,
  getBackgroundScopeKey,
  parseBackgroundSettings,
} from "./media-policy.js";

const userA = { id: "user-a", username: "a", role: "USER" as const, sessionId: "s1" };
const admin = { id: "admin", username: "admin", role: "ADMIN" as const, sessionId: "s2" };

describe("media access and preference policy", () => {
  it("allows only the owner or ADMIN to manage user-uploaded media", () => {
    expect(() => assertCanManageMedia(userA, "user-a")).not.toThrow();
    expect(() => assertCanManageMedia(admin, "user-a")).not.toThrow();
    expect(() => assertCanManageMedia(userA, "user-b")).toThrow(ForbiddenException);
  });

  it("shares avatars with authenticated accounts but keeps backgrounds private", () => {
    const avatar = {
      ownerUserId: "user-b", category: "AVATAR" as const,
      source: "USER_UPLOAD" as const, visibility: "AUTHENTICATED" as const, publishedAt: null,
    };
    const background = { ...avatar, category: "BACKGROUND" as const, visibility: "PRIVATE" as const };
    expect(canReadMedia(userA, avatar)).toBe(true);
    expect(canReadMedia(userA, background)).toBe(false);
    expect(canReadMedia(admin, background)).toBe(true);
  });

  it("allows anonymous-style system read only after explicit publication", () => {
    const published = {
      ownerUserId: null, category: "BACKGROUND" as const, source: "SYSTEM" as const,
      visibility: "PUBLIC" as const, publishedAt: new Date(),
    };
    expect(canReadMedia(userA, published)).toBe(true);
    expect(canReadMedia(userA, { ...published, publishedAt: null })).toBe(false);
  });

  it("enforces background inheritance scope keys and settings bounds", () => {
    expect(getBackgroundScopeKey("APPLICATION")).toBe("");
    expect(getBackgroundScopeKey("WORKSPACE", "GRAPH")).toBe("GRAPH");
    expect(getBackgroundScopeKey("WORKSPACE", "GRAPH_CANVAS")).toBe("GRAPH_CANVAS");
    expect(getBackgroundScopeKey("WORKSPACE", "GRAPH_CANVAS:11111111-1111-4111-8111-111111111111"))
      .toBe("GRAPH_CANVAS:11111111-1111-4111-8111-111111111111");
    expect(() => getBackgroundScopeKey("WORKSPACE", "GRAPH_CANVAS:not-a-workspace")).toThrow(BadRequestException);
    expect(() => getBackgroundScopeKey("WORKSPACE", "SETTINGS")).toThrow(BadRequestException);
    expect(getBackgroundScopeKey("PANEL", "page-content")).toBe("page-content");
    expect(getBackgroundScopeKey("PANEL", "content-card")).toBe("content-card");
    expect(() => getBackgroundScopeKey("PANEL", "../secret")).toThrow(BadRequestException);
    expect(() => getBackgroundScopeKey("PANEL", "custom-panel")).toThrow(BadRequestException);
    expect(parseBackgroundSettings({ fit: "contain", opacity: 0.5, blur: 3 }).fit).toBe("contain");
    expect(() => parseBackgroundSettings({ blur: 99 })).toThrow(BadRequestException);
  });
});
