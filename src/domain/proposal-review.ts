export type ProposalResolution = "CREATE" | "DUPLICATE_EXISTING" | "UNKNOWN";

export interface ProposalInputItemReview {
  itemKey: string;
  headword: string;
  lexicalType: string;
  senses: Array<{ index: number; partOfSpeech: string; vietnameseMeaning: string }>;
}

export interface ProposalSenseReview {
  index: number;
  sourceLabel: string;
  resolution: ProposalResolution;
  canonicalSenseId: string | null;
  partOfSpeech: string;
  vietnameseMeaning: string;
  confidence: number | null;
  rationale: string;
}

export interface ProposalMeaningReview {
  index: number;
  relationship: "SIMILARITY" | "ANTONYM";
  left: string;
  right: string;
  strength: number | null;
  antonymMode: string | null;
  confidence: number | null;
  rationale: string;
  /** Activation outcome; absent for proposals activated before it was recorded. */
  status?: string;
}

export interface ProposalWordformReview {
  index: number;
  left: string;
  right: string;
  confidence: number | null;
  decision: string | null;
  level: number | null;
  evidence: string | null;
  reason: string | null;
}

export interface ProposalClusterReview {
  index: number;
  kind: "CREATE" | "REPARENT" | "MOVE" | "MERGE" | "SPLIT";
  title: string;
  detail: string;
  rationale: string;
}

export interface ProposalReview {
  summary: string;
  inputItems: ProposalInputItemReview[];
  existingProfileCount: number;
  existingSenseCount: number;
  existingMeaningBondCount: number;
  existingWordformBondCount: number;
  existingClusterCount: number;
  senseCandidates: ProposalSenseReview[];
  meaningRelationships: ProposalMeaningReview[];
  wordformRelationships: ProposalWordformReview[];
  clusterOperations: ProposalClusterReview[];
  hasStructuredResult: boolean;
}

type RecordValue = Record<string, unknown>;

function isRecord(value: unknown): value is RecordValue {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function records(value: unknown): RecordValue[] {
  return Array.isArray(value) ? value.filter(isRecord) : [];
}

function stringValue(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function finiteNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function labelIncomingSense(itemKey: string, senseIndex: unknown, inputItems: RecordValue[]): string {
  if (!Number.isInteger(senseIndex) || Number(senseIndex) < 0) return `${itemKey} · unresolved sense`;
  const item = inputItems.find((candidate) => candidate.itemKey === itemKey);
  const sense = item ? records(item.senses)[Number(senseIndex)] : undefined;
  if (!item || !sense) return `${itemKey} · sense ${Number(senseIndex) + 1}`;
  const headword = stringValue(item.headword) || itemKey;
  const pos = stringValue(sense.partOfSpeech);
  const meaning = stringValue(sense.vietnameseMeaning);
  return [headword, pos, meaning].filter(Boolean).join(" · ");
}

function labelSenseReference(value: unknown, input: RecordValue, inputItems: RecordValue[]): string {
  if (!isRecord(value)) return "Unresolved sense";
  if (value.kind === "INCOMING_SENSE") {
    return labelIncomingSense(stringValue(value.itemKey), value.senseIndex, inputItems);
  }
  if (value.kind === "EXISTING_SENSE") {
    const id = stringValue(value.senseNodeId);
    const graph = isRecord(input.existingGraph) ? input.existingGraph : {};
    for (const profile of records(graph.profiles)) {
      const sense = records(profile.senses).find((candidate) => candidate.id === id);
      if (sense) {
        return [stringValue(profile.headword), stringValue(sense.partOfSpeech), stringValue(sense.vietnameseMeaning)]
          .filter(Boolean).join(" · ");
      }
    }
    return id ? `Existing sense ${id.slice(0, 8)}` : "Unresolved existing sense";
  }
  return "Unresolved sense";
}

function labelCluster(id: string, graph: RecordValue): string {
  const cluster = records(graph.clusters).find((candidate) => candidate.id === id);
  return cluster ? stringValue(cluster.name) || `Cluster ${id.slice(0, 8)}`
    : id ? `Cluster ${id.slice(0, 8)}` : "root";
}

function summarizeSenseRefs(value: unknown, input: RecordValue, inputItems: RecordValue[]): string {
  if (!Array.isArray(value)) return "No SenseNode references";
  const labels = value.map((reference) => labelSenseReference(reference, input, inputItems));
  const shown = labels.slice(0, 4).join("; ");
  const remaining = labels.length > 4 ? `; +${labels.length - 4} more` : "";
  return `${labels.length} sense(s): ${shown}${remaining}`;
}

function labelProfileReference(value: unknown, input: RecordValue, inputItems: RecordValue[]): string {
  if (!isRecord(value)) return "Unresolved profile";
  if (value.kind === "INCOMING_PROFILE") {
    const item = inputItems.find((candidate) => candidate.itemKey === value.itemKey);
    return item ? stringValue(item.headword) || stringValue(value.itemKey) : stringValue(value.itemKey) || "Unresolved incoming profile";
  }
  if (value.kind === "EXISTING_PROFILE") {
    const id = stringValue(value.wordProfileId);
    const graph = isRecord(input.existingGraph) ? input.existingGraph : {};
    const profile = records(graph.profiles).find((candidate) => candidate.id === id);
    return profile ? stringValue(profile.headword) || `Existing profile ${id.slice(0, 8)}`
      : id ? `Existing profile ${id.slice(0, 8)}` : "Unresolved existing profile";
  }
  return "Unresolved profile";
}

/** Safely extracts the input, analysis outcome, and operations stored with an AIProposal. */
export function extractProposalReview(payload: unknown): ProposalReview | null {
  if (!isRecord(payload)) return null;
  const input = isRecord(payload.input) ? payload.input : {};
  const result = isRecord(payload.result) ? payload.result : {};
  const rawItems = records(input.incomingItems);
  const inputItems: ProposalInputItemReview[] = rawItems.map((item) => ({
    itemKey: stringValue(item.itemKey),
    headword: stringValue(item.headword),
    lexicalType: stringValue(item.lexicalType),
    senses: records(item.senses).map((sense, index) => ({
      index,
      partOfSpeech: stringValue(sense.partOfSpeech),
      vietnameseMeaning: stringValue(sense.vietnameseMeaning),
    })),
  }));
  const graph = isRecord(input.existingGraph) ? input.existingGraph : {};
  const existingProfiles = records(graph.profiles);
  const existingSenses = existingProfiles.reduce((count, profile) => count + records(profile.senses).length, 0);

  const senseCandidates: ProposalSenseReview[] = records(result.senseCandidates).map((candidate, index) => {
    const sense = isRecord(candidate.sense) ? candidate.sense : {};
    const itemKey = stringValue(candidate.sourceItemKey);
    const senseIndex = candidate.sourceSenseIndex;
    return {
      index,
      sourceLabel: labelIncomingSense(itemKey, senseIndex, rawItems),
      resolution: candidate.resolution === "CREATE" || candidate.resolution === "DUPLICATE_EXISTING"
        ? candidate.resolution : "UNKNOWN",
      canonicalSenseId: typeof candidate.canonicalSenseId === "string" ? candidate.canonicalSenseId : null,
      partOfSpeech: stringValue(sense.partOfSpeech),
      vietnameseMeaning: stringValue(sense.vietnameseMeaning),
      confidence: finiteNumber(candidate.confidence),
      rationale: stringValue(candidate.rationale),
    };
  });

  const meaningRelationships: ProposalMeaningReview[] = records(result.meaningRelationships).flatMap((candidate, index) => {
    const activation = isRecord(payload.activation) ? payload.activation : {};
    const outcome = records(activation.meaningBonds).find((entry) => entry.index === index);
    if (candidate.relationship !== "SIMILARITY" && candidate.relationship !== "ANTONYM") return [];
    return [{
      index,
      relationship: candidate.relationship,
      left: labelSenseReference(candidate.left, input, rawItems),
      right: labelSenseReference(candidate.right, input, rawItems),
      strength: candidate.relationship === "SIMILARITY" ? finiteNumber(candidate.strength) : null,
      antonymMode: typeof candidate.antonymMode === "string" ? candidate.antonymMode : null,
      confidence: finiteNumber(candidate.confidence),
      rationale: stringValue(candidate.rationale),
      status: typeof outcome?.status === "string" ? outcome.status : undefined,
    }];
  });

  const wordformRelationships: ProposalWordformReview[] = records(result.wordformRelationships).map((candidate, index) => {
    const verification = isRecord(candidate.verification) ? candidate.verification : {};
    return {
      index,
      left: labelProfileReference(candidate.left, input, rawItems),
      right: labelProfileReference(candidate.right, input, rawItems),
      confidence: finiteNumber(candidate.confidence),
      decision: typeof verification.decision === "string" ? verification.decision : null,
      level: finiteNumber(verification.level),
      evidence: typeof verification.evidence === "string" ? verification.evidence : null,
      reason: typeof verification.reason === "string" ? verification.reason : null,
    };
  });

  const clusterOperations: ProposalClusterReview[] = records(result.clusterOperations).flatMap((operation, index) => {
    const kind = operation.kind;
    if (kind !== "CREATE" && kind !== "REPARENT" && kind !== "MOVE" && kind !== "MERGE" && kind !== "SPLIT") return [];
    let title = kind;
    let detail = "";
    if (kind === "CREATE") {
      title = `Create Cluster: ${stringValue(operation.name) || "Unnamed"}`;
      detail = `Parent: ${operation.parentClusterId ? labelCluster(stringValue(operation.parentClusterId), graph) : "root"} · ${summarizeSenseRefs(operation.senseRefs, input, rawItems)}`;
    } else if (kind === "REPARENT") {
      detail = `${labelCluster(stringValue(operation.clusterId), graph)} → parent ${operation.parentClusterId ? labelCluster(stringValue(operation.parentClusterId), graph) : "root"}`;
    } else if (kind === "MOVE") {
      detail = `${labelCluster(stringValue(operation.sourceClusterId), graph)} → ${labelCluster(stringValue(operation.targetClusterId), graph)} · ${summarizeSenseRefs(operation.senseRefs, input, rawItems)}`;
    } else if (kind === "MERGE") {
      const sources = Array.isArray(operation.sourceClusterIds) ? operation.sourceClusterIds.map((id) => labelCluster(stringValue(id), graph)) : [];
      detail = `Merge ${sources.join(", ")} into ${labelCluster(stringValue(operation.targetClusterId), graph)}`;
    } else {
      title = `Split Cluster: ${stringValue(operation.newName) || "Unnamed"}`;
      detail = `${labelCluster(stringValue(operation.sourceClusterId), graph)} · ${summarizeSenseRefs(operation.senseRefs, input, rawItems)}`;
    }
    return [{ index, kind, title, detail, rationale: stringValue(operation.rationale) }];
  });

  return {
    summary: stringValue(result.summary),
    inputItems,
    existingProfileCount: existingProfiles.length,
    existingSenseCount: existingSenses,
    existingMeaningBondCount: records(graph.meaningBonds).length,
    existingWordformBondCount: records(graph.wordformBonds).length,
    existingClusterCount: records(graph.clusters).length,
    senseCandidates,
    meaningRelationships,
    wordformRelationships,
    clusterOperations,
    hasStructuredResult: isRecord(payload.result),
  };
}
