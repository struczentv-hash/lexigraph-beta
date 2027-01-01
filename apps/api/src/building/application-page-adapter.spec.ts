import { BadRequestException } from "@nestjs/common";
import { describe, expect, it } from "vitest";
import { createVocabularyPageContent, migrateLegacyVocabularyRegion, parseApplicationPageKey, validateApplicationPageRegion, VOCABULARY_FUNCTIONAL_BLOCKS } from "./application-page-adapter.js";

const content = (regionKey: string) => ({
  schemaVersion: 1,
  root: { id: "root", type: "Section", props: {}, children: [
    { id: "region", type: "ApplicationRegion", props: { regionKey }, children: [] },
  ] },
});

describe("Application Page adapter contract", () => {
  it("accepts only code-owned application Page keys", () => {
    expect(parseApplicationPageKey("VOCABULARY")).toBe("VOCABULARY");
    expect(parseApplicationPageKey("GRAPH")).toBe("GRAPH");
    expect(() => parseApplicationPageKey("vocabulary")).toThrow(BadRequestException);
  });

  it("requires exactly one protected region with the exact bound key", () => {
    expect(() => validateApplicationPageRegion(content("VOCABULARY"), "VOCABULARY")).not.toThrow();
    expect(() => validateApplicationPageRegion(content("GRAPH"), "VOCABULARY")).toThrow(BadRequestException);
    expect(() => validateApplicationPageRegion({ schemaVersion: 1, root: { id: "root", type: "Section", props: {}, children: [] } }, "GRAPH")).toThrow(BadRequestException);
    const hidden = content("GRAPH");
    hidden.root.children[0].props.hidden = true;
    expect(() => validateApplicationPageRegion(hidden, "GRAPH")).toThrow(/cannot be hidden/);
    const nested = content("GRAPH");
    nested.root.children[0].children.push({ id: "child", type: "Text", props: {}, children: [] });
    expect(() => validateApplicationPageRegion(nested, "GRAPH")).toThrow(/cannot contain editable child/);
  });
});
describe("Vocabulary Functional Asset structure", () => {
  it("provisions exactly five named blocks in a responsive two-column layout", () => {
    const content = createVocabularyPageContent();
    const root = content.root as { children: Array<{ type: string; props?: Record<string, unknown>; children?: Array<{ type: string; props?: Record<string, unknown> }> }> };
    const types: string[] = [];
    const visit = (node: { type: string; children?: Array<{ type: string; children?: any[] }> }) => { types.push(node.type); (node.children ?? []).forEach(child => visit(child)); };
    visit(root as any);
    for (const type of VOCABULARY_FUNCTIONAL_BLOCKS) expect(types.filter(value => value === type)).toHaveLength(1);
    const row = (root.children ?? []).find(node => node.type === "Row");
    const list = row?.children?.find(node => node.type === "VocabularyWordList");
    const detail = row?.children?.find(node => node.type === "Column");
    expect(list?.props).toMatchObject({ width: "27%" });
    expect(detail?.props).toMatchObject({ width: "70%" });
    validateApplicationPageRegion(content, "VOCABULARY");
  });

  it("converts only the legacy ApplicationRegion and preserves surrounding components", () => {
    const legacy = {
      schemaVersion: 1,
      root: {
        id: "root", type: "Section", props: {},
        children: [
          { id: "intro", type: "Text", props: { text: "Owner content before" }, children: [] },
          { id: "runtime", type: "ApplicationRegion", props: { regionKey: "VOCABULARY" }, children: [] },
          { id: "outro", type: "Text", props: { text: "Owner content after" }, children: [] },
        ],
      },
    };
    const result = migrateLegacyVocabularyRegion(legacy);
    expect(result.changed).toBe(true);
    const children = (result.content.root as { children: Array<{ id: string; type: string; props: Record<string, unknown>; children: unknown[] }> }).children;
    expect(children[0]).toMatchObject({ id: "intro", props: { text: "Owner content before" } });
    expect(children[2]).toMatchObject({ id: "outro", props: { text: "Owner content after" } });
    expect(children[1].type).toBe("Section");
    validateApplicationPageRegion(result.content, "VOCABULARY");
  });

  it("does not mutate an already-converted tree", () => {
    const content = createVocabularyPageContent();
    const result = migrateLegacyVocabularyRegion(content);
    expect(result.changed).toBe(false);
    expect(result.content).toEqual(content);
  });

  it("rejects a partial or duplicated functional block set", () => {
    const content = createVocabularyPageContent();
    const root = content.root as { children: Array<{ type: string; children?: Array<Record<string, unknown>> }> };
    const row = root.children.find(node => node.type === "Row");
    const column = row?.children?.find(node => node.type === "Column");
    if (column?.children) column.children = column.children.filter(node => node.type !== "VocabularySenseList");
    expect(() => validateApplicationPageRegion(content, "VOCABULARY")).toThrow(/five registered functional blocks/);
  });
});
