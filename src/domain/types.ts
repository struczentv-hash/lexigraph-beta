export type EntityId = string;

export type UserRole = "ADMIN" | "USER";
export interface User {
  id: EntityId;
  username: string;
  passwordHash: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export type LexicalType = "WORD" | "PHRASE" | "IDIOM";
export type PartOfSpeech =
  | "noun" | "verb" | "adjective" | "adverb" | "pronoun"
  | "preposition" | "conjunction" | "interjection" | "other";

export interface WordProfile {
  id: EntityId;
  userId: EntityId;
  headword: string;
  lexicalType: LexicalType;
  /** American English IPA only. */
  pronunciation?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SenseNode {
  id: EntityId;
  wordProfileId: EntityId;
  /** Derived ownership context from the parent WordProfile; not a separate DB column. */
  userId: EntityId;
  partOfSpeech: PartOfSpeech;
  definition: string;
  vietnameseMeaning: string;
  context?: string;
  register?: string;
  connotation?: string;
  intensity?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SenseExample {
  id: EntityId;
  senseNodeId: EntityId;
  sentence: string;
  translation?: string;
  createdAt: string;
}

/** Structural connection derived from two senses sharing one Word Profile. */
export interface SameWordConnection {
  sourceSenseId: EntityId;
  targetSenseId: EntityId;
  wordProfileId: EntityId;
}

export type MeaningBondType = "similarity" | "antonym";
export type AntonymMode = "gradable" | "complementary" | "converse";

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
  /** Internal AI metadata; the UI displays only "Anto". */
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
  userId: EntityId;
  name: string;
  description?: string;
  /** null denotes a root Cluster. */
  parentClusterId: EntityId | null;
  createdAt: string;
  updatedAt: string;
}

export interface ClusterMembership {
  clusterId: EntityId;
  senseNodeId: EntityId;
}

export type ProposalStatus = "PENDING" | "VALIDATED" | "ACTIVATED" | "REJECTED";

export interface AIProposal {
  id: EntityId;
  userId: EntityId;
  type: string;
  payload: unknown;
  status: ProposalStatus;
  validationErrors: string[];
  createdAt: string;
  updatedAt: string;
}

export type ChangeEntityType =
  | "WORD_PROFILE" | "SENSE_NODE" | "SENSE_EXAMPLE"
  | "MEANING_BOND" | "WORDFORM_BOND" | "CLUSTER" | "CLUSTER_MEMBERSHIP";
export type ChangeAction = "CREATED" | "UPDATED" | "DELETED" | "MERGED" | "SPLIT" | "MOVED" | "ACTIVATED";

export interface ChangeHistory {
  id: EntityId;
  userId: EntityId;
  entityType: ChangeEntityType;
  entityId: EntityId;
  action: ChangeAction;
  beforeData?: unknown;
  afterData?: unknown;
  reason: string;
  /** Optional logical reference; history must survive proposal deletion. */
  aiProposalId?: EntityId;
  createdAt: string;
}
