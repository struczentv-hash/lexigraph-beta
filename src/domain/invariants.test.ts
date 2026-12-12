import { describe, expect, it } from "vitest";
import {
  validateClusterCreation, validateClusterHierarchy, validateClusterMembership,
  validateMeaningBond, validateProposalForActivation, validateSameWordConnection,
  validateWordformBond,
} from "./invariants";
import type { AIProposal, Cluster, MeaningBond, SenseNode, WordProfile } from "./types";

const sense = (id: string, wordProfileId = "word-1", userId = "user-1"): SenseNode => ({
  id, wordProfileId, userId, partOfSpeech: "NOUN", definition: "definition",
  vietnameseMeaning: "nghĩa", createdAt: "", updatedAt: "",
});
const cluster = (id: string, parentClusterId: string | null = null, userId = "user-1"): Cluster => ({
  id, name: id, userId, parentClusterId, createdAt: "", updatedAt: "",
});
const bond = (senseNodeAId: string, senseNodeBId: string, type: "SIMILARITY" | "ANTONYM" = "SIMILARITY", strength = 60): MeaningBond => ({
  id: "bond", senseNodeAId, senseNodeBId, type, strength,
  antonymMode: type === "ANTONYM" ? "GRADABLE" : null,
  createdAt: "", updatedAt: "",
});

describe("Meaning Bond invariants", () => {
  it("rejects self-bonds and duplicate unordered pairs", () => {
    expect(validateMeaningBond(bond("a", "a"), [])).toMatchObject({ valid: false });
    expect(validateMeaningBond(bond("b", "a"), [bond("a", "b")])).toMatchObject({ valid: false });
  });
  it("fixes Antonym Strength at zero and requires an internal type", () => {
    expect(validateMeaningBond(bond("a", "b", "ANTONYM", 1), [])).toMatchObject({ valid: false });
    expect(validateMeaningBond(bond("a", "b", "ANTONYM", 0), [])).toEqual({ valid: true });
    expect(validateMeaningBond({ ...bond("a", "b", "ANTONYM", 0), antonymMode: null }, [])).toMatchObject({ valid: false });
  });
  it("checks endpoints, ownership and numeric ranges", () => {
    expect(validateMeaningBond(bond("a", "b"), [], [sense("a")])).toMatchObject({ valid: false });
    expect(validateMeaningBond(bond("a", "b"), [], [sense("a"), sense("b", "w2", "user-2")])).toMatchObject({ valid: false });
    expect(validateMeaningBond(bond("a", "b", "SIMILARITY", 101), [])).toMatchObject({ valid: false });
  });
  it("validates directional attribute dimensions, relations and uniqueness", () => {
    const valid = {
      ...bond("a", "b"),
      directionalAttributes: [
        { dimension: "SPECIFICITY" as const, relation: "A_LESS_THAN_B" as const },
      ],
    };
    expect(validateMeaningBond(valid, [])).toEqual({ valid: true });
    expect(validateMeaningBond({ ...valid, directionalAttributes: [
      ...valid.directionalAttributes,
      { dimension: "SPECIFICITY", relation: "A_EQUAL_TO_B" },
    ] }, [])).toMatchObject({ valid: false });
    for (const dimension of ["CONNOTATION", "CONTEXTUAL_SCOPE", "GENERALITY"]) {
      expect(validateMeaningBond({ ...valid, directionalAttributes: [
        { dimension, relation: "A_EQUAL_TO_B" },
      ] as unknown as MeaningBond["directionalAttributes"] }, [])).toMatchObject({ valid: false });
    }
    for (const dimension of ["INTENSITY", "FORMALITY"]) {\n      expect(validateMeaningBond({ ...valid, directionalAttributes: [\n        { dimension, relation: "B_GREATER_THAN_A" },\n      ] as unknown as MeaningBond["directionalAttributes"] }, [])).toMatchObject({ valid: true });\n    }
  });
});

describe("Wordform and Same Word invariants", () => {
  const profiles: WordProfile[] = [
    { id: "w1", userId: "user-1", headword: "act", lexicalType: "WORD", pronunciation: "/ækt/", createdAt: "", updatedAt: "" },
    { id: "w2", userId: "user-1", headword: "action", lexicalType: "WORD", createdAt: "", updatedAt: "" },
    { id: "w3", userId: "user-1", headword: "take off", lexicalType: "PHRASE", createdAt: "", updatedAt: "" },
    { id: "w4", userId: "user-2", headword: "actor", lexicalType: "WORD", createdAt: "", updatedAt: "" },
  ];
  const wordform = (wordProfileAId: string, wordProfileBId: string) => ({
    id: "wf", wordProfileAId, wordProfileBId, level: 3 as const,
    evidence: "verified derivation", createdAt: "", updatedAt: "",
  });
  it("requires evidence and only allows same-user single-word profiles", () => {
    expect(validateWordformBond(wordform("w1", "w2"), profiles)).toEqual({ valid: true });
    expect(validateWordformBond({ ...wordform("w1", "w2"), evidence: "" }, profiles)).toMatchObject({ valid: false });
    expect(validateWordformBond(wordform("w1", "w3"), profiles)).toMatchObject({ valid: false });
    expect(validateWordformBond(wordform("w1", "w4"), profiles)).toMatchObject({ valid: false });
  });
  it("prevents reversed duplicate Wordform Bonds", () => {
    expect(validateWordformBond(wordform("w2", "w1"), profiles, [wordform("w1", "w2")])).toMatchObject({ valid: false });
  });
  it("allows Same Word Connection only within one shared Word Profile", () => {
    expect(validateSameWordConnection({ sourceSenseId: "s1", targetSenseId: "s2", wordProfileId: "word-1" }, [sense("s1"), sense("s2")])).toEqual({ valid: true });
    expect(validateSameWordConnection({ sourceSenseId: "s1", targetSenseId: "s3", wordProfileId: "word-1" }, [sense("s1"), sense("s3", "word-2")])).toMatchObject({ valid: false });
  });
});

describe("Cluster invariants", () => {
  const fourSenses = ["1", "2", "3", "4"].map(id => sense(id));
  it("requires four unique same-user senses only when creating a Cluster", () => {
    expect(validateClusterCreation(cluster("c1"), ["1", "2", "3"], [], fourSenses)).toMatchObject({ valid: false });
    expect(validateClusterCreation(cluster("c1"), ["1", "2", "3", "4"], [], fourSenses)).toEqual({ valid: true });
    expect(validateClusterCreation(cluster("c1"), ["1", "2", "3", "3"], [], fourSenses)).toMatchObject({ valid: false });
    expect(validateClusterCreation(cluster("c1"), ["1", "2", "3", "missing"], [], fourSenses)).toMatchObject({ valid: false });
    expect(validateClusterCreation(cluster("c1", null, "user-2"), ["1", "2", "3", "4"], [], fourSenses)).toMatchObject({ valid: false });
  });
  it("rejects missing, cross-user parents and hierarchy cycles", () => {
    expect(validateClusterCreation(cluster("c1", "missing"), ["1", "2", "3", "4"], [], fourSenses)).toMatchObject({ valid: false });
    expect(validateClusterHierarchy(cluster("child", "parent"), [cluster("parent", null, "user-2")])).toMatchObject({ valid: false });
    const existing = [cluster("a", "b"), cluster("b")];
    expect(validateClusterHierarchy(cluster("b", "a"), existing)).toMatchObject({ valid: false });
  });
  it("validates membership ownership and duplicates without a four-member threshold", () => {
    const membership = { id: "m1", clusterId: "c1", senseNodeId: "s1", createdAt: "", updatedAt: "" };
    expect(validateClusterMembership(membership, [cluster("c1")], [sense("s1")], [])).toEqual({ valid: true });
    const apiSense = { ...sense("api-sense"), userId: undefined };
    expect(validateClusterMembership({ ...membership, senseNodeId: "api-sense" }, [cluster("c1")], [apiSense], [])).toEqual({ valid: true });
    expect(validateClusterMembership(membership, [cluster("c1")], [sense("s1", "w", "user-2")], [])).toMatchObject({ valid: false });
    expect(validateClusterMembership(membership, [cluster("c1")], [sense("s1")], [membership])).toMatchObject({ valid: false });
  });
});

describe("AI Proposal activation", () => {
  const proposal: AIProposal = {
    id: "p1", userId: "user-1", type: "create_bond", payload: {},
    status: "VALIDATED", validationErrors: null, createdAt: "", updatedAt: "",
  };
  it("activates only backend-validated proposals with no errors, without manual approval", () => {
    expect(validateProposalForActivation(proposal)).toEqual({ valid: true });
    expect(validateProposalForActivation({ ...proposal, status: "PENDING" })).toMatchObject({ valid: false });
    expect(validateProposalForActivation({ ...proposal, status: "REJECTED" })).toMatchObject({ valid: false });
    expect(validateProposalForActivation({ ...proposal, validationErrors: ["invalid"] })).toMatchObject({ valid: false });
  });
});
