import type { BatchAnalysisInput, SenseReference } from "./analysis.contracts.js";

export type ClusterOperation =
  | { kind: "CREATE"; name: string; description?: string | null; parentClusterId: string | null; senseRefs: SenseReference[]; rationale: string }
  | { kind: "REPARENT"; clusterId: string; parentClusterId: string | null; rationale: string }
  | { kind: "MOVE"; sourceClusterId: string; targetClusterId: string; senseRefs: SenseReference[]; rationale: string }
  | { kind: "MERGE"; targetClusterId: string; sourceClusterIds: string[]; rationale: string }
  | { kind: "SPLIT"; sourceClusterId: string; newName: string; newDescription?: string | null; newParentClusterId: string | null; senseRefs: SenseReference[]; rationale: string };

interface VirtualCluster { id: string; parentClusterId: string | null; members: Set<string> }

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function text(value: unknown, field: string, max = 200): string {
  if (typeof value !== "string" || !value.trim() || value.length > max) throw new TypeError(`${field} must be non-empty text of at most ${max} characters.`);
  return value.trim();
}
function nullableText(value: unknown, field: string, max = 2000): string | null | undefined {
  if (value === undefined || value === null) return value;
  if (typeof value !== "string" || value.length > max) throw new TypeError(`${field} must be text of at most ${max} characters or null.`);
  return value.trim();
}
function clusterId(value: unknown, field: string): string {
  if (typeof value !== "string" || !value.trim()) throw new TypeError(`${field} must be a non-empty Cluster ID.`);
  return value;
}
function resolveRef(value: unknown, input: BatchAnalysisInput): { ref: SenseReference; key: string } {
  if (!record(value)) throw new TypeError("Cluster Sense reference must be an object.");
  if (value.kind === "EXISTING_SENSE") {
    const id = value.senseNodeId;
    const exists = input.existingGraph.profiles.some(profile => profile.senses.some(sense => sense.id === id));
    if (typeof id !== "string" || !exists) throw new TypeError("Cluster operation references an unknown existing SenseNode.");
    return { ref: { kind: "EXISTING_SENSE", senseNodeId: id }, key: `existing:${id}` };
  }
  if (value.kind === "INCOMING_SENSE") {
    const item = input.incomingItems.find(candidate => candidate.itemKey === value.itemKey);
    if (!item || !Number.isInteger(value.senseIndex) || Number(value.senseIndex) < 0 || Number(value.senseIndex) >= item.senses.length) {
      throw new TypeError("Cluster operation references an unknown incoming SenseNode.");
    }
    return { ref: { kind: "INCOMING_SENSE", itemKey: item.itemKey, senseIndex: Number(value.senseIndex) }, key: `incoming:${item.itemKey}:${Number(value.senseIndex)}` };
  }
  throw new TypeError("Cluster operation contains an unsupported Sense reference kind.");
}
function refs(value: unknown, input: BatchAnalysisInput): { refs: SenseReference[]; keys: string[] } {
  if (!Array.isArray(value) || value.length < 1 || value.length > 500) throw new TypeError("Cluster senseRefs must contain 1–500 Sense references.");
  const resolved = value.map(item => resolveRef(item, input));
  const keys = resolved.map(item => item.key);
  if (new Set(keys).size !== keys.length) throw new TypeError("Cluster senseRefs must not contain duplicates.");
  return { refs: resolved.map(item => item.ref), keys };
}
function requireCluster(map: Map<string, VirtualCluster>, id: string, field: string): VirtualCluster {
  const cluster = map.get(id);
  if (!cluster) throw new TypeError(`${field} references a Cluster outside the current user graph or already removed by this plan.`);
  return cluster;
}
function assertAcyclic(map: Map<string, VirtualCluster>): void {
  for (const cluster of map.values()) {
    const visited = new Set<string>([cluster.id]);
    let parentId = cluster.parentClusterId;
    while (parentId) {
      if (visited.has(parentId)) throw new TypeError("Cluster operations would create a hierarchy cycle.");
      visited.add(parentId);
      const parent = map.get(parentId);
      if (!parent) throw new TypeError("Cluster hierarchy references a missing parent.");
      parentId = parent.parentClusterId;
    }
  }
}

/** Validates and simulates a complete AI Cluster operation sequence without writing data. */
export function validateClusterOperations(value: unknown, input: BatchAnalysisInput): ClusterOperation[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value) || value.length > 100) throw new TypeError("clusterOperations must be an array of at most 100 operations.");
  const map = new Map<string, VirtualCluster>();
  for (const cluster of input.existingGraph.clusters ?? []) {
    if (map.has(cluster.id)) throw new TypeError("Existing Cluster context contains duplicate IDs.");
    map.set(cluster.id, { id: cluster.id, parentClusterId: cluster.parentClusterId ?? null, members: new Set(cluster.senseNodeIds.map(id => `existing:${id}`)) });
  }
  const operations: ClusterOperation[] = [];
  value.forEach((raw, index) => {
    if (!record(raw)) throw new TypeError(`Cluster operation ${index + 1} must be an object.`);
    const kind = raw.kind;
    const rationale = text(raw.rationale, `clusterOperations[${index}].rationale`, 4000);
    if (kind === "CREATE") {
      const name = text(raw.name, `clusterOperations[${index}].name`);
      const description = nullableText(raw.description, "Cluster description");
      const parentClusterId = raw.parentClusterId === undefined || raw.parentClusterId === null ? null : clusterId(raw.parentClusterId, "parentClusterId");
      if (parentClusterId) requireCluster(map, parentClusterId, "parentClusterId");
      const selected = refs(raw.senseRefs, input);
      if (selected.keys.length < 4) throw new TypeError("CREATE requires at least four distinct SenseNodes.");
      const id = `@new:${index}`;
      map.set(id, { id, parentClusterId, members: new Set(selected.keys) });
      operations.push({ kind, name, description, parentClusterId, senseRefs: selected.refs, rationale });
    } else if (kind === "REPARENT") {
      const id = clusterId(raw.clusterId, "clusterId");
      const cluster = requireCluster(map, id, "clusterId");
      const parentClusterId = raw.parentClusterId === null ? null : clusterId(raw.parentClusterId, "parentClusterId");
      if (parentClusterId) requireCluster(map, parentClusterId, "parentClusterId");
      if (parentClusterId === id) throw new TypeError("A Cluster cannot be its own parent.");
      cluster.parentClusterId = parentClusterId;
      assertAcyclic(map);
      operations.push({ kind, clusterId: id, parentClusterId, rationale });
    } else if (kind === "MOVE") {
      const sourceClusterId = clusterId(raw.sourceClusterId, "sourceClusterId");
      const targetClusterId = clusterId(raw.targetClusterId, "targetClusterId");
      if (sourceClusterId === targetClusterId) throw new TypeError("MOVE source and target must be different Clusters.");
      const source = requireCluster(map, sourceClusterId, "sourceClusterId");
      const target = requireCluster(map, targetClusterId, "targetClusterId");
      const selected = refs(raw.senseRefs, input);
      for (const key of selected.keys) if (!source.members.has(key)) throw new TypeError("MOVE can only move SenseNodes that currently belong to its source Cluster.");
      selected.keys.forEach(key => { source.members.delete(key); target.members.add(key); });
      operations.push({ kind, sourceClusterId, targetClusterId, senseRefs: selected.refs, rationale });
    } else if (kind === "MERGE") {
      const targetClusterId = clusterId(raw.targetClusterId, "targetClusterId");
      const target = requireCluster(map, targetClusterId, "targetClusterId");
      if (!Array.isArray(raw.sourceClusterIds) || raw.sourceClusterIds.length === 0 || raw.sourceClusterIds.length > 50) throw new TypeError("MERGE requires 1–50 source Cluster IDs.");
      const sourceClusterIds = raw.sourceClusterIds.map((id, i) => clusterId(id, `sourceClusterIds[${i}]`));
      if (new Set(sourceClusterIds).size !== sourceClusterIds.length || sourceClusterIds.includes(targetClusterId)) throw new TypeError("MERGE source IDs must be unique and must not include the target.");
      const sources = sourceClusterIds.map(id => requireCluster(map, id, "sourceClusterIds"));
      for (const source of sources) {
        let parentId: string | null = target.id;
        while (parentId) {
          if (parentId === source.id) throw new TypeError("MERGE target cannot be a descendant of a source Cluster.");
          parentId = map.get(parentId)?.parentClusterId ?? null;
        }
        for (const child of map.values()) if (child.parentClusterId === source.id) child.parentClusterId = target.id;
        source.members.forEach(key => target.members.add(key));
        map.delete(source.id);
      }
      assertAcyclic(map);
      operations.push({ kind, targetClusterId, sourceClusterIds, rationale });
    } else if (kind === "SPLIT") {
      const sourceClusterId = clusterId(raw.sourceClusterId, "sourceClusterId");
      const source = requireCluster(map, sourceClusterId, "sourceClusterId");
      const newName = text(raw.newName, "newName");
      const newDescription = nullableText(raw.newDescription, "newDescription");
      if (!("newParentClusterId" in raw)) throw new TypeError("SPLIT requires an explicit newParentClusterId (which may be null).");
      const newParentClusterId = raw.newParentClusterId === null ? null : clusterId(raw.newParentClusterId, "newParentClusterId");
      if (newParentClusterId) requireCluster(map, newParentClusterId, "newParentClusterId");
      const selected = refs(raw.senseRefs, input);
      if (selected.keys.length < 4) throw new TypeError("SPLIT requires at least four SenseNodes in the new Cluster.");
      for (const key of selected.keys) if (!source.members.has(key)) throw new TypeError("SPLIT can only move SenseNodes that currently belong to its source Cluster.");
      selected.keys.forEach(key => source.members.delete(key));
      const id = `@new:${index}`;
      map.set(id, { id, parentClusterId: newParentClusterId, members: new Set(selected.keys) });
      assertAcyclic(map);
      operations.push({ kind, sourceClusterId, newName, newDescription, newParentClusterId, senseRefs: selected.refs, rationale });
    } else {
      throw new TypeError(`Unsupported Cluster operation kind at index ${index}.`);
    }
  });
  assertAcyclic(map);
  return operations;
}

export function resolveClusterSenseReference(ref: SenseReference, senseIds: Map<string, string>): string {
  if (ref.kind === "EXISTING_SENSE") return ref.senseNodeId;
  const id = senseIds.get(`${ref.itemKey}:${ref.senseIndex}`);
  if (!id) throw new TypeError("Cluster operation references an incoming SenseNode that was not activated.");
  return id;
}
