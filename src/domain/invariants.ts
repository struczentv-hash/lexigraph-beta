import type { MeaningBond, WordformBond } from "./types";

export type ValidationResult =
  | { valid: true }
  | { valid: false; reason: string };

export function validateMeaningBond(
  bond: MeaningBond,
  existing: MeaningBond[],
): ValidationResult {
  if (bond.sourceSenseId === bond.targetSenseId) {
    return { valid: false, reason: "A Sense Node cannot be bonded to itself." };
  }

  if (!Number.isInteger(bond.strength) || bond.strength < 0 || bond.strength > 100) {
    return { valid: false, reason: "Meaning Bond strength must be an integer from 0 to 100." };
  }

  if (bond.type === "antonym" && bond.strength !== 0) {
    return { valid: false, reason: "Antonym Strength is fixed at 0." };
  }

  const samePairExists = existing.some(
    (item) =>
      unorderedPairKey(item.sourceSenseId, item.targetSenseId) ===
      unorderedPairKey(bond.sourceSenseId, bond.targetSenseId),
  );

  if (samePairExists) {
    return {
      valid: false,
      reason: "Only one active Meaning Bond may exist for an unordered Sense Node pair.",
    };
  }

  return { valid: true };
}

export function validateWordformBond(
  bond: WordformBond,
): ValidationResult {
  if (bond.sourceWordProfileId === bond.targetWordProfileId) {
    return { valid: false, reason: "A Word Profile cannot be bonded to itself." };
  }

  if (![1, 2, 3, 4].includes(bond.level)) {
    return { valid: false, reason: "Wordform Bond level must be between 1 and 4." };
  }

  return { valid: true };
}

export function unorderedPairKey(leftId: string, rightId: string): string {
  return [leftId, rightId].sort().join("::");
}
