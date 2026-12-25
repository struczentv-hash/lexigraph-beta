import { randomUUID } from "node:crypto";
import { ForbiddenException, NotFoundException, ConflictException } from "@nestjs/common";
import { DomainService } from "../dist/domain/domain.service.js";
import { PrismaService } from "../dist/prisma/prisma.service.js";

const prisma = new PrismaService();
const service = new DomainService(prisma);
const actor = (id, role = "USER") => ({
  id, username: `ci-${id}`, role, sessionId: randomUUID(),
});
const expectError = async (operation, ErrorType, label) => {
  try {
    await operation();
  } catch (error) {
    if (error instanceof ErrorType) return;
    throw new Error(`${label}: expected ${ErrorType.name}, received ${error?.constructor?.name ?? typeof error}`);
  }
  throw new Error(`${label}: expected ${ErrorType.name} but operation succeeded`);
};

const userAId = randomUUID();
const userBId = randomUUID();
const usernameA = `domain-ci-a-${userAId}`;
const usernameB = `domain-ci-b-${userBId}`;
const createUser = async (id, username) => {
  const workspaceId = randomUUID();
  await prisma.$transaction(async (tx) => {
    await tx.user.create({ data: { id, username, passwordHash: "ci-only-hash", defaultWorkspaceId: workspaceId } });
    await tx.workspace.create({ data: { id: workspaceId, userId: id, name: "CI Workspace" } });
  });
};

try {
  await prisma.$connect();
  await createUser(userAId, usernameA);
  await createUser(userBId, usernameB);
  const userA = actor(userAId);
  const userB = actor(userBId);
  const admin = actor(randomUUID(), "ADMIN");

  const profile = await service.createWordProfile({
    userId: userAId, headword: "integration", lexicalType: "WORD", pronunciation: "/ˌɪntɪˈɡreɪʃən/",
  });
  if (profile.userId !== userAId) throw new Error("WordProfile persistence returned the wrong owner.");
  await expectError(
    () => service.createWordProfile({ userId: userAId, headword: "integration", lexicalType: "WORD" }),
    ConflictException,
    "duplicate WordProfile",
  );

  const listed = await service.listWordProfiles(userA);
  if (!listed.some((item) => item.id === profile.id)) throw new Error("WordProfile list did not return the persisted profile.");
  const retrieved = await service.getWordProfile(userA, profile.id);
  if (retrieved.id !== profile.id) throw new Error("WordProfile retrieval returned the wrong record.");
  await service.updateWordProfile(userA, profile.id, { headword: "integration-updated" });
  const updated = await prisma.wordProfile.findUnique({ where: { id: profile.id } });
  if (updated?.headword !== "integration-updated") throw new Error("WordProfile update was not persisted.");

  const sense = await service.createSenseNode(userA, {
    wordProfileId: profile.id,
    partOfSpeech: "NOUN",
    vietnameseMeaning: "sự tích hợp",
    definition: null,
  });
  const example = await service.createSenseExample(userA, sense.id, {
    sentence: "Integration tests verify persistence.",
    translation: "Các bài kiểm thử tích hợp xác minh tính bền vững dữ liệu.",
  });
  const examples = await service.listSenseExamples(userA, sense.id);
  if (!examples.some((item) => item.id === example.id)) throw new Error("SenseExample list did not return the persisted example.");
  await service.updateSenseExample(userA, example.id, { sentence: "Updated integration example." });
  const updatedExample = await prisma.senseExample.findUnique({ where: { id: example.id } });
  if (updatedExample?.sentence !== "Updated integration example.") throw new Error("SenseExample update was not persisted.");

  const senses = await service.listSenseNodes(userA, profile.id);
  if (!senses.some((item) => item.id === sense.id)) throw new Error("SenseNode list did not return the persisted sense.");
  await service.updateSenseNode(userA, sense.id, { vietnameseMeaning: "sự tích hợp hệ thống" });
  const updatedSense = await prisma.senseNode.findUnique({ where: { id: sense.id } });
  if (updatedSense?.vietnameseMeaning !== "sự tích hợp hệ thống") throw new Error("SenseNode update was not persisted.");

  await expectError(() => service.getWordProfile(userB, profile.id), ForbiddenException, "cross-user WordProfile read");
  await expectError(() => service.getSenseNode(userB, sense.id), ForbiddenException, "cross-user SenseNode read");
  await expectError(() => service.listSenseExamples(userB, sense.id), ForbiddenException, "cross-user SenseExample read");
  await expectError(() => service.createSenseNode(userB, {
    wordProfileId: profile.id, partOfSpeech: "NOUN", vietnameseMeaning: "unauthorized",
  }), ForbiddenException, "cross-user child creation");
  await expectError(() => service.getWordProfile(userA, randomUUID()), NotFoundException, "missing WordProfile");

  const adminProfiles = await service.listWordProfiles(admin);
  if (!adminProfiles.some((item) => item.id === profile.id)) throw new Error("ADMIN could not list a USER's WordProfile.");

  await service.deleteSenseExample(userA, example.id);
  if (await prisma.senseExample.count({ where: { id: example.id } }) !== 0) throw new Error("SenseExample deletion was not persisted.");
  await service.deleteWordProfile(userA, profile.id);
  if (await prisma.senseNode.count({ where: { id: sense.id } }) !== 0) throw new Error("WordProfile deletion did not cascade to SenseNode.");
  if (await prisma.senseExample.count({ where: { senseNodeId: sense.id } }) !== 0) throw new Error("WordProfile deletion did not cascade to SenseExample.");

  console.log("Phase 2.1 PostgreSQL-backed DomainService CRUD, persistence, validation conflicts, ownership, ADMIN scope, not-found behavior, and cascades verified.");
} finally {
  await prisma.user.deleteMany({ where: { id: { in: [userAId, userBId] } } });
  await prisma.$disconnect();
}
