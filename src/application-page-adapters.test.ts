import { describe, expect, it } from "vitest";
import { createApplicationPageAdapter, createPublishedBuildingPageAdapter } from "./application-page-adapters.js";

const PAGE_ID = "a3f3c8d1-62c1-4b0d-9e9f-2d2b3f8a7c11";

describe("Application destination adapters", () => {
  it("uses stable code-owned keys and exact authenticated API routes", () => {
    const vocabulary = createApplicationPageAdapter("VOCABULARY");
    const graph = createApplicationPageAdapter("GRAPH");
    expect(vocabulary.contentEndpoint).toBe("/building/application-pages/VOCABULARY");
    expect(vocabulary.editModeEndpoint).toBe("/building/application-pages/VOCABULARY/edit-mode");
    expect(graph.contentEndpoint).toBe("/building/application-pages/GRAPH");
    expect(graph.editModeEndpoint).toBe("/building/application-pages/GRAPH/edit-mode");
    const boundVocabulary = createApplicationPageAdapter("VOCABULARY", "a3f3c8d1-62c1-4b0d-9e9f-2d2b3f8a7c11");
    expect(() => boundVocabulary.editorPath("b4f3c8d1-62c1-4b0d-9e9f-2d2b3f8a7c11")).toThrow(/identity changed/);
  });
});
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