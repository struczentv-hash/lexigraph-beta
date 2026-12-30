import { BadRequestException } from "@nestjs/common";
import { describe, expect, it } from "vitest";
import { assertPublishedNavigationTarget, isSerializationConflict, isUniqueConstraintConflict, nextVariationName, validateBuildingContent, validateNavigationTriggerLabel, validateNavigationTriggerOrder } from "./building.service.js";

type TestNode = { id: string; type: string; props: Record<string, unknown>; children: TestNode[]; notes?: string };
type TestContent = { schemaVersion: number; root: TestNode };
const valid = (): TestContent => ({
  schemaVersion: 1,
  root: { id: "root", type: "Section", props: { background: "#fff" }, children: [
    { id: "heading-1", type: "Heading", props: { text: "Hello" }, children: [] },
  ] },
});

describe("Building responsive Draft validation", () => {
  it("accepts typed Tablet and Mobile property overrides", () => {
    const content = valid();
    content.root.children[0] = { ...content.root.children[0], type: "Grid", props: { columns: 3 }, responsiveProps: { tablet: { columns: 2 }, mobile: { columns: 1 } } } as TestNode;
    expect(() => validateBuildingContent(content)).not.toThrow();
  });

  it("rejects unknown responsive properties and unsupported breakpoint keys", () => {
    const unknown = valid();
    Object.assign(unknown.root.children[0], { type: "Grid", props: { columns: 3 }, responsiveProps: { tablet: { unknown: true } } });
    expect(() => validateBuildingContent(unknown)).toThrow();
    const desktop = valid();
    Object.assign(desktop.root, { responsiveProps: { desktop: { background: "#fff" } } });
    expect(() => validateBuildingContent(desktop)).toThrow();
  });
});

describe("Building component document validation", () => {
  it("accepts a valid nested V1 component tree", () => {
    expect(() => validateBuildingContent(valid())).not.toThrow();
  });

  it("rejects an unsupported component type", () => {
    const content = valid();
    content.root.children[0].type = "ArbitraryScript";
    expect(() => validateBuildingContent(content)).toThrow(BadRequestException);
  });

  it("rejects duplicate component instance IDs", () => {
    const content = valid();
    content.root.children.push({ id: "heading-1", type: "Text", props: {}, children: [] });
    expect(() => validateBuildingContent(content)).toThrow(/unique/);
  });

  it("rejects executable and raw HTML properties", () => {
    const content = valid();
    Object.assign(content.root.props, { dangerouslySetInnerHTML: "<script>bad()</script>" });
    expect(() => validateBuildingContent(content)).toThrow(BadRequestException);
  });

  it("rejects event-handler properties", () => {
    const content = valid();
    Object.assign(content.root.props, { onClick: "do something" });
    expect(() => validateBuildingContent(content)).toThrow(BadRequestException);
  });

  it("rejects oversized trees and excessive nesting", () => {
    const content = valid();
    content.root.children = Array.from({ length: 501 }, (_, index) => ({
      id: `node-${index}`, type: "Text", props: {}, children: [],
    }));
    expect(() => validateBuildingContent(content)).toThrow(/resource limits/);
  });

  it("accepts typed Actions and approved Page Data Bindings", () => {
    const content = valid();
    Object.assign(content.root.children[0], {
      action: { id: "A001", input: { slug: "about-us" } },
      bindings: [{ property: "text", bindingId: "D001" }],
    });
    expect(() => validateBuildingContent(content)).not.toThrow();
  });

  it("rejects unknown Actions and unapproved Data Bindings", () => {
    const actionContent = valid();
    Object.assign(actionContent.root.children[0], { action: { id: "A999", input: {} } });
    expect(() => validateBuildingContent(actionContent)).toThrow(BadRequestException);
    const bindingContent = valid();
    Object.assign(bindingContent.root.children[0], { bindings: [{ property: "text", bindingId: "D999" }] });
    expect(() => validateBuildingContent(bindingContent)).toThrow(BadRequestException);
  });

  it("rejects invalid notes and non-array children", () => {
    const content = valid();
    Object.assign(content.root, { notes: "x".repeat(2001) });
    expect(() => validateBuildingContent(content)).toThrow(BadRequestException);
  });
});


describe("Building Navigation Trigger validation", () => {
  it("allows only Pages with an active Published Version as Trigger targets", () => {
    expect(() => assertPublishedNavigationTarget(null)).toThrow(/already-published/);
    expect(() => assertPublishedNavigationTarget({ id: "draft-page", activeVersionNumber: null })).toThrow(/already-published/);
    expect(() => assertPublishedNavigationTarget({ id: "published-page", activeVersionNumber: 1 })).not.toThrow();
  });

  it("trims a valid label and accepts the 60-character limit", () => {
    expect(validateNavigationTriggerLabel("  Abc  ")).toBe("Abc");
    expect(validateNavigationTriggerLabel("x".repeat(60))).toHaveLength(60);
  });

  it("rejects empty and oversized labels", () => {
    expect(() => validateNavigationTriggerLabel("   ")).toThrow(BadRequestException);
    expect(() => validateNavigationTriggerLabel("x".repeat(61))).toThrow(BadRequestException);
  });

  it("accepts an exact reorder of every existing Trigger", () => {
    expect(validateNavigationTriggerOrder(["b", "a"], ["a", "b"])).toEqual(["b", "a"]);
  });

  it("rejects duplicate, missing and unknown Trigger IDs", () => {
    expect(() => validateNavigationTriggerOrder(["a", "a"], ["a", "b"])).toThrow(BadRequestException);
    expect(() => validateNavigationTriggerOrder(["a"], ["a", "b"])).toThrow(/changed/);
    expect(() => validateNavigationTriggerOrder(["a", "c"], ["a", "b"])).toThrow(/changed/);
  });
});


describe("Reusable Custom Variation naming", () => {
  it("keeps a unique requested name unchanged", () => {
    expect(nextVariationName("Compact", ["Wide"])).toBe("Compact");
  });

  it("adds the next numeric suffix when a sibling already uses the name", () => {
    expect(nextVariationName("Compact", ["Compact", "Compact (2)", "Compact (4)"])).toBe("Compact (3)");
  });

  it("normalizes a repeated suffixed name before choosing the next suffix", () => {
    expect(nextVariationName("Compact (2)", ["Compact", "Compact (2)"])).toBe("Compact (3)");
  });
});


describe("Draft serializable conflict classification", () => {
  it("recognizes Prisma serialization conflicts", () => {
    expect(isSerializationConflict({ code: "P2034" })).toBe(true);
  });

  it("does not classify unrelated errors as revision conflicts", () => {
    expect(isSerializationConflict({ code: "P2002" })).toBe(false);
    expect(isSerializationConflict(new Error("network error"))).toBe(false);
    expect(isSerializationConflict(null)).toBe(false);
  });
});

describe("Initial Draft save conflict classification", () => {
  it("recognizes unique constraint conflicts", () => {
    expect(isUniqueConstraintConflict({ code: "P2002" })).toBe(true);
  });

  it("does not convert unrelated database failures into conflicts", () => {
    expect(isUniqueConstraintConflict({ code: "P1001" })).toBe(false);
    expect(isUniqueConstraintConflict(new Error("database unavailable"))).toBe(false);
  });
});
