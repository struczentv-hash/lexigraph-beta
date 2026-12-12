export type WordformLevel = 0 | 1 | 2 | 3 | 4;
export type WordformEvidenceBasis =
  | "INFLECTIONAL_FORM"
  | "ONE_DERIVATIONAL_AFFIX"
  | "MULTIPLE_AFFIXES_SAME_ROOT"
  | "SHARED_ROOT"
  | "UNRELATED"
  | "SUBSTRING_RESEMBLANCE";
export type WordformEvidenceStatus = "SUPPORTED" | "UNCERTAIN" | "CONFLICTING" | "UNSUPPORTED";

export interface WordformLevelAssessment {
  level: WordformLevel;
  basis: WordformEvidenceBasis;
  status: WordformEvidenceStatus;
  evidence: string;
  /** Count only the differing affixes used to transform one form into the other. */
  differingAffixCount?: number;
}

export type WordformVerificationResult =
  | { decision: "PERSIST"; level: 1 | 2 | 3 | 4; evidence: string }
  | { decision: "NO_BOND"; reason: string }
  | { decision: "UNCERTAIN"; reason: string };

export interface WordformVerificationInput {
  leftLexicalType: string;
  rightLexicalType: string;
  leftHeadword: string;
  rightHeadword: string;
  assessments: WordformLevelAssessment[];
}

const PRECEDENCE: WordformLevel[] = [4, 3, 2, 1, 0];

function expectedBasis(level: WordformLevel): WordformEvidenceBasis {
  switch (level) {
    case 4: return "INFLECTIONAL_FORM";
    case 3: return "ONE_DERIVATIONAL_AFFIX";
    case 2: return "MULTIPLE_AFFIXES_SAME_ROOT";
    case 1: return "SHARED_ROOT";
    case 0: return "UNRELATED";
  }
}

function validAffixCount(assessment: WordformLevelAssessment): boolean {
  if (assessment.level === 2) return Number.isInteger(assessment.differingAffixCount) && (assessment.differingAffixCount ?? 0) >= 2;
  if (assessment.level === 3) return assessment.differingAffixCount === 1;
  if (assessment.level === 4) return assessment.differingAffixCount === undefined || assessment.differingAffixCount === 0;
  return assessment.differingAffixCount === undefined ||
    (Number.isInteger(assessment.differingAffixCount) && assessment.differingAffixCount >= 0);
}

/**
 * Deterministically checks the structure and consistency of supplied linguistic
 * assessments. It does not independently authenticate external sources or prove
 * that a model-supplied etymological claim is true.
 */
export function verifyWordformCandidate(input: WordformVerificationInput): WordformVerificationResult {
  const left = input.leftHeadword.trim();
  const right = input.rightHeadword.trim();
  if (input.leftLexicalType !== "WORD" || input.rightLexicalType !== "WORD" ||
      !left || !right || /\s/.test(left) || /\s/.test(right)) {
    return { decision: "NO_BOND", reason: "Wordform Bonds apply only to two single-word WORD profiles." };
  }
  if (left.toLocaleLowerCase() === right.toLocaleLowerCase()) {
    return { decision: "NO_BOND", reason: "A Wordform Bond cannot connect a word to itself." };
  }
  if (!Array.isArray(input.assessments) || input.assessments.length === 0) {
    return { decision: "UNCERTAIN", reason: "No level-specific evidence assessment was supplied." };
  }

  const byLevel = new Map<WordformLevel, WordformLevelAssessment>();
  for (const rawAssessment of input.assessments) {
    if (typeof rawAssessment !== "object" || rawAssessment === null || Array.isArray(rawAssessment)) {
      return { decision: "UNCERTAIN", reason: "A level assessment is malformed." };
    }
    const assessment = rawAssessment as WordformLevelAssessment;
    if (!Number.isInteger(assessment.level) || ![0, 1, 2, 3, 4].includes(assessment.level) || byLevel.has(assessment.level)) {
      return { decision: "UNCERTAIN", reason: "The assessment contains an invalid or duplicated level." };
    }
    if (typeof assessment.evidence !== "string" ||
        !["INFLECTIONAL_FORM", "ONE_DERIVATIONAL_AFFIX", "MULTIPLE_AFFIXES_SAME_ROOT", "SHARED_ROOT", "UNRELATED", "SUBSTRING_RESEMBLANCE"].includes(assessment.basis) ||
        !["SUPPORTED", "UNCERTAIN", "CONFLICTING", "UNSUPPORTED"].includes(assessment.status)) {
      return { decision: "UNCERTAIN", reason: "The assessment contains invalid evidence fields." };
    }
    if (assessment.basis === "SUBSTRING_RESEMBLANCE") {
      if (assessment.status === "SUPPORTED") {
        return { decision: "UNCERTAIN", reason: "Substring resemblance cannot support a Wordform Bond." };
      }
    } else if (assessment.basis !== expectedBasis(assessment.level)) {
      return { decision: "UNCERTAIN", reason: "The evidence basis does not match the proposed Wordform level." };
    }
    if (!["SUPPORTED", "UNCERTAIN", "CONFLICTING", "UNSUPPORTED"].includes(assessment.status)) {
      return { decision: "UNCERTAIN", reason: "The evidence status is not recognized." };
    }
    if (!validAffixCount(assessment)) {
      return { decision: "UNCERTAIN", reason: "The differing-affix count does not match the proposed level." };
    }
    byLevel.set(assessment.level, assessment);
  }

  for (const level of PRECEDENCE) {
    const assessment = byLevel.get(level);
    if (!assessment) continue;
    if (assessment.status === "CONFLICTING") {
      return { decision: "UNCERTAIN", reason: `Conflicting evidence exists at Level ${level}; the relationship remains unresolved.` };
    }
    if (assessment.status === "UNCERTAIN") {
      return { decision: "UNCERTAIN", reason: `Evidence at Level ${level} is incomplete; a lower level must not override it.` };
    }
    if (assessment.status === "UNSUPPORTED") continue;
    if (assessment.level === 0) {
      return { decision: "NO_BOND", reason: "The highest supported assessment indicates the words are not related." };
    }
    if (!assessment.evidence.trim()) {
      return { decision: "UNCERTAIN", reason: `Level ${level} has no supporting evidence text.` };
    }
    return { decision: "PERSIST", level: assessment.level, evidence: assessment.evidence.trim() };
  }
  return { decision: "NO_BOND", reason: "No supported etymological or morphological relationship was established." };
}
