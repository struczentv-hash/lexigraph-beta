import { describe, expect, it } from "vitest";
import { validateClusterCreation, validateClusterHierarchy, validateClusterMembership, validateMeaningBond, validateProposalForActivation, validateSameWordConnection, validateWordformBond } from "./invariants";
import type { AIProposal, Cluster, MeaningBond, SenseNode, WordProfile } from "./types";

const sense = (id: string, wordProfileId = "word-1"): SenseNode => ({ id, wordProfileId, definition: "definition", vietnameseMeaning: "nghĩa", examples: [], createdAt: "", updatedAt: "" });
const cluster = (id: string, parentClusterId?: string): Cluster => ({ id, name: id, parentClusterId, createdAt: "", updatedAt: "" });
const bond = (sourceSenseId: string, targetSenseId: string, type: "similarity" | "antonym" = "similarity", strength = 60): MeaningBond => ({ id: "bond", sourceSenseId, targetSenseId, type, strength, createdAt: "", updatedAt: "" });

describe("Meaning Bond invariants", () => {
  it("rejects self-bonds and duplicate unordered pairs", () => {
    expect(validateMeaningBond(bond("a", "a"), [])).toMatchObject({ valid: false });
    expect(validateMeaningBond(bond("b", "a"), [bond("a", "b")])).toMatchObject({ valid: false });
  });
  it("fixes Antonym Strength at zero", () => {
    expect(validateMeaningBond(bond("a", "b", "antonym", 1), [])).toMatchObject({ valid: false });
    expect(validateMeaningBond(bond("a", "b", "antonym", 0), [])).toEqual({ valid: true });
  });
  it("checks endpoints and numeric ranges when the domain collection is supplied", () => {
    expect(validateMeaningBond(bond("a", "missing"), [], [sense("a")])).toMatchObject({ valid: false });
    expect(validateMeaningBond(bond("a", "b", "similarity", 101), [])).toMatchObject({ valid: false });
  });
});

describe("Wordform and Same Word invariants", () => {
  const profiles: WordProfile[] = [
    { id: "w1", headword: "act", pronunciations: [], partsOfSpeech: [], createdAt: "", updatedAt: "" },
    { id: "w2", headword: "action", pronunciations: [], partsOfSpeech: [], createdAt: "", updatedAt: "" },
    { id: "w3", headword: "take off", pronunciations: [], partsOfSpeech: [], createdAt: "", updatedAt: "" },
  ];
  const wordform = (sourceWordProfileId: string, targetWordProfileId: string) => ({ id: "wf", sourceWordProfileId, targetWordProfileId, level: 3 as const, evidence: "verified derivation", createdAt: "", updatedAt: "" });
  it("requires evidence and single-word endpoints", () => {
    expect(validateWordformBond(wordform("w1", "w2"), profiles)).toEqual({ valid: true });
    expect(validateWordformBond({ ...wordform("w1", "w2"), evidence: "" }, profiles)).toMatchObject({ valid: false });
    expect(validateWordformBond(wordform("w1", "w3"), profiles)).toMatchObject({ valid: false });
  });
  it("allows Same Word Connection only within one shared Word Profile", () => {
    expect(validateSameWordConnection({ sourceSenseId: "s1", targetSenseId: "s2", wordProfileId: "word-1" }, [sense("s1"), sense("s2")])).toEqual({ valid: true });
    expect(validateSameWordConnection({ sourceSenseId: "s1", targetSenseId: "s3", wordProfileId: "word-1" }, [sense("s1"), sense("s3", "word-2")])).toMatchObject({ valid: false });
  });
});

describe("Cluster invariants", () => {
  const fourSenses = ["1", "2", "3", "4"].map(id => sense(id));
  it("requires four unique existing senses only when creating a Cluster", () => {
    expect(validateClusterCreation(cluster("c1"), ["1", "2", "3"], [], fourSenses)).toMatchObject({ valid: false });
    expect(validateClusterCreation(cluster("c1"), ["1", "2", "3", "4"], [], fourSenses)).toEqual({ valid: true });
    expect(validateClusterCreation(cluster("c1"), ["1", "2", "3", "3"], [], fourSenses)).toMatchObject({ valid: false });
    expect(validateClusterCreation(cluster("c1"), ["1", "2", "3", "missing"], [], fourSenses)).toMatchObject({ valid: false });
  });
  it("rejects missing parents and hierarchy cycles", () => {
    expect(validateClusterCreation(cluster("c1", "missing"), ["1", "2", "3", "4"], [], fourSenses)).toMatchObject({ valid: false });
    const existing = [cluster("a", "b"), cluster("b")];
    expect(validateClusterHierarchy(cluster("b", "a"), existing)).toMatchObject({ valid: false });
  });
  it("validates membership references and duplicates without a four-member threshold", () => {
    const membership = { clusterId: "c1", senseNodeId: "s1" };
    expect(validateClusterMembership(membership, [cluster("c1")], [sense("s1")], [])).toEqual({ valid: true });
    expect(validateClusterMembership(membership, [cluster("c1")], [sense("s1")], [membership])).toMatchObject({ valid: false });
  });
});

describe("AI Proposal activation", () => {
  const proposal: AIProposal = { id: "p1", operation: "create_bond", payload: {}, status: "approved", validationStatus: "valid", validationErrors: [], createdAt: "" };
  it("requires approval, successful validation, and no errors before activation", () => {
    expect(validateProposalForActivation(proposal)).toEqual({ valid: true });
    expect(validateProposalForActivation({ ...proposal, validationStatus: "not_validated" })).toMatchObject({ valid: false });
    expect(validateProposalForActivation({ ...proposal, validationErrors: ["invalid"] })).toMatchObject({ valid: false });
    expect(validateProposalForActivation({ ...proposal, status: "pending" })).toMatchObject({ valid: false });
    expect(validateProposalForActivation({ ...proposal, status: "rejected" })).toMatchObject({ valid: false });
  });
});
