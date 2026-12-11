import { randomUUID } from "node:crypto";
import { BadRequestException, ForbiddenException, NotFoundException } from "@nestjs/common";
import { CalibrationService } from "../dist/ai/calibration.service.js";
import { PrismaService } from "../dist/prisma/prisma.service.js";
const prisma = new PrismaService(); const service = new CalibrationService(prisma);
const actor = (id, role = "USER") => ({ id, username: `calibration-ci-${id}`, role, sessionId: randomUUID() });
const expectError = async (operation, ErrorType, label) => {
  try { await operation(); } catch (error) { if (error instanceof ErrorType) return; throw new Error(`${label}: expected ${ErrorType.name}, received ${error?.constructor?.name ?? typeof error}`); }
  throw new Error(`${label}: expected ${ErrorType.name} but operation succeeded`);
};
try {
  await prisma.$connect(); const admin = actor(randomUUID(), "ADMIN"); const user = actor(randomUUID());
  const before = await service.list();
  if (before.length !== 60) throw new Error(`Expected 60 seeded shared examples, received ${before.length}.`);
  const counts = [1,2,3,4].map(round => before.filter(item => item.round === round).length);
  if (counts.join(",") !== "20,14,14,12") throw new Error(`Unexpected round distribution: ${counts.join(",")}.`);
  if (before.some(item => item.score < 0 || item.score > 100)) throw new Error("A calibration score is outside 0–100.");
  await expectError(() => service.create(user, { leftItem: "a", rightItem: "b", score: 50 }), ForbiddenException, "USER write protection");
  await expectError(() => service.create(admin, { leftItem: "a", rightItem: "b", score: 101 }), BadRequestException, "score validation");
  const created = await service.create(admin, { leftItem: "Temporary", rightItem: "Example", score: 25, round: 5 });
  const updated = await service.update(admin, created.id, { score: 30 }); if (updated.score !== 30) throw new Error("ADMIN update failed.");
  await service.delete(admin, created.id); await expectError(() => service.get(created.id), NotFoundException, "deleted record lookup");
  if ((await service.list()).length !== 60) throw new Error("Global calibration seed count changed after CRUD verification.");
  console.log("Phase 2.4.1 verified: 60 global examples, round distribution, shared reads, ADMIN-only CRUD, and score validation.");
} finally { await prisma.$disconnect(); }
