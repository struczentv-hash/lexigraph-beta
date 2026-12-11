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
export type CEFRBand = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
export type PartOfSpeech =
  | "NOUN" | "VERB" | "ADJECTIVE" | "ADVERB" | "PRONOUN"
  | "DETERMINER" | "PREPOSITION" | "CONJUNCTION" | "INTERJECTION";

export interface WordProfile {
  id: EntityId;
  userId: EntityId;
  headword: string;
  lexicalType: LexicalType;
  /** American English IPA only. */
  pronunciation?: string;
  cefrBand?: CEFRBand | null;
  createdAt: string;
  updatedAt: string;
}

export interface SenseNode {
  id: EntityId;
  wordProfileId: EntityId;
  /** Derived ownership context from the parent WordProfile; not a separate DB column. */
  userId: EntityId;
  partOfSpeech: PartOfSpeech;
  definition?: string;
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

export type MeaningBondType = "SIMILARITY" | "ANTONYM";
export type AntonymMode = "GRADABLE" | "COMPLEMENTARY" | "CONVERSE";
export type DirectionalDimension =
  | "INTENSITY" | "SPECIFICITY" | "FORMALITY"
  | "CONNOTATION" | "CONTEXTUAL_SCOPE";
export type DirectionalRelation = "A_LESS_THAN_B" | "A_GREATER_THAN_B" | "A_EQUAL_TO_B";

export interface DirectionalAttribute {
  dimension: DirectionalDimension;
  relation: DirectionalRelation;
}

export interface MeaningBond {
  id: EntityId;
  senseNodeAId: EntityId;
  senseNodeBId: EntityId;
  type: MeaningBondType;
  strength: number;
  /** Required for ANTONYM; NULL for SIMILARITY. The UI control is labelled "Antonym Filter". */
  antonymMode: AntonymMode | null;
  directionalAttributes?: DirectionalAttribute[];
  createdAt: string;
  updatedAt: string;
}

export interface WordformBond {
  id: EntityId;
  wordProfileAId: EntityId;
  wordProfileBId: EntityId;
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
  id: EntityId;
  clusterId: EntityId;
  senseNodeId: EntityId;
  createdAt: string;
  updatedAt: string;
}

export type ProposalStatus = "PENDING" | "VALIDATED" | "ACTIVATED" | "REJECTED";

export interface AIProposal {
  id: EntityId;
  userId: EntityId;
  type: string;
  payload: unknown;
  status: ProposalStatus;
  validationErrors: unknown | null;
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
  reason: string | null;
  /** Nullable logical reference; history must survive proposal deletion. */
  aiProposalId: EntityId | null;
  createdAt: string;
}
