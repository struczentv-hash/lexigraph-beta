import type {
  AIProposal, Cluster, ClusterMembership, MeaningBond, SameWordConnection,
  SenseNode, WordformBond, WordProfile,
} from "./types";

export type ValidationResult = { valid: true } | { valid: false; reason: string };
const invalid = (reason: string): ValidationResult => ({ valid: false, reason });

export function unorderedPairKey(leftId: string, rightId: string): string {
  return [leftId, rightId].sort().join("::");
}

export function validateMeaningBond(bond: MeaningBond, activeBonds: MeaningBond[], senses?: SenseNode[]): ValidationResult {
  if (bond.sourceSenseId === bond.targetSenseId) return invalid("A Sense Node cannot be bonded to itself.");
  if (senses && (!senses.some(s => s.id === bond.sourceSenseId) || !senses.some(s => s.id === bond.targetSenseId))) return invalid("Both endpoints must reference existing Sense Nodes.");
  if (!Number.isInteger(bond.strength) || bond.strength < 0 || bond.strength > 100) return invalid("Meaning Bond strength must be an integer from 0 to 100.");
  if (bond.type === "antonym" && bond.strength !== 0) return invalid("Antonym Strength is fixed at 0.");
  if (bond.type === "similarity" && bond.antonymMode !== undefined) return invalid("Antonym classification metadata is only valid on Antonym Bonds.");
  if (bond.confidence !== undefined && (!Number.isFinite(bond.confidence) || bond.confidence < 0 || bond.confidence > 100)) return invalid("Confidence must be between 0 and 100.");
  if (activeBonds.some(item => unorderedPairKey(item.sourceSenseId, item.targetSenseId) === unorderedPairKey(bond.sourceSenseId, bond.targetSenseId))) return invalid("Only one active Meaning Bond may exist for an unordered Sense Node pair.");
  return { valid: true };
}

export function validateWordformBond(bond: WordformBond, profiles?: WordProfile[]): ValidationResult {
  if (bond.sourceWordProfileId === bond.targetWordProfileId) return invalid("A Word Profile cannot be bonded to itself.");
  if (![1, 2, 3, 4].includes(bond.level)) return invalid("Wordform Bond level must be between 1 and 4.");
  if (!bond.evidence.trim()) return invalid("A Wordform Bond requires supporting etymological or morphological evidence.");
  if (profiles) {
    const source = profiles.find(p => p.id === bond.sourceWordProfileId);
    const target = profiles.find(p => p.id === bond.targetWordProfileId);
    if (!source || !target) return invalid("Both endpoints must reference existing Word Profiles.");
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
  if (proposedSenseNodeIds.some(id => !senses.some(s => s.id === id))) return invalid("Every proposed Cluster member must reference an existing Sense Node.");
  if (existingClusters.some(item => item.id === cluster.id)) return invalid("Cluster ID already exists.");
  return validateClusterHierarchy(cluster, existingClusters);
}

/** The four-member threshold applies only to creation, never to later membership changes. */
export function validateClusterHierarchy(cluster: Cluster, existingClusters: Cluster[]): ValidationResult {
  if (cluster.parentClusterId === cluster.id) return invalid("A Cluster cannot be its own parent.");
  const byId = new Map(existingClusters.map(item => [item.id, item]));
  if (cluster.parentClusterId && !byId.has(cluster.parentClusterId)) return invalid("Parent Cluster does not exist.");
  let parentId = cluster.parentClusterId;
  const visited = new Set<string>([cluster.id]);
  while (parentId) {
    if (visited.has(parentId)) return invalid("Cluster hierarchy cannot contain a cycle.");
    visited.add(parentId);
    parentId = byId.get(parentId)?.parentClusterId;
  }
  return { valid: true };
}

export function validateClusterMembership(membership: ClusterMembership, clusters: Cluster[], senses: SenseNode[], existing: ClusterMembership[]): ValidationResult {
  if (!clusters.some(c => c.id === membership.clusterId)) return invalid("Cluster does not exist.");
  if (!senses.some(s => s.id === membership.senseNodeId)) return invalid("Sense Node does not exist.");
  if (existing.some(m => m.clusterId === membership.clusterId && m.senseNodeId === membership.senseNodeId)) return invalid("Duplicate Cluster Membership is not allowed.");
  return { valid: true };
}

export function validateProposalForActivation(proposal: AIProposal): ValidationResult {
  if (proposal.status !== "approved") return invalid("A proposal must be approved before activation.");
  if (proposal.validationStatus !== "valid") return invalid("Only a successfully validated proposal may be activated.");
  if (proposal.validationErrors.length > 0) return invalid("A proposal with validation errors cannot be activated.");
  return { valid: true };
}
