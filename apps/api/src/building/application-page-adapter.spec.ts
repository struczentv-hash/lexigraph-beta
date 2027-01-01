import { BadRequestException } from "@nestjs/common";
import { describe, expect, it } from "vitest";
import { parseApplicationPageKey, validateApplicationPageRegion } from "./application-page-adapter.js";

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