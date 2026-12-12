export type AntonymSubtype = "GRADABLE" | "COMPLEMENTARY" | "CONVERSE";
export type MeaningRelationshipType = "SIMILARITY" | "ANTONYM";

export interface MeaningRelationshipReview {
  index: number;
  relationship: MeaningRelationshipType;
  left: string;
  right: string;
  confidence: number | null;
  rationale: string;
  strength: number | null;
  antonymMode: AntonymSubtype | null;
  validationIssue: string | null;
}

const antonymSubtypes = new Set<AntonymSubtype>(["GRADABLE", "COMPLEMENTARY", "CONVERSE"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function referenceLabel(value: unknown): string {
  if (!isRecord(value)) return "Unresolved sense";
  if (value.kind === "INCOMING_SENSE" && typeof value.itemKey === "string" && Number.isInteger(value.senseIndex)) {
    return `${value.itemKey} · sense ${Number(value.senseIndex) + 1}`;
  }
  if (value.kind === "EXISTING_SENSE" && typeof value.senseNodeId === "string") {
    return `Existing sense ${value.senseNodeId.slice(0, 8)}`;
  }
  return "Unresolved sense";
}

/** Safely extracts the meaning-relationship review data stored in an AIProposal payload. */
export function extractMeaningRelationshipReviews(payload: unknown): MeaningRelationshipReview[] {
  if (!isRecord(payload) || !isRecord(payload.result) || !Array.isArray(payload.result.meaningRelationships)) return [];

  return payload.result.meaningRelationships.flatMap((candidate, index) => {
    if (!isRecord(candidate) || (candidate.relationship !== "SIMILARITY" && candidate.relationship !== "ANTONYM")) return [];
    const relationship = candidate.relationship;
    const confidence = typeof candidate.confidence === "number" && Number.isFinite(candidate.confidence)
      && candidate.confidence >= 0 && candidate.confidence <= 1 ? candidate.confidence : null;
    const strength = relationship === "SIMILARITY" && Number.isInteger(candidate.strength)
      && Number(candidate.strength) >= 0 && Number(candidate.strength) <= 100 ? Number(candidate.strength) : null;
    const antonymMode = relationship === "ANTONYM" && typeof candidate.antonymMode === "string"
      && antonymSubtypes.has(candidate.antonymMode as AntonymSubtype)
      ? candidate.antonymMode as AntonymSubtype : null;
    const validationIssue = relationship === "ANTONYM" && antonymMode === null
      ? "The Antonym classification is missing or invalid."
      : relationship === "SIMILARITY" && strength === null
        ? "The Similarity Strength is missing or invalid."
        : confidence === null
          ? "The confidence value is missing or invalid."
          : null;

    return [{
      index,
      relationship,
      left: referenceLabel(candidate.left),
      right: referenceLabel(candidate.right),
      confidence,
      rationale: typeof candidate.rationale === "string" ? candidate.rationale : "",
      strength,
      antonymMode,
      validationIssue,
    }];
  });
}
