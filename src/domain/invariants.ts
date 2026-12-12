import type {
  AIProposal, Cluster, ClusterMembership, MeaningBond, SameWordConnection,
  SenseNode, WordformBond, WordProfile,
} from "./types";

export type ValidationResult = { valid: true } | { valid: false; reason: string };
const invalid = (reason: string): ValidationResult => ({ valid: false, reason });

export function unorderedPairKey(leftId: string, rightId: string): string {
  return [leftId, rightId].sort().join("::");
}

export function validateMeaningBond(
  bond: MeaningBond,
  activeBonds: MeaningBond[],
  senses?: SenseNode[],
): ValidationResult {
  if (bond.senseNodeAId === bond.senseNodeBId) return invalid("A Sense Node cannot be bonded to itself.");
  if (senses) {
    const source = senses.find(s => s.id === bond.senseNodeAId);
    const target = senses.find(s => s.id === bond.senseNodeBId);
    if (!source || !target) return invalid("Both endpoints must reference existing Sense Nodes.");
    if (source.userId && target.userId && source.userId !== target.userId) return invalid("Meaning Bond endpoints must belong to the same User.");
  }
  if (!Number.isInteger(bond.strength) || bond.strength < 0 || bond.strength > 100) return invalid("Meaning Bond strength must be an integer from 0 to 100.");
  if (bond.type === "ANTONYM" && bond.strength !== 0) return invalid("Antonym Strength is fixed at 0.");
  if (bond.type === "SIMILARITY" && bond.antonymMode !== null) return invalid("Antonym classification metadata is only valid on Antonym Bonds.");
  if (bond.type === "ANTONYM" && bond.antonymMode === null) return invalid("Antonym Bonds require an internal antonym classification.");
  if (bond.type !== "SIMILARITY" && bond.type !== "ANTONYM") return invalid("Meaning Bond type must be SIMILARITY or ANTONYM.");
  if (bond.antonymMode !== null && !["GRADABLE", "COMPLEMENTARY", "CONVERSE"].includes(bond.antonymMode)) return invalid("Antonym classification must be GRADABLE, COMPLEMENTARY, or CONVERSE.");
  const validDimensions = ["INTENSITY", "FORMALITY", "SPECIFICITY"];
  const validRelations = ["A_LESS_THAN_B", "A_GREATER_THAN_B", "A_EQUAL_TO_B"];
  const attributes = bond.directionalAttributes ?? [];
  const seenDimensions = new Set<string>();
  for (const attribute of attributes) {
    if (!validDimensions.includes(attribute.dimension)) return invalid("Directional Attribute dimension is not supported.");
    if (!validRelations.includes(attribute.relation)) return invalid("Directional Attribute relation is not supported.");
    if (seenDimensions.has(attribute.dimension)) return invalid("A Directional Attribute dimension may appear only once per Meaning Bond.");
    seenDimensions.add(attribute.dimension);
  }
  if (activeBonds.some(item => unorderedPairKey(item.senseNodeAId, item.senseNodeBId) === unorderedPairKey(bond.senseNodeAId, bond.senseNodeBId))) return invalid("Only one active Meaning Bond may exist for an unordered Sense Node pair.");
  return { valid: true };
}

export function validateWordformBond(
  bond: WordformBond,
  profiles?: WordProfile[],
  activeBonds: WordformBond[] = [],
): ValidationResult {
  if (bond.wordProfileAId === bond.wordProfileBId) return invalid("A Word Profile cannot be bonded to itself.");
  if (![1, 2, 3, 4].includes(bond.level)) return invalid("Wordform Bond level must be between 1 and 4.");
  if (!bond.evidence.trim()) return invalid("A Wordform Bond requires supporting etymological or morphological evidence.");
  if (activeBonds.some(item => unorderedPairKey(item.wordProfileAId, item.wordProfileBId) === unorderedPairKey(bond.wordProfileAId, bond.wordProfileBId))) return invalid("Only one Wordform Bond may exist for an unordered Word Profile pair.");
  if (profiles) {
    const source = profiles.find(p => p.id === bond.wordProfileAId);
    const target = profiles.find(p => p.id === bond.wordProfileBId);
    if (!source || !target) return invalid("Both endpoints must reference existing Word Profiles.");
    if (source.userId !== target.userId) return invalid("Wordform Bond endpoints must belong to the same User.");
    if (source.lexicalType !== "WORD" || target.lexicalType !== "WORD") return invalid("Wordform Bonds apply only to single-word Word Profiles.");
    if (/\s/.test(source.headword.trim()) || /\s/.test(target.headword.trim())) return invalid("Wordform Bonds apply only to single-word items.");
  }
  return { valid: true };
}

export function validateSameWordConnection(connection: SameWordConnection, senses: SenseNode[]): ValidationResult {
  if (connection.sourceSenseId === connection.targetSenseId) return invalid("A Sense Node cannot connect to itself.");
  const source = senses.find(s => s.id === connection.sourceSenseId);
  const target = senses.find(s => s.id === connection.targetSenseId);
  if (!source || !target) return invalid("Both endpoints must reference existing Sense Nodes.");
  if (source.wordProfileId !== target.wordProfileId || source.wordProfileId !== connection.wordProfileId) return invalid("Same Word Connection endpoints must belong to the same Word Profile.");
  return { valid: true };
}

export function validateClusterCreation(cluster: Cluster, proposedSenseNodeIds: string[], existingClusters: Cluster[], senses: SenseNode[]): ValidationResult {
  if (proposedSenseNodeIds.length < 4) return invalid("A new Cluster requires at least four suitable Sense Nodes.");
  if (new Set(proposedSenseNodeIds).size !== proposedSenseNodeIds.length) return invalid("A Sense Node cannot be included more than once in the same Cluster proposal.");
  const members = proposedSenseNodeIds.map(id => senses.find(s => s.id === id));
  if (members.some(s => !s)) return invalid("Every proposed Cluster member must reference an existing Sense Node.");
  if (members.some(s => s!.userId && s!.userId !== cluster.userId)) return invalid("Cluster members must belong to the same User as the Cluster.");
  if (existingClusters.some(item => item.id === cluster.id)) return invalid("Cluster ID already exists.");
  return validateClusterHierarchy(cluster, existingClusters);
}

/** The four-member threshold applies only to creation, never to later membership changes. */
export function validateClusterHierarchy(cluster: Cluster, existingClusters: Cluster[]): ValidationResult {
  if (cluster.parentClusterId === cluster.id) return invalid("A Cluster cannot be its own parent.");
  const byId = new Map(existingClusters.map(item => [item.id, item]));
  if (cluster.parentClusterId && !byId.has(cluster.parentClusterId)) return invalid("Parent Cluster does not exist.");
  if (cluster.parentClusterId && byId.get(cluster.parentClusterId)?.userId !== cluster.userId) return invalid("Parent and child Clusters must belong to the same User.");
  let parentId = cluster.parentClusterId;
  const visited = new Set<string>([cluster.id]);
  while (parentId) {
    if (visited.has(parentId)) return invalid("Cluster hierarchy cannot contain a cycle.");
    visited.add(parentId);
    parentId = byId.get(parentId)?.parentClusterId ?? null;
  }
  return { valid: true };
}

export function validateClusterMembership(membership: ClusterMembership, clusters: Cluster[], senses: SenseNode[], existing: ClusterMembership[]): ValidationResult {
  const cluster = clusters.find(c => c.id === membership.clusterId);
  const sense = senses.find(s => s.id === membership.senseNodeId);
  if (!cluster) return invalid("Cluster does not exist.");
  if (!sense) return invalid("Sense Node does not exist.");
  if (sense.userId && cluster.userId !== sense.userId) return invalid("Cluster and Sense Node must belong to the same User.");
  if (existing.some(m => m.clusterId === membership.clusterId && m.senseNodeId === membership.senseNodeId)) return invalid("Duplicate Cluster Membership is not allowed.");
  return { valid: true };
}

/** Only backend-validated proposals can activate; no manual approval gate exists. */
function hasValidationErrors(errors: unknown | null): boolean {
  if (errors === null) return false;
  if (Array.isArray(errors)) return errors.length > 0;
  // Any non-null JSON value other than an empty array is treated conservatively as an error.
  return true;
}

export function validateProposalForActivation(proposal: AIProposal): ValidationResult {
  if (proposal.status !== "VALIDATED") return invalid("A proposal must pass backend validation before activation.");
  if (hasValidationErrors(proposal.validationErrors)) return invalid("A proposal with validation errors cannot be activated.");
  return { valid: true };
}
