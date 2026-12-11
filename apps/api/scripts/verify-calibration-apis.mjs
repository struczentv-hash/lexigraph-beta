import { randomUUID } from "node:crypto";
import { BadRequestException, ForbiddenException, NotFoundException } from "@nestjs/common";
import { CalibrationService } from "../dist/ai/calibration.service.js";
import { PrismaService } from "../dist/prisma/prisma.service.js";

const prisma = new PrismaService();
const service = new CalibrationService(prisma);
const userAId = randomUUID();
const userBId = randomUUID();
const actor = (id, role = "USER") => ({ id, username: `calibration-ci-${id}`, role, sessionId: randomUUID() });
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
  await prisma.user.createMany({ data: [
    { id: userAId, username: `calibration-ci-a-${userAId}`, passwordHash: "ci-only-hash" },
    { id: userBId, username: `calibration-ci-b-${userBId}`, passwordHash: "ci-only-hash" },
  ] });
  const userA = actor(userAId);
  const userB = actor(userBId);
  const admin = actor(randomUUID(), "ADMIN");

  const created = await service.create(userA, {
    leftItem: "Angry", rightItem: "Furious", score: 91, round: 1,
    notes: "Round 1 calibration",
  });
  if (created.userId !== userAId || created.score !== 91) throw new Error("CalibrationExample create failed.");
  await expectError(() => service.create(userA, {
    leftItem: "a", rightItem: "b", score: 101,
  }), BadRequestException, "score validation");
  await expectError(() => service.get(userB, created.id), ForbiddenException, "cross-user read");
  await expectError(() => service.list(userB, userAId), ForbiddenException, "cross-user list");
  const adminRead = await service.get(admin, created.id);
  if (adminRead.id !== created.id) throw new Error("ADMIN could not read another user's CalibrationExample.");

  const updated = await service.update(userA, created.id, { score: 85, notes: "Updated score" });
  if (updated.score !== 85 || updated.notes !== "Updated score") throw new Error("CalibrationExample update failed.");
  const listed = await service.list(userA);
  if (listed.length !== 1 || listed[0].id !== created.id) throw new Error("CalibrationExample list failed.");
  await service.delete(userA, created.id);
  await expectError(() => service.get(userA, created.id), NotFoundException, "deleted record lookup");
  console.log("Phase 2.4 CalibrationExample PostgreSQL CRUD, score validation, USER ownership isolation, and ADMIN access verified.");
} finally {
  await prisma.user.deleteMany({ where: { id: { in: [userAId, userBId] } } });
  await prisma.$disconnect();
}
