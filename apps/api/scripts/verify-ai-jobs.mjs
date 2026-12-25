import { randomUUID } from "node:crypto";
import { ConflictException, ForbiddenException } from "@nestjs/common";
import { AIJobsService } from "../dist/ai/ai-jobs.service.js";
import { PrismaService } from "../dist/prisma/prisma.service.js";
const prisma = new PrismaService(); const service = new AIJobsService(prisma);
const actor = (id, role = "USER") => ({ id, username: `queue-ci-${id}`, role, sessionId: randomUUID() });
const expectError = async (operation, ErrorType, label) => {
  try { await operation(); } catch (error) { if (error instanceof ErrorType) return; throw new Error(`${label}: expected ${ErrorType.name}, received ${error?.constructor?.name ?? typeof error}`); }
  throw new Error(`${label}: expected ${ErrorType.name} but operation succeeded`);
};
const userAId=randomUUID(), userBId=randomUUID();
const createUser = async (id, username) => {
  const workspaceId = randomUUID();
  await prisma.$transaction(async (tx) => {
    await tx.user.create({ data: { id, username, passwordHash: "ci-only", defaultWorkspaceId: workspaceId } });
    await tx.workspace.create({ data: { id: workspaceId, userId: id, name: "CI Workspace" } });
  });
};
try {
  await prisma.$connect();
  await createUser(userAId, `queue-ci-a-${userAId}`);
  await createUser(userBId, `queue-ci-b-${userBId}`);
  const userA=actor(userAId), userB=actor(userBId), admin=actor(randomUUID(),"ADMIN");
  const input={jobType:"ANALYZE_IMPORT",payload:{items:["alpha","beta"]},idempotencyKey:"ci-idempotency"};
  const first=await service.enqueue(userA,input), duplicate=await service.enqueue(userA,input);
  if(first.id!==duplicate.id) throw new Error("Idempotent enqueue created a duplicate job.");
  await expectError(()=>service.enqueue(userA,{...input,payload:{items:["different"]}}),ConflictException,"idempotency payload conflict");
  const second=await service.enqueue(userB,{...input,idempotencyKey:"other-user-key"});
  await prisma.aIJob.update({where:{id:second.id},data:{availableAt:new Date(Date.now()+60*60_000)}});
  await expectError(()=>service.get(userB,first.id),ForbiddenException,"cross-user job access");
  const userJobs=await service.list(userA);
  if(userJobs.length!==1||userJobs[0].id!==first.id) throw new Error("USER queue visibility is not scoped.");
  const adminJobs=await service.list(admin);
  if(!adminJobs.some(job=>job.id===first.id)||!adminJobs.some(job=>job.id===second.id)) throw new Error("ADMIN could not inspect jobs across users.");
  const third=await service.enqueue(userA,{...input,idempotencyKey:"ci-concurrent-claim"});
  const claims=await Promise.all([service.claimNext(),service.claimNext()]);
  if(claims.some(job=>!job||job.status!=="PROCESSING"||!job.leaseToken)||claims[0].id===claims[1].id) throw new Error("Concurrent claims did not reserve distinct jobs.");
  const claimed=claims.find(job=>job.id===first.id);
  const otherClaim=claims.find(job=>job.id===third.id);
  if(!claimed||!otherClaim) throw new Error("The expected due jobs were not claimed.");
  await prisma.aIJob.update({where:{id:claimed.id},data:{startedAt:new Date(Date.now()-6*60_000)}});
  const reclaimed=await service.claimNext();
  if(!reclaimed||reclaimed.id!==first.id||reclaimed.leaseToken===claimed.leaseToken) throw new Error("Expired lease was not safely reclaimed.");
  await expectError(()=>service.complete(first.id,claimed.leaseToken),ConflictException,"stale lease fencing");
  const completed=await service.complete(first.id,reclaimed.leaseToken);
  if(completed.status!=="COMPLETED") throw new Error("Job completion failed.");
  await service.complete(third.id,otherClaim.leaseToken);
  console.log("Phase 2.4.2 verified: per-user idempotency, conflict detection, ownership visibility, atomic claiming, stale lease recovery, and stale-worker fencing.");
} finally {
  await prisma.user.deleteMany({where:{id:{in:[userAId,userBId]}}});
  await prisma.$disconnect();
}
