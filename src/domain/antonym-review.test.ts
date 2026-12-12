import { describe, expect, it } from "vitest";
import { extractMeaningRelationshipReviews } from "./antonym-review.js";

describe("extractMeaningRelationshipReviews", () => {
  it.each(["GRADABLE", "COMPLEMENTARY", "CONVERSE"] as const)(
    "preserves the AI's internal %s Antonym classification",
    (antonymMode) => {
      const reviews = extractMeaningRelationshipReviews({
        result: {
          meaningRelationships: [{
            left: { kind: "INCOMING_SENSE", itemKey: "item-1", senseIndex: 0 },
            right: { kind: "EXISTING_SENSE", senseNodeId: "12345678-1234-4234-8234-123456789012" },
            relationship: "ANTONYM",
            antonymMode,
            confidence: 0.91,
            rationale: "The exact senses express opposing meanings.",
          }],
        },
      });

      expect(reviews).toEqual([expect.objectContaining({
        relationship: "ANTONYM",
        antonymMode,
        strength: null,
        confidence: 0.91,
        left: "item-1 · sense 1",
        right: "Existing sense 12345678",
        validationIssue: null,
      })]);
    },
  );

  it("reports an invalid or missing Antonym classification without inventing one", () => {
    const reviews = extractMeaningRelationshipReviews({
      result: { meaningRelationships: [{ relationship: "ANTONYM", antonymMode: "UNKNOWN" }] },
    });
    expect(reviews[0]).toMatchObject({
      relationship: "ANTONYM",
      antonymMode: null,
      validationIssue: "The Antonym classification is missing or invalid.",
    });
  });

  it("reports Similarity Strength separately and ignores malformed proposal payloads", () => {
    expect(extractMeaningRelationshipReviews({
      result: { meaningRelationships: [{ relationship: "SIMILARITY", strength: 72, confidence: 0.8 }] },
    })[0]).toMatchObject({ relationship: "SIMILARITY", strength: 72, antonymMode: null });
    expect(extractMeaningRelationshipReviews(null)).toEqual([]);
    expect(extractMeaningRelationshipReviews({ result: {} })).toEqual([]);
  });
});
