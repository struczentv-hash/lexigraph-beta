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
    for (const dimension of ["INTENSITY", "FORMALITY"]) {
      expect(validateMeaningBond({ ...valid, directionalAttributes: [
        { dimension, relation: "B_GREATER_THAN_A" },
      ] as unknown as MeaningBond["directionalAttributes"] }, [])).toMatchObject({ valid: true });
