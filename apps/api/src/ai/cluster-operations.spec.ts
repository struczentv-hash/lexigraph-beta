import { describe, expect, it } from "vitest";
import { ANALYSIS_SCHEMA_VERSION, type BatchAnalysisInput, type SenseReference } from "./analysis.contracts.js";
import { validateClusterOperations } from "./cluster-operations.js";

const ids = ["s1", "s2", "s3", "s4", "s5", "s6"];
const input: BatchAnalysisInput = {
  schemaVersion: ANALYSIS_SCHEMA_VERSION,
  incomingItems: [{ itemKey: "new", headword: "new", lexicalType: "WORD", senses: [{ partOfSpeech: "NOUN", vietnameseMeaning: "mới" }] }],
  existingGraph: {
    profiles: [{ id: "p1", headword: "existing", lexicalType: "WORD", senses: ids.map((id) => ({ id, partOfSpeech: "NOUN" as const, vietnameseMeaning: id })) }],
    meaningBonds: [], wordformBonds: [],
    clusters: [
      { id: "root", name: "Root", parentClusterId: null, senseNodeIds: ["s1", "s2", "s3", "s4"] },
      { id: "child", name: "Child", parentClusterId: "root", senseNodeIds: ["s5", "s6"] },
      { id: "target", name: "Target", parentClusterId: null, senseNodeIds: [] },
    ],
  },
  calibrationExamples: [],
};
const existing = (senseNodeId: string): SenseReference => ({ kind: "EXISTING_SENSE", senseNodeId });

describe("validateClusterOperations", () => {
  it("accepts CREATE with four distinct owned senses and an existing parent", () => {
    const operations = validateClusterOperations([{
      kind: "CREATE", name: "New group", parentClusterId: "root",
      senseRefs: ids.slice(0, 4).map(existing), rationale: "Four senses share a coherent semantic property.",
    }], input);
    expect(operations).toHaveLength(1);
    expect(operations[0]).toMatchObject({ kind: "CREATE", name: "New group", parentClusterId: "root" });
  });

  it("rejects CREATE below the four-SenseNode threshold and duplicate references", () => {
    expect(() => validateClusterOperations([{
      kind: "CREATE", name: "Too small", parentClusterId: null, senseRefs: ids.slice(0, 3).map(existing), rationale: "Not enough.",
    }], input)).toThrow("at least four");
    expect(() => validateClusterOperations([{
      kind: "CREATE", name: "Duplicate", parentClusterId: null, senseRefs: [existing("s1"), existing("s2"), existing("s3"), existing("s1")], rationale: "Duplicate.",
    }], input)).toThrow("must not contain duplicates");
  });

  it("rejects unknown SenseNodes and Clusters instead of trusting model-supplied IDs", () => {
    expect(() => validateClusterOperations([{
      kind: "CREATE", name: "Bad", parentClusterId: null, senseRefs: ["s1", "s2", "s3", "not-owned"].map(existing), rationale: "Bad references.",
    }], input)).toThrow("unknown existing SenseNode");
    expect(() => validateClusterOperations([{
      kind: "REPARENT", clusterId: "not-owned", parentClusterId: null, rationale: "Bad cluster.",
    }], input)).toThrow("outside the current user graph");
  });

  it("rejects hierarchy cycles and cross-context parent references", () => {
    expect(() => validateClusterOperations([{
      kind: "REPARENT", clusterId: "root", parentClusterId: "child", rationale: "Would create a cycle.",
    }], input)).toThrow("cycle");
    expect(() => validateClusterOperations([{
      kind: "REPARENT", clusterId: "root", parentClusterId: "missing", rationale: "Unknown parent.",
    }], input)).toThrow("outside the current user graph");
  });

  it("validates MOVE membership source and destination", () => {
    expect(validateClusterOperations([{
      kind: "MOVE", sourceClusterId: "root", targetClusterId: "target", senseRefs: [existing("s1"), existing("s2")], rationale: "Move these members.",
    }], input)).toHaveLength(1);
    expect(() => validateClusterOperations([{
      kind: "MOVE", sourceClusterId: "root", targetClusterId: "target", senseRefs: [existing("s5")], rationale: "Not a source member.",
    }], input)).toThrow("currently belong to its source");
  });

  it("validates MERGE target/source identity and reparents source children", () => {
    expect(validateClusterOperations([{
      kind: "MERGE", targetClusterId: "target", sourceClusterIds: ["root", "child"], rationale: "Consolidate overlapping groups.",
    }], input)).toHaveLength(1);
    expect(() => validateClusterOperations([{
      kind: "MERGE", targetClusterId: "root", sourceClusterIds: ["root"], rationale: "Self merge.",
    }], input)).toThrow("must not include the target");
  });

  it("requires four source members and an explicit parent for SPLIT", () => {
    expect(() => validateClusterOperations([{
      kind: "SPLIT", sourceClusterId: "root", newName: "Small split", newParentClusterId: null,
      senseRefs: [existing("s1"), existing("s2"), existing("s3")], rationale: "Too few.",
    }], input)).toThrow("at least four");
    expect(validateClusterOperations([{
      kind: "SPLIT", sourceClusterId: "root", newName: "New subgroup", newParentClusterId: "root",
      senseRefs: [existing("s1"), existing("s2"), existing("s3"), existing("s4")], rationale: "A distinct subgroup.",
    }], input)).toHaveLength(1);
  });

  it("accepts incoming Sense references for a new Cluster", () => {
    const refs = [existing("s1"), existing("s2"), existing("s3"), { kind: "INCOMING_SENSE", itemKey: "new", senseIndex: 0 }];
    expect(validateClusterOperations([{
      kind: "CREATE", name: "Mixed group", parentClusterId: null, senseRefs: refs, rationale: "Four exact senses.",
    }], input)).toHaveLength(1);
  });

  it("treats an absent operations array as backward-compatible empty work", () => {
    expect(validateClusterOperations(undefined, input)).toEqual([]);
  });
});
