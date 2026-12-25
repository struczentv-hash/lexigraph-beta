export type WorkspaceClusterSnapshot<TMembership> = {
  id: string;
  memberships?: readonly TMembership[];
};

/** Resolve a Cluster from the latest Workspace projection, not a stale render snapshot. */
export function findWorkspaceCluster<TMembership, TCluster extends WorkspaceClusterSnapshot<TMembership>>(
  clusters: readonly TCluster[],
  clusterId: string,
): TCluster | undefined {
  return clusters.find(cluster => cluster.id === clusterId);
}
