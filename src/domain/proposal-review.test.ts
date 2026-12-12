import { describe, expect, it } from "vitest";
import { extractProposalReview } from "./proposal-review.js";

describe("extractProposalReview", () => {
  it("summarizes batch inputs, canonical sense resolution, relationships, and all Cluster operations", () => {
    const review = extractProposalReview({
      schemaVersion: "1.1",
      input: {
        incomingItems: [{
          itemKey: "item-a", headword: "bright", lexicalType: "WORD",
          senses: [{ partOfSpeech: "ADJECTIVE", vietnameseMeaning: "sáng" }],
        }],
        existingGraph: {
          profiles: [{
            id: "profile-existing", headword: "illuminate", lexicalType: "WORD",
            senses: [{ id: "sense-existing", partOfSpeech: "VERB", vietnameseMeaning: "chiếu sáng" }],
          }],
          meaningBonds: [{ id: "bond-1" }],
          wordformBonds: [],
          clusters: [{ id: "cluster-1", name: "Light" }, { id: "cluster-2", name: "Energy" }],
        },
      },
      result: {
        summary: "One new sense and one related meaning.",
        senseCandidates: [
          {
            sourceItemKey: "item-a", sourceSenseIndex: 0,
            sense: { partOfSpeech: "ADJECTIVE", vietnameseMeaning: "sáng" },
            resolution: "CREATE", confidence: 0.92, rationale: "A distinct adjective sense.",
          },
          {
            sourceItemKey: "item-a", sourceSenseIndex: 0,
            sense: { partOfSpeech: "ADJECTIVE", vietnameseMeaning: "sáng" },
            resolution: "DUPLICATE_EXISTING", canonicalSenseId: "sense-existing",
            confidence: 0.81, rationale: "Equivalent to the canonical sense.",
          },
        ],
        meaningRelationships: [{
          left: { kind: "INCOMING_SENSE", itemKey: "item-a", senseIndex: 0 },
          right: { kind: "EXISTING_SENSE", senseNodeId: "sense-existing" },
          relationship: "SIMILARITY", strength: 76, confidence: 0.88, rationale: "Strong overlap.",
        }],
        wordformRelationships: [{
          left: { kind: "INCOMING_PROFILE", itemKey: "item-a" },
          right: { kind: "EXISTING_PROFILE", wordProfileId: "profile-existing" },
          confidence: 0.9,
          verification: { decision: "PERSIST", level: 2, evidence: "Shared root with two affix changes." },
        }],
        clusterOperations: [
          { kind: "CREATE", name: "Light", parentClusterId: null, senseRefs: [{}, {}, {}, {}], rationale: "Shared theme." },
          { kind: "REPARENT", clusterId: "cluster-1", parentClusterId: "cluster-2", rationale: "Clarify hierarchy." },
          { kind: "MOVE", sourceClusterId: "cluster-1", targetClusterId: "cluster-2", senseRefs: [{}], rationale: "Move a sense." },
          { kind: "MERGE", targetClusterId: "cluster-1", sourceClusterIds: ["cluster-2"], rationale: "Combine duplicates." },
          { kind: "SPLIT", sourceClusterId: "cluster-1", newName: "Brightness", senseRefs: [{}, {}, {}, {}], rationale: "Separate topic." },
          { kind: "UNKNOWN", rationale: "Ignore unsupported legacy data." },
        ],
      },
    });

    expect(review).not.toBeNull();
    expect(review).toMatchObject({
      summary: "One new sense and one related meaning.",
      inputItems: [{ headword: "bright", lexicalType: "WORD", senses: [{ vietnameseMeaning: "sáng" }] }],
      existingProfileCount: 1,
      existingSenseCount: 1,
      existingMeaningBondCount: 1,
      existingClusterCount: 1,
      hasStructuredResult: true,
    });
    expect(review?.senseCandidates.map((candidate) => candidate.resolution))
      .toEqual(["CREATE", "DUPLICATE_EXISTING"]);
    expect(review?.senseCandidates[1].canonicalSenseId).toBe("sense-existing");
    expect(review?.meaningRelationships[0]).toMatchObject({
      left: "bright · ADJECTIVE · sáng",
      right: "illuminate · VERB · chiếu sáng",
      strength: 76,
    });
    expect(review?.wordformRelationships[0]).toMatchObject({
      left: "bright", right: "illuminate", decision: "PERSIST", level: 2,
    });
    expect(review?.clusterOperations.map((operation) => operation.kind))
      .toEqual(["CREATE", "REPARENT", "MOVE", "MERGE", "SPLIT"]);
    expect(review?.clusterOperations[1].detail).toContain("Light → parent Energy");
    expect(review?.clusterOperations[3].detail).toContain("Merge Energy into Light");
  });

  it("handles malformed and older proposal payloads without throwing", () => {
    expect(extractProposalReview(null)).toBeNull();
    expect(extractProposalReview("not-json")).toBeNull();
    expect(extractProposalReview({ result: { summary: "Legacy", senseCandidates: [] } }))
      .toMatchObject({ summary: "Legacy", inputItems: [], hasStructuredResult: true });
    expect(extractProposalReview({ input: { incomingItems: "bad" }, result: { clusterOperations: [null, { kind: "NOPE" }] } }))
      .toMatchObject({ inputItems: [], clusterOperations: [], hasStructuredResult: true });
  });
});
