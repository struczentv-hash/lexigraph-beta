export type EntityId = string;

export type PartOfSpeech =
  | "noun"
  | "verb"
  | "adjective"
  | "adverb"
  | "pronoun"
  | "preposition"
  | "conjunction"
  | "interjection"
  | "other";

export interface WordProfile {
  id: EntityId;
  headword: string;
  pronunciations: { accent: "UK" | "US" | "other"; ipa: string }[];
  partsOfSpeech: PartOfSpeech[];
  createdAt: string;
  updatedAt: string;
}

export interface SenseNode {
  id: EntityId;
  wordProfileId: EntityId;
  definition: string;
  vietnameseMeaning: string;
  context?: string;
  register?: string;
  connotation?: string;
  intensity?: string;
  examples: string[];
  createdAt: string;
  updatedAt: string;
}

/** Structural connection derived from two senses sharing one Word Profile. */
export interface SameWordConnection {
  sourceSenseId: EntityId;
  targetSenseId: EntityId;
  wordProfileId: EntityId;
}

export type MeaningBondType = "similarity" | "antonym";
export type AntonymMode = "gradable" | "complementary" | "converse";

/** Directional labels are stored from source to target; inverseLabel describes the reverse direction. */
export interface DirectionalAttribute {
  label: string;
  inverseLabel: string;
}

export interface MeaningBond {
  id: EntityId;
  sourceSenseId: EntityId;
  targetSenseId: EntityId;
  type: MeaningBondType;
  strength: number;
  confidence?: number;
  /** Internal AI metadata. Do not expose as a UI subtype. */
  antonymMode?: AntonymMode;
  directionalAttributes?: DirectionalAttribute[];
  createdAt: string;
  updatedAt: string;
}

export interface WordformBond {
  id: EntityId;
  sourceWordProfileId: EntityId;
  targetWordProfileId: EntityId;
  level: 1 | 2 | 3 | 4;
  evidence: string;
  createdAt: string;
  updatedAt: string;
}

export interface Cluster {
  id: EntityId;
  name: string;
  description?: string;
  parentClusterId?: EntityId;
  createdAt: string;
  updatedAt: string;
}

export interface ClusterMembership {
  senseNodeId: EntityId;
  clusterId: EntityId;
}

export type ProposalStatus = "pending" | "approved" | "rejected" | "superseded";
export type ProposalValidationStatus = "not_validated" | "valid" | "invalid";

export interface AIProposal {
  id: EntityId;
  operation: string;
  payload: unknown;
  status: ProposalStatus;
  validationStatus: ProposalValidationStatus;
  validationErrors: string[];
  createdAt: string;
  validatedAt?: string;
  resolvedAt?: string;
  activatedAt?: string;
}

export interface ChangeHistory {
  id: EntityId;
  entityType: "word_profile" | "sense_node" | "meaning_bond" | "wordform_bond" | "cluster" | "cluster_membership";
  entityId: EntityId;
  action: "created" | "updated" | "deleted" | "merged" | "split" | "moved" | "activated";
  changedAt: string;
  /** Snapshot/diff payload is retained as opaque historical evidence. */
  change: unknown;
  actor: "user" | "ai" | "system";
  proposalId?: EntityId;
}
