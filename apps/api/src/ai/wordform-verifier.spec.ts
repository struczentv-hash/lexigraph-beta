import { describe, expect, it } from "vitest";
import { verifyWordformCandidate, type WordformLevelAssessment } from "./wordform-verifier.js";

const assessment = (
  level: 0 | 1 | 2 | 3 | 4,
  status: WordformLevelAssessment["status"] = "SUPPORTED",
  evidence = "Specific supporting linguistic evidence.",
): WordformLevelAssessment => ({
  level,
  basis: level === 4 ? "INFLECTIONAL_FORM"
    : level === 3 ? "ONE_DERIVATIONAL_AFFIX"
    : level === 2 ? "MULTIPLE_AFFIXES_SAME_ROOT"
    : level === 1 ? "SHARED_ROOT" : "UNRELATED",
  status,
  evidence,
  ...(level === 2 ? { differingAffixCount: 2 } : level === 3 ? { differingAffixCount: 1 } : {}),
});

const base = {
  leftLexicalType: "WORD",
  rightLexicalType: "WORD",
  leftHeadword: "create",
  rightHeadword: "creation",
};

describe("Wordform verifier", () => {
  it.each([
    [4, "inflectional form", "INFLECTIONAL_FORM"],
    [3, "one derivational affix", "ONE_DERIVATIONAL_AFFIX"],
    [2, "multiple differing affixes", "MULTIPLE_AFFIXES_SAME_ROOT"],
    [1, "shared root", "SHARED_ROOT"],
  ] as const)("persists Level %s when its matching evidence assessment is supported", (level) => {
    const result = verifyWordformCandidate({ ...base, assessments: [assessment(level)] });
    expect(result).toMatchObject({ decision: "PERSIST", level });
  });

  it("uses the highest supported level according to 4→3→2→1→0 precedence", () => {
    const result = verifyWordformCandidate({
      ...base,
      assessments: [assessment(1), assessment(3), assessment(4)],
    });
    expect(result).toMatchObject({ decision: "PERSIST", level: 4 });
  });

  it("does not let a lower supported level override uncertain higher-precedence evidence", () => {
    const result = verifyWordformCandidate({
      ...base,
      assessments: [assessment(4, "UNCERTAIN", ""), assessment(3)],
    });
    expect(result).toMatchObject({ decision: "UNCERTAIN" });
  });

  it("returns no Bond for a supported Level 0 result", () => {
    expect(verifyWordformCandidate({ ...base, assessments: [assessment(0)] }))
      .toMatchObject({ decision: "NO_BOND" });
  });

  it("rejects substring resemblance as support", () => {
    const result = verifyWordformCandidate({
      ...base,
      assessments: [{
        level: 1, basis: "SUBSTRING_RESEMBLANCE", status: "UNSUPPORTED",
        evidence: "The words contain the same letters.",
      }],
    });
    expect(result).toMatchObject({ decision: "NO_BOND" });
  });

  it("keeps missing evidence uncertain", () => {
    expect(verifyWordformCandidate({ ...base, assessments: [assessment(1, "SUPPORTED", " ")] }))
      .toMatchObject({ decision: "UNCERTAIN" });
  });

  it("keeps conflicting evidence uncertain", () => {
    expect(verifyWordformCandidate({ ...base, assessments: [assessment(4, "CONFLICTING")] }))
      .toMatchObject({ decision: "UNCERTAIN" });
  });

  it("does not persist for phrases, idioms, or multiword profiles", () => {
    expect(verifyWordformCandidate({ ...base, leftLexicalType: "PHRASE", assessments: [assessment(1)] }))
      .toMatchObject({ decision: "NO_BOND" });
    expect(verifyWordformCandidate({ ...base, rightLexicalType: "IDIOM", assessments: [assessment(1)] }))
      .toMatchObject({ decision: "NO_BOND" });
    expect(verifyWordformCandidate({ ...base, leftHeadword: "take off", assessments: [assessment(1)] }))
      .toMatchObject({ decision: "NO_BOND" });
  });

  it("keeps unresolved or malformed level assessments uncertain", () => {
    expect(verifyWordformCandidate({ ...base, assessments: [] })).toMatchObject({ decision: "UNCERTAIN" });
    expect(verifyWordformCandidate({ ...base, assessments: [assessment(3)] }))
      .toMatchObject({ decision: "PERSIST", level: 3 });
    expect(verifyWordformCandidate({
      ...base,
      assessments: [{ ...assessment(2), differingAffixCount: 1 }],
    })).toMatchObject({ decision: "UNCERTAIN" });
    expect(verifyWordformCandidate({
      ...base,
      assessments: [assessment(1), assessment(1)],
    })).toMatchObject({ decision: "UNCERTAIN" });
  });
});
