import { describe, expect, it } from "vitest";
import { duplicateNodes, moveNodes, normalizeSelection, selectionRoots, unwrapNode, wrapNodes, type Node } from "./BuildingModeWorkspaceV2.js";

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


describe("Building Canvas Phase 2 component management", () => {
  it("groups compatible sibling Components in a Container without changing their IDs or order", () => {
    const original = tree();
    const grouped = wrapNodes(original, ["a", "b"], "group-1");
    const row = grouped.children[0];
    expect(row.children.map(child => child.id)).toEqual(["group-1", "c"]);
    expect(row.children[0].type).toBe("Container");
    expect(row.children[0].children.map(child => child.id)).toEqual(["a", "b"]);
  });

  it("rejects grouping across different parents", () => {
    const original = tree();
    expect(wrapNodes(original, ["a", "d"], "group-1")).toBe(original);
  });

  it("ungroups a Container by lifting children into the same parent in order", () => {
    const grouped = wrapNodes(tree(), ["a", "b"], "group-1");
    const ungrouped = unwrapNode(grouped, "group-1");
    expect(ungrouped.children[0].children.map(child => child.id)).toEqual(["a", "b", "c"]);
  });

  it("does not ungroup the Page root", () => {
    const original = tree();
    expect(unwrapNode(original, "root")).toBe(original);
  });

  it("duplicates selected subtrees in place and regenerates every nested ID", () => {
    const original = tree();
    const result = duplicateNodes(original, ["row"]);
    const originalIds = new Set<string>();
    const copyIds = new Set(result.ids);
    const collect = (node: Node, target: Set<string>) => {
      target.add(node.id);
      node.children.forEach(child => collect(child, target));
    };
    collect(original.children[0], originalIds);
    expect(result.root.children[0].id).toBe("row");
    expect(result.root.children[1].id).not.toBe("row");
    expect(result.ids).toHaveLength(4);
    expect(result.ids.every(id => !originalIds.has(id))).toBe(true);
    expect(copyIds.size).toBe(4);
  });

  it("duplicates multiple selected roots from different parents without flattening hierarchy", () => {
    const result = duplicateNodes(tree(), ["a", "d"]);
    expect(result.root.children[0].children.map(child => child.id)).toHaveLength(4);
    expect(result.root.children[1].children.map(child => child.id)).toHaveLength(2);
    expect(result.ids).toHaveLength(2);
  });

  it("rejects duplicate operations on the Page root", () => {
    const original = tree();
    expect(duplicateNodes(original, ["root"])).toEqual({ root: original, ids: [] });
  });
});


describe("Building editor history selection normalization", () => {
  it("restores a valid Page-level selection when a history snapshot has no surviving selected nodes", () => {
    expect(normalizeSelection(tree(), ["missing-node"])).toEqual(["root"]);
  });

  it("restores only existing top-level selection roots in document order", () => {
    expect(normalizeSelection(tree(), ["b", "a", "missing-node"])).toEqual(["a", "b"]);
  });

  it("suppresses descendants when restoring a snapshot containing an ancestor and its child", () => {
    expect(normalizeSelection(tree(), ["row", "a"])).toEqual(["row"]);
  });
});
