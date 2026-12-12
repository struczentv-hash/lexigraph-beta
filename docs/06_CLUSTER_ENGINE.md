# 06 — Cluster Engine

## 1. Purpose

Clusters group Sense Nodes that share meaningful semantic properties.

A Cluster is a grouping structure, not a Bond. Membership in the same Cluster does not automatically create Similarity or Antonym relationships.

## 2. Ownership

Each Cluster belongs to one User through `userId`. A Cluster may contain only Sense Nodes belonging to that same User. Backend validation must enforce this invariant. AI proposals never supply or override the owner; the authenticated AIJob owner is authoritative.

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

The minimum of four applies to creation only. An existing Cluster remains valid if its membership later falls below four. Do not automatically delete it solely because membership drops below the creation threshold. A split creates a new Cluster and therefore must also satisfy the four-SenseNode threshold.

## 5. Membership

**APPROVED:** A Sense Node may belong to multiple Clusters, and a Cluster may contain multiple Sense Nodes. The pair `(clusterId, senseNodeId)` must be unique.

A membership move is an explicit removal from the source Cluster plus an addition to the destination Cluster. It does not imply that the SenseNode may belong to only one Cluster.

## 6. AI-managed cluster operations

The AI may propose the following operations. Every operation is validated by the backend and applied atomically with the enclosing AIProposal.

- **CREATE:** create a new Cluster with at least four distinct, owned SenseNodes and an optional same-owner parent.
- **REPARENT:** change an existing Cluster's parent, including setting it to root with a null parent. Reject missing parents, cross-owner parents, self-parenting, and cycles.
- **MOVE:** remove specified memberships from a source Cluster and add them to a destination Cluster. Every selected SenseNode must already belong to the source. If the destination membership already exists, do not create a duplicate.
- **MERGE:** an explicit target Cluster retains its ID, name, description, and parent. Move all memberships from each source into the target, deduplicating `(clusterId, senseNodeId)` pairs, then delete the source Clusters. Reparent each source's direct children to the target. Reject a merge that would make the target a descendant of a source or otherwise create a cycle.
- **SPLIT:** retain the source Cluster and move the explicitly selected memberships into a newly created Cluster. The new Cluster must contain at least four distinct SenseNodes. The proposed new parent must be explicit (including null for a root Cluster); the source may fall below four after the split.

Operations must preserve WordProfiles, SenseNodes, MeaningBonds, WordformBonds, and canonical SenseNode IDs. No operation may rewrite or infer a Bond. Record Cluster and membership changes in ChangeHistory with the originating AIProposal linkage. Any invalid operation rejects the proposal before graph changes are committed.

## 7. Grouping evidence

Cluster formation should consider shared semantic properties. Similarity Bond analysis should be considered first, followed by other shared properties and topics that may justify grouping.

Do not equate a shared broad topic with semantic similarity. A Cluster may capture a useful conceptual grouping without asserting that every pair of members has a Similarity Bond. Do not infer membership transitively from a single member or a chain of Similarity Bonds; the proposal must identify the exact SenseNodes supporting the Cluster.

## 8. Rejected concept: Topic Bond

**REJECTED:** Do not introduce Topic Bond. Its role overlaps with Cluster, and topic relationships are better represented through Cluster membership and hierarchy.
