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
  pronunciations: {
    accent: "UK" | "US" | "other";
    ipa: string;
  }[];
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

export type MeaningBondType = "similarity" | "antonym";

export interface MeaningBond {
  id: EntityId;
  sourceSenseId: EntityId;
  targetSenseId: EntityId;
  type: MeaningBondType;
  strength: number;
  confidence?: number;
  antonymMode?: "gradable" | "complementary" | "converse";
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

export type ProposalStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "superseded";

export interface AIProposal {
  id: EntityId;
  operation: string;
  payload: unknown;
  status: ProposalStatus;
  createdAt: string;
  resolvedAt?: string;
}
