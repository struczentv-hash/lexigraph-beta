# 06 — Cluster Engine

## 1. Purpose

Clusters group Sense Nodes that share meaningful semantic properties.

A Cluster is a grouping structure, not a Bond. Membership in the same Cluster does not automatically create Similarity or Antonym relationships.

## 2. Ownership

Each Cluster belongs to one User through `userId`. A Cluster may contain only Sense Nodes belonging to that same User. Backend validation must enforce this invariant.

## 3. Hierarchy

Clusters may have parent-child relationships at multiple levels. There is no fixed maximum hierarchy depth.

The domain validation layer must prevent:
- a Cluster being its own parent;
- a parent reference to a missing Cluster;
- cycles in the parent-child hierarchy;
- parent/child links crossing User ownership boundaries.

A root Cluster has `parentClusterId = NULL`.

## 4. Creation threshold

**DECIDED:** AI may automatically create a new Main Cluster or Subcluster when at least four suitable Sense Nodes support the grouping.

The minimum of four applies to creation only. An existing Cluster remains valid if its membership later falls below four. Do not automatically delete it solely because membership drops below the creation threshold.

## 5. Membership

**APPROVED:** A Sense Node may belong to multiple Clusters, and a Cluster may contain multiple Sense Nodes. The pair `(clusterId, senseNodeId)` must be unique.

## 6. AI-managed cluster operations

The AI may:
- create Clusters;
- assign parent-child relationships;
- merge Clusters;
- split Clusters;
- move Sense Nodes between Clusters;
- adjust the hierarchy.

These operations must preserve Word Profiles, Sense Nodes, and existing Bonds. When a Sense Node is changed or deleted, affected memberships must be reconciled.

## 7. Grouping evidence

Cluster formation should consider shared semantic properties. Similarity Bond analysis should be considered first, followed by other shared properties and topics that may justify grouping.

Do not equate a shared broad topic with semantic similarity. A Cluster may capture a useful conceptual grouping without asserting that every pair of members has a Similarity Bond.

## 8. Rejected concept: Topic Bond

**REJECTED:** Do not introduce Topic Bond. Its role overlaps with Cluster, and topic relationships are better represented through Cluster membership and hierarchy.
