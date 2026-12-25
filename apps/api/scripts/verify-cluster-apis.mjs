import { randomUUID } from "node:crypto";
import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from "@nestjs/common";
import { ClusterService } from "../dist/domain/cluster.service.js";
import { PrismaService } from "../dist/prisma/prisma.service.js";

const prisma = new PrismaService();
const clusters = new ClusterService(prisma);
const userAId = randomUUID();
const userBId = randomUUID();
const createUser = async (id, username) => {
  const workspaceId = randomUUID();
  await prisma.$transaction(async (tx) => {
    await tx.user.create({ data: { id, username, passwordHash: "ci-only-hash", defaultWorkspaceId: workspaceId } });
    await tx.workspace.create({ data: { id: workspaceId, userId: id, name: "CI Workspace" } });
  });
};
const actor = (id, role = "USER") => ({ id, username: `ci-${id}`, role, sessionId: randomUUID() });
const expectError = async (operation, ErrorType, label) => {
  try { await operation(); }
  catch (error) {
    if (error instanceof ErrorType) return;
    throw new Error(`${label}: expected ${ErrorType.name}, received ${error?.constructor?.name ?? typeof error}`);
  }
  throw new Error(`${label}: expected ${ErrorType.name} but operation succeeded`);
};

try {
  await prisma.$connect();
  await createUser(userAId, `cluster-ci-a-${userAId}`);
  await createUser(userBId, `cluster-ci-b-${userBId}`);
  const userA = actor(userAId);
  const userB = actor(userBId);
  const admin = actor(randomUUID(), "ADMIN");
  const profiles = await Promise.all(Array.from({ length: 5 }, (_, i) =>
    prisma.wordProfile.create({ data: { userId: userAId, headword: `cluster-word-${i}`, lexicalType: "WORD" } })));
  const foreignProfile = await prisma.wordProfile.create({
    data: { userId: userBId, headword: "foreign-cluster-word", lexicalType: "WORD" },
  });
  const senses = await Promise.all([...profiles.map((profile, i) =>
    prisma.senseNode.create({ data: { wordProfileId: profile.id, partOfSpeech: "NOUN", vietnameseMeaning: `meaning ${i}` } })),
    prisma.senseNode.create({ data: { wordProfileId: foreignProfile.id, partOfSpeech: "NOUN", vietnameseMeaning: "foreign meaning" } })]);
  const ids = senses.slice(0, 5).map((sense) => sense.id);
  const foreignSenseId = senses[5].id;

  await expectError(() => clusters.createCluster({
    userId: userAId, name: "Too small", senseNodeIds: ids.slice(0, 3),
  }), BadRequestException, "minimum initial membership count");
  const root = await clusters.createCluster({
    userId: userAId, name: "Root cluster", senseNodeIds: ids.slice(0, 4),
  });
  if (root.memberships.length !== 4) throw new Error("Cluster creation did not atomically create its four initial memberships.");
  const child = await clusters.createCluster({
    userId: userAId, name: "Child cluster", parentClusterId: root.id, senseNodeIds: ids.slice(1, 5),
  });
  if (child.parentClusterId !== root.id) throw new Error("Parent relationship was not persisted.");

  await expectError(() => clusters.createCluster({
    userId: userAId, name: "Foreign parent", parentClusterId: root.id, senseNodeIds: [foreignSenseId, ...ids.slice(0, 3)],
  }), BadRequestException, "mixed-owner initial membership");
  await expectError(() => clusters.addMembership(userA, root.id, foreignSenseId),
    BadRequestException, "cross-user membership");
  await expectError(() => clusters.updateCluster(userA, root.id, { parentClusterId: child.id }),
    BadRequestException, "hierarchy cycle");
  await expectError(() => clusters.updateCluster(userA, root.id, { parentClusterId: root.id }),
    BadRequestException, "self-parent");

  const memberships = await clusters.listMemberships(userA, root.id);
  if (memberships.length !== 4) throw new Error("Cluster membership list returned the wrong count.");
  const duplicate = await expectError(
    () => clusters.addMembership(userA, root.id, ids[0]),
    ConflictException, "duplicate membership",
  );
  void duplicate;
  const added = await clusters.addMembership(userA, root.id, ids[4]);
  if (added.senseNodeId !== ids[4]) throw new Error("Membership add returned the wrong SenseNode.");
  await clusters.removeMembership(userA, added.id);
  if ((await clusters.listMemberships(userA, root.id)).length !== 4) throw new Error("Membership removal did not persist.");

  await expectError(() => clusters.getClusterById(userB, root.id), ForbiddenException, "cross-user Cluster read");
  const adminCluster = await clusters.getClusterById(admin, root.id);
  if (adminCluster.id !== root.id) throw new Error("ADMIN could not retrieve a USER Cluster.");
  if (!(await clusters.listClusters(userA)).some((item) => item.id === root.id)) throw new Error("Cluster list omitted the persisted Cluster.");
  await expectError(() => clusters.getClusterById(userA, randomUUID()), NotFoundException, "missing Cluster");

  await clusters.deleteCluster(userA, root.id);
  if (await prisma.cluster.count({ where: { id: { in: [root.id, child.id] } } }) !== 0) {
    throw new Error("Deleting a parent Cluster did not cascade to its child.");
  }
  if (await prisma.clusterMembership.count({ where: { clusterId: { in: [root.id, child.id] } } }) !== 0) {
    throw new Error("Deleting Clusters did not cascade to memberships.");
  }
  console.log("Phase 2.3 PostgreSQL-backed Cluster CRUD, four-member creation rule, same-owner membership, hierarchy cycle prevention, ADMIN/USER access, duplicate handling, and cascades verified.");
} finally {
  await prisma.user.deleteMany({ where: { id: { in: [userAId, userBId] } } });
  await prisma.$disconnect();
}
