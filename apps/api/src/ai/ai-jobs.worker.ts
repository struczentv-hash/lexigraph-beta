import { Injectable, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";
import { AIJobsService } from "./ai-jobs.service.js";
import { AIProposalsService } from "./ai-proposals.service.js";
import { buildBatchAnalysisPrompt, BATCH_ANALYSIS_RESPONSE_SCHEMA, type BatchAnalysisInput, type IncomingWordInput } from "./analysis.contracts.js";
import { GeminiProvider } from "./gemini.provider.js";

@Injectable()
export class AIJobsWorker implements OnModuleInit, OnModuleDestroy {
  private timer: NodeJS.Timeout | undefined;
  private stopped = false;
  private running = false;
  constructor(private readonly jobs: AIJobsService, private readonly proposals: AIProposalsService, private readonly gemini: GeminiProvider, private readonly prisma: PrismaService) {}
  onModuleInit() { this.schedule(5_000); }
  onModuleDestroy() { this.stopped = true; if (this.timer) clearTimeout(this.timer); }
  private schedule(delay = 5_000) { if (!this.stopped) this.timer = setTimeout(() => void this.tick(), delay); }
  private canRun() { return this.gemini.isEnabled() && process.env.GEMINI_FREE_TIER_ONLY === "true" && Boolean(process.env.GEMINI_API_KEY?.trim()); }
  private async tick() {
    if (this.running || !this.canRun()) { this.schedule(); return; }
    this.running = true;
    try { const job = await this.jobs.claimNext(); if (job) await this.process(job); }
    catch { /* Keep polling after transient database failures. */ }
    finally { this.running = false; this.schedule(); }
  }
  private async process(job: NonNullable<Awaited<ReturnType<AIJobsService["claimNext"]>>>) {
    try {
      if (job.jobType !== "ANALYZE_IMPORT") throw new Error("Unsupported AIJob type.");
      const input = await this.buildInput(job.userId, job.payload);
      const existing = await this.proposals.findForJob(job.id);
      if (existing?.status === "ACTIVATED" || existing?.status === "REJECTED") { await this.jobs.complete(job.id, job.leaseToken!); return; }
      let rawResult: unknown;
      if (existing && typeof existing.payload === "object" && existing.payload !== null && "result" in existing.payload) rawResult = (existing.payload as { result?: unknown }).result;
      else rawResult = await this.gemini.generateJson<unknown>(buildBatchAnalysisPrompt(input), BATCH_ANALYSIS_RESPONSE_SCHEMA);
      const proposal = await this.proposals.processBatchAnalysis(job.userId, job.id, job.leaseToken!, input, rawResult);
      if (proposal.status !== "ACTIVATED" && proposal.status !== "REJECTED") throw new Error("AIProposal did not reach a terminal lifecycle state.");
      await this.jobs.complete(job.id, job.leaseToken!);
    } catch (error) {
      const message = error instanceof Error ? error.message : "AIJob processing failed.";
      try { await this.jobs.retryOrFail(job.id, job.leaseToken!, message); } catch { /* Stale leases cannot overwrite current worker state. */ }
    }
  }
  private async buildInput(userId: string, payload: unknown): Promise<BatchAnalysisInput> {
    if (typeof payload !== "object" || payload === null || !("incomingItems" in payload)) throw new Error("ANALYZE_IMPORT payload must contain incomingItems.");
    const items = (payload as { incomingItems?: unknown }).incomingItems;
    if (!Array.isArray(items) || items.length === 0) throw new Error("incomingItems must be a non-empty array.");
    const profiles = await this.prisma.wordProfile.findMany({ where: { userId }, include: { senses: { include: { examples: true } } }, orderBy: [{ createdAt: "asc" }, { id: "asc" }] });
    const profileIds = profiles.map((p) => p.id);
    const senseIds = profiles.flatMap((p) => p.senses.map((s) => s.id));
    const [meaning, wordform, calibration] = await Promise.all([
      this.prisma.meaningBond.findMany({ where: { AND: [{ senseNodeAId: { in: senseIds } }, { senseNodeBId: { in: senseIds } }] } }),
      this.prisma.wordformBond.findMany({ where: { AND: [{ wordProfileAId: { in: profileIds } }, { wordProfileBId: { in: profileIds } }] } }),
      this.prisma.calibrationExample.findMany({ orderBy: [{ round: "asc" }, { createdAt: "asc" }] }),
    ]);
    return {
      schemaVersion: "1.0", incomingItems: items as IncomingWordInput[],
      existingGraph: {
        profiles: profiles.map((p) => ({ id: p.id, headword: p.headword, lexicalType: p.lexicalType, senses: p.senses.map((s) => ({
          id: s.id, partOfSpeech: s.partOfSpeech, definition: s.definition, vietnameseMeaning: s.vietnameseMeaning, context: s.context,
          register: s.register, connotation: s.connotation, intensity: s.intensity, examples: s.examples.map((e) => ({ sentence: e.sentence, translation: e.translation })),
        })) })),
        meaningBonds: meaning.map((b) => ({ id: b.id, senseNodeAId: b.senseNodeAId, senseNodeBId: b.senseNodeBId, type: b.type, strength: b.strength, antonymMode: b.antonymMode })),
        wordformBonds: wordform.map((b) => ({ id: b.id, wordProfileAId: b.wordProfileAId, wordProfileBId: b.wordProfileBId, level: b.level, evidence: b.evidence })),
      },
      calibrationExamples: calibration.map((e) => ({ leftItem: e.leftItem, rightItem: e.rightItem, score: e.score, notes: e.notes })),
    };
  }
}
