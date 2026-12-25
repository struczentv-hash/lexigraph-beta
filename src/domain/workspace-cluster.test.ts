import { describe, expect, it } from "vitest";
import { findWorkspaceCluster } from "./workspace-cluster";

type Membership = { id: string; senseNodeId: string };
type Cluster = { id: string; memberships: Membership[] };

const membership = (id: string): Membership => ({ id: `membership-${id}`, senseNodeId: id });
const cluster = (members: string[]): Cluster => ({
  id: "cluster-1",
  memberships: members.map(membership),
});

describe("Workspace Cluster refresh selection", () => {
  it("opens a newly created Cluster from the refreshed projection", () => {
    const staleClusters: Cluster[] = [];
    const refreshedClusters = [cluster(["sense-1", "sense-2", "sense-3", "sense-4"])];

    expect(findWorkspaceCluster(refreshedClusters, "cluster-1")).toEqual(refreshedClusters[0]);
    expect(findWorkspaceCluster(staleClusters, "cluster-1")).toBeUndefined();
    expect(findWorkspaceCluster(refreshedClusters, "cluster-1")?.memberships).toHaveLength(4);
  });

  it("shows a newly added member from the refreshed projection", () => {
    const staleClusters = [cluster(["sense-1"])];
    const refreshedClusters = [cluster(["sense-1", "sense-2"])];

    expect(findWorkspaceCluster(refreshedClusters, "cluster-1")?.memberships.map(item => item.senseNodeId))
      .toEqual(["sense-1", "sense-2"]);
    expect(findWorkspaceCluster(staleClusters, "cluster-1")?.memberships).toHaveLength(1);
  });

  it("hides a removed member from the refreshed projection", () => {
    const staleClusters = [cluster(["sense-1", "sense-2"])];
    const refreshedClusters = [cluster(["sense-2"])];

    expect(findWorkspaceCluster(refreshedClusters, "cluster-1")?.memberships.map(item => item.senseNodeId))
      .toEqual(["sense-2"]);
    expect(findWorkspaceCluster(staleClusters, "cluster-1")?.memberships).toHaveLength(2);
  });
});
