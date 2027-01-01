import { describe, expect, it } from "vitest";
import { createPublishedBuildingPageAdapter } from "./application-page-adapters.js";

const PAGE_ID = "a3f3c8d1-62c1-4b0d-9e9f-2d2b3f8a7c11";

describe("Published Building Page adapter", () => {
  it("uses the immutable Page UUID as its stable key and exact resolver target", () => {
    const adapter = createPublishedBuildingPageAdapter(PAGE_ID);
    expect(adapter.key).toBe("published-building-page:" + PAGE_ID);
    expect(adapter.pageId).toBe(PAGE_ID);
    expect(adapter.editModeEndpoint).toBe("/building/pages/" + PAGE_ID + "/edit-mode");
    expect(adapter.editorPath(PAGE_ID)).toBe("/admin/custom-configuration/building-mode/edit?pageId=" + PAGE_ID);
  });

  it("rejects invalid Page identities before constructing an edit route", () => {
    expect(() => createPublishedBuildingPageAdapter("vocabulary")).toThrow(/valid BuildingPage UUID/);
  });

  it("fails closed when the resolver returns a different Page identity", () => {
    const adapter = createPublishedBuildingPageAdapter(PAGE_ID);
    expect(() => adapter.editorPath("b4f3c8d1-62c1-4b0d-9e9f-2d2b3f8a7c11")).toThrow(/does not match/);
  });
});