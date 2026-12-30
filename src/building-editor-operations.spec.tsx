import { describe, expect, it } from "vitest";
import { moveNodes, selectionRoots, type Node } from "./BuildingModeWorkspaceV2.js";

const node = (id: string, type: Node["type"] = "Text", children: Node[] = []): Node => ({
  id, type, props: {}, children,
});
const tree = (): Node => node("root", "Section", [
  node("row", "Row", [node("a"), node("b"), node("c")]),
  node("other", "Column", [node("d")]),
]);

describe("Building Canvas multi-selection operations", () => {
  it("suppresses selected descendants when an ancestor is selected", () => {
    expect(selectionRoots(tree(), ["row", "a", "b"])).toEqual(["row"]);
  });

  it("moves compatible sibling selection roots as one ordered operation", () => {
    const result = moveNodes(tree(), ["a", "b"], "c", false);
    const row = result.children[0];
    expect(row.children.map(child => child.id)).toEqual(["c", "a", "b"]);
  });

  it("moves sibling selection roots into a valid Container as one operation", () => {
    const result = moveNodes(tree(), ["a", "b"], "other", true);
    expect(result.children[0].children.map(child => child.id)).toEqual(["c"]);
    expect(result.children[1].children.map(child => child.id)).toEqual(["d", "a", "b"]);
  });

  it("rejects structural moves across different immediate parents", () => {
    const original = tree();
    expect(moveNodes(original, ["a", "d"], "c", false)).toBe(original);
  });

  it("rejects moving an ancestor into its own descendant", () => {
    const original = tree();
    expect(moveNodes(original, ["row"], "a", true)).toBe(original);
  });

  it("rejects moving the Page root", () => {
    const original = tree();
    expect(moveNodes(original, ["root"], "row", true)).toBe(original);
  });
});


describe("Building Canvas Phase 1 interaction contracts", () => {
  it("keeps multi-selection roots in document order for Canvas drag", () => {
    expect(selectionRoots(tree(), ["b", "a"])).toEqual(["a", "b"]);
  });

  it("keeps nested selections normalized when a parent and child are selected", () => {
    expect(selectionRoots(tree(), ["a", "row"])).toEqual(["row"]);
  });
});
