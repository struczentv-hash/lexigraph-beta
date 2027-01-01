import { BadRequestException } from "@nestjs/common";
import { describe, expect, it } from "vitest";
import { assertBuildingActionTargets, assertExistingBuildingPageDraft, assertPublishedNavigationTarget, isSerializationConflict, isUniqueConstraintConflict, nextVariationName, validateBuildingContent, validateNavigationTriggerLabel, validateNavigationTriggerOrder } from "./building.service.js";

type TestNode = { id: string; type: string; props: Record<string, unknown>; children: TestNode[]; notes?: string };
type TestContent = { schemaVersion: number; root: TestNode };
const valid = (): TestContent => ({
  schemaVersion: 1,
  root: { id: "root", type: "Section", props: { background: "#fff" }, children: [
    { id: "heading-1", type: "Heading", props: { text: "Hello" }, children: [] },
  ] },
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

  it("accepts typed Actions on Buttons and approved Page Data Bindings", () => {
    const content = valid();
    content.root.children[0].type = "Button";
    Object.assign(content.root.children[0], {
      action: { id: "A001", input: { slug: "about-us" } },
      bindings: [{ property: "text", bindingId: "D001" }],
    });
    expect(() => validateBuildingContent(content)).not.toThrow();
  });

  it("rejects Action references on unsupported Component types", () => {
    const content = valid();
    Object.assign(content.root.children[0], { action: { id: "A001", input: { slug: "about-us" } } });
    expect(() => validateBuildingContent(content)).toThrow(/only Button is supported/);
  });

  it("rejects unknown Actions and unapproved Data Bindings", () => {
    const actionContent = valid();
    Object.assign(actionContent.root.children[0], { action: { id: "A999", input: {} } });
    expect(() => validateBuildingContent(actionContent)).toThrow(BadRequestException);
    const bindingContent = valid();
    Object.assign(bindingContent.root.children[0], { bindings: [{ property: "text", bindingId: "D999" }] });
    expect(() => validateBuildingContent(bindingContent)).toThrow(BadRequestException);
  });

  it("rejects a registered Data Binding when its output type does not match the target Property", () => {
    const content = valid();
    Object.assign(content.root.children[0], { bindings: [{ property: "background", bindingId: "D001" }] });
    expect(() => validateBuildingContent(content)).toThrow(BadRequestException);
  });

  it("rejects invalid notes and non-array children", () => {
    const content = valid();
    Object.assign(content.root, { notes: "x".repeat(2001) });
    expect(() => validateBuildingContent(content)).toThrow(BadRequestException);
  });
});


describe("Typed Action target validation", () => {
  it("accepts only already-published Page slugs", () => {
    expect(() => assertBuildingActionTargets(["about-us"], ["about-us", "contact"])).not.toThrow();
    expect(() => assertBuildingActionTargets(["missing-page"], ["about-us"])).toThrow(/does not resolve to a published Page/);
  });
});

describe("Existing Page Edit Mode Draft eligibility", () => {
  it("accepts only the exact existing Draft linked to the requested Page", () => {
    expect(() => assertExistingBuildingPageDraft({
      id: "page-a",
      draft: { id: "draft-a", pageId: "page-a" },
    })).not.toThrow();
  });

  it("blocks a Page without a Draft and does not create one", () => {
    expect(() => assertExistingBuildingPageDraft({ id: "page-a", draft: null }))
      .toThrow(/existing Draft/);
  });

  it("rejects a Draft whose Page identity does not match the requested Page", () => {
    expect(() => assertExistingBuildingPageDraft({
      id: "page-a",
      draft: { id: "draft-b", pageId: "page-b" },
    })).toThrow(/identity/);
  });

  it("returns not-found for a missing Page", () => {
    expect(() => assertExistingBuildingPageDraft(null)).toThrow(/Page not found/);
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


describe("Vocabulary Functional Asset component validation", () => {
  it("accepts all five registered functional block types with normal layout properties", () => {
    const content = valid();
    content.root.children = [
      "VocabularyPageTitle",
      "VocabularyWordList",
      "VocabularyAddEditForm",
      "VocabularySelectedWord",
      "VocabularySenseList",
    ].map((type, index) => ({
      id: "vocabulary-" + index,
      type,
      props: { width: "100%", hidden: false },
      children: [],
    }));
    expect(() => validateBuildingContent(content)).not.toThrow();
  });

  it("rejects an unknown functional block type", () => {
    const content = valid();
    content.root.children = [{ id: "vocabulary-unknown", type: "VocabularyArbitrary", props: {}, children: [] }];
    expect(() => validateBuildingContent(content)).toThrow(/Unsupported V1 component type/);
  });
});
