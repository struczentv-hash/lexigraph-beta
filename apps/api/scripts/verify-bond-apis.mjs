import { randomUUID } from "node:crypto";
import { BadRequestException, ConflictException, ForbiddenException } from "@nestjs/common";
import { BondService } from "../dist/domain/bond.service.js";
import { PrismaService } from "../dist/prisma/prisma.service.js";

const prisma = new PrismaService();
const bonds = new BondService(prisma);
const userAId = randomUUID();
const userBId = randomUUID();
const usernameA = `bond-ci-a-${userAId}`;
const usernameB = `bond-ci-b-${userBId}`;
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
  await createUser(userAId, usernameA);
  await createUser(userBId, usernameB);
  const userA = actor(userAId);
  const userB = actor(userBId);
  const admin = actor(randomUUID(), "ADMIN");

  const [profileA, profileB, phraseProfile, foreignProfile] = await Promise.all([
    prisma.wordProfile.create({ data: { userId: userAId, headword: "bond-root", lexicalType: "WORD" } }),
    prisma.wordProfile.create({ data: { userId: userAId, headword: "bond-derived", lexicalType: "WORD" } }),
    prisma.wordProfile.create({ data: { userId: userAId, headword: "bond phrase", lexicalType: "PHRASE" } }),
    prisma.wordProfile.create({ data: { userId: userBId, headword: "foreign-word", lexicalType: "WORD" } }),
  ]);
  const wordform = await bonds.createWordformBond(userA, {
    wordProfileAId: profileA.id, wordProfileBId: profileB.id, level: 3, evidence: "CI verified derivational relationship",
  });
  if (wordform.level !== 3) throw new Error("WordformBond create did not persist its level.");
  const listedWordforms = await bonds.listWordformBonds(userA, undefined, profileA.id);
  if (!listedWordforms.some((item) => item.id === wordform.id)) throw new Error("WordformBond list omitted the saved record.");
  await bonds.updateWordformBond(userA, wordform.id, { level: 2, evidence: "Updated verified root evidence" });
  if ((await prisma.wordformBond.findUnique({ where: { id: wordform.id } }))?.level !== 2) throw new Error("WordformBond update was not persisted.");
  await expectError(() => bonds.createWordformBond(userA, {
    wordProfileAId: profileB.id, wordProfileBId: profileA.id, level: 3, evidence: "reversed pair",
  }), ConflictException, "reversed WordformBond pair");
  await expectError(() => bonds.createWordformBond(userA, {
    wordProfileAId: profileA.id, wordProfileBId: phraseProfile.id, level: 3, evidence: "phrase endpoint",
  }), BadRequestException, "PHRASE WordformBond endpoint");
  await expectError(() => bonds.createWordformBond(userA, {
    wordProfileAId: profileA.id, wordProfileBId: foreignProfile.id, level: 3, evidence: "cross-user",
  }), ForbiddenException, "cross-user WordformBond endpoint");
  const adminWordforms = await bonds.listWordformBonds(admin);
  if (!adminWordforms.some((item) => item.id === wordform.id)) throw new Error("ADMIN could not list WordformBonds.");

  const senseA = await prisma.senseNode.create({ data: { wordProfileId: profileA.id, partOfSpeech: "NOUN", vietnameseMeaning: "nghĩa A" } });
  const senseB = await prisma.senseNode.create({ data: { wordProfileId: profileB.id, partOfSpeech: "NOUN", vietnameseMeaning: "nghĩa B" } });
  const foreignSense = await prisma.senseNode.create({ data: { wordProfileId: foreignProfile.id, partOfSpeech: "NOUN", vietnameseMeaning: "foreign meaning" } });
  const meaning = await bonds.createMeaningBond(userA, {
    senseNodeAId: senseA.id, senseNodeBId: senseB.id, type: "SIMILARITY", strength: 76,
    antonymMode: null, directionalAttributes: [{ dimension: "SPECIFICITY", relation: "A_LESS_THAN_B" }],
  });
  if (meaning.strength !== 76) throw new Error("MeaningBond create did not persist Similarity Strength.");
  const listedMeanings = await bonds.listMeaningBonds(userA, undefined, senseA.id);
  if (!listedMeanings.some((item) => item.id === meaning.id)) throw new Error("MeaningBond list omitted the saved record.");
  await bonds.updateMeaningBond(userA, meaning.id, {
    type: "ANTONYM", strength: 0, antonymMode: "GRADABLE",
    directionalAttributes: [{ dimension: "SPECIFICITY", relation: "A_GREATER_THAN_B" }],
  });
  const updatedMeaning = await prisma.meaningBond.findUnique({ where: { id: meaning.id } });
  if (updatedMeaning?.type !== "ANTONYM" || updatedMeaning.strength !== 0 || updatedMeaning.antonymMode !== "GRADABLE") {
    throw new Error("MeaningBond update did not persist the approved Antonym state.");
  }
  await bonds.updateMeaningBond(userA, meaning.id, { directionalAttributes: null });
  if ((await prisma.meaningBond.findUnique({ where: { id: meaning.id } }))?.directionalAttributes !== null) {
    throw new Error("MeaningBond directionalAttributes could not be cleared.");
  }
  await expectError(() => bonds.createMeaningBond(userA, {
    senseNodeAId: senseA.id, senseNodeBId: senseB.id, type: "SIMILARITY", strength: 40,
    antonymMode: null, directionalAttributes: null,
  }), ConflictException, "second active MeaningBond for same unordered pair");
  await expectError(() => bonds.createMeaningBond(userA, {
    senseNodeAId: senseA.id, senseNodeBId: foreignSense.id, type: "SIMILARITY", strength: 40,
    antonymMode: null, directionalAttributes: null,
  }), ForbiddenException, "cross-user MeaningBond endpoint");
  await expectError(() => bonds.createMeaningBond(userA, {
    senseNodeAId: senseA.id, senseNodeBId: senseA.id, type: "SIMILARITY", strength: 40,
    antonymMode: null, directionalAttributes: null,
  }), BadRequestException, "MeaningBond self-link");
  const adminMeanings = await bonds.listMeaningBonds(admin);
  if (!adminMeanings.some((item) => item.id === meaning.id)) throw new Error("ADMIN could not list MeaningBonds.");

  await bonds.deleteMeaningBond(userA, meaning.id);
  await bonds.deleteWordformBond(userA, wordform.id);
  if (await prisma.meaningBond.count({ where: { id: meaning.id } }) !== 0) throw new Error("MeaningBond deletion was not persisted.");
  if (await prisma.wordformBond.count({ where: { id: wordform.id } }) !== 0) throw new Error("WordformBond deletion was not persisted.");

  console.log("Phase 2.2 PostgreSQL-backed BondService CRUD, endpoint ownership, Wordform restrictions, unordered-pair uniqueness, Similarity/Antonym invariants, ADMIN scope, and deletion verified.");
} finally {
  await prisma.user.deleteMany({ where: { id: { in: [userAId, userBId] } } });
  await prisma.$disconnect();
}
