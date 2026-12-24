import { Injectable, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";
import { AIJobsService } from "./ai-jobs.service.js";
import { AIProposalsService } from "./ai-proposals.service.js";
import { ANALYSIS_SCHEMA_VERSION, buildBatchAnalysisPrompt, BATCH_ANALYSIS_RESPONSE_SCHEMA, type BatchAnalysisInput, type IncomingSenseInput, type IncomingWordInput } from "./analysis.contracts.js";
import { selectRelevantGraphContext } from "./graph-context.js";
import {
  GeminiAuthenticationError,
  GeminiPermanentError,
  GeminiProvider,
  GeminiQuotaError,
} from "./gemini.provider.js";

@Injectable()
export class AIJobsWorker implements OnModuleInit, OnModuleDestroy {
  private timer: NodeJS.Timeout | undefined;
  private stopped = false;
  private running = false;
  private inFlight?: Promise<void>;
  constructor(private readonly jobs: AIJobsService, private readonly proposals: AIProposalsService, private readonly gemini: GeminiProvider, private readonly prisma: PrismaService) {}
  onModuleInit() { this.schedule(5_000); }
  async onModuleDestroy() {
    this.stopped = true;
    if (this.timer) clearTimeout(this.timer);
    await this.inFlight;
  }
  private schedule(delay = 5_000) { if (!this.stopped) this.timer = setTimeout(() => void this.tick(), delay); }
  private canRun() { return this.gemini.isEnabled() && process.env.GEMINI_FREE_TIER_ONLY === "true" && Boolean(process.env.GEMINI_API_KEY?.trim()); }
  private async tick() {
    if (this.running || !this.canRun()) { this.schedule(); return; }
    this.running = true;
    const work = (async () => {
      try { const job = await this.jobs.claimNext(); if (job) await this.process(job); }
      catch { /* Keep polling after transient database failures. */ }
      finally { this.running = false; this.schedule(); }
    })();
    this.inFlight = work;
    try { await work; } finally { if (this.inFlight === work) this.inFlight = undefined; }
  }
  private async process(job: NonNullable<Awaited<ReturnType<AIJobsService["claimNext"]>>>) {
    try {
      if (job.jobType !== "ANALYZE_IMPORT") throw new Error("Unsupported AIJob type.");
      const input = await this.buildInput(job.userId, job.payload);
      const existing = await this.proposals.findForJob(job.id);
      if (existing?.status === "ACTIVATED" || existing?.status === "REJECTED") { await this.jobs.complete(job.id, job.leaseToken!); return; }
      let rawResult: unknown;
      if (existing && typeof existing.payload === "object" && existing.payload !== null && "result" in existing.payload) rawResult = (existing.payload as { result?: unknown }).result;
      else {
        const configuredLimit = Number(process.env.GEMINI_MAX_INPUT_TOKENS);
        const maxInputTokens = Number.isSafeInteger(configuredLimit) && configuredLimit > 0 ? configuredLimit : 100_000;
        // Reserve most of the request budget for incoming items and prompt instructions.
        // The complete graph remains in 'input' for authoritative proposal validation.
        const modelGraph = selectRelevantGraphContext(
          input.existingGraph,
          input.incomingItems,
          Math.floor(maxInputTokens * 0.6),
        );
        const modelInput: BatchAnalysisInput = { ...input, existingGraph: modelGraph };
        rawResult = await this.gemini.generateJson<unknown>(buildBatchAnalysisPrompt(modelInput), BATCH_ANALYSIS_RESPONSE_SCHEMA);
        // Cluster operations can be destructive and require a complete cluster/member
        // inventory. Never apply model-suggested cluster edits from a partial graph view.
        if (modelGraph.isPartial && typeof rawResult === "object" && rawResult !== null && !Array.isArray(rawResult)) {
          rawResult = { ...(rawResult as Record<string, unknown>), clusterOperations: [] };
        }
      }
      const proposal = await this.proposals.processBatchAnalysis(job.userId, job.id, job.leaseToken!, input, rawResult);
      if (proposal.status !== "ACTIVATED" && proposal.status !== "REJECTED") throw new Error("AIProposal did not reach a terminal lifecycle state.");
      await this.jobs.complete(job.id, job.leaseToken!);
    } catch (error) {
      const message = error instanceof Error ? error.message : "AIJob processing failed.";
      try {
        if (error instanceof GeminiQuotaError) {
          await this.jobs.deferForQuota(job.id, job.leaseToken!, error.retryAfterMs);
        } else if (error instanceof GeminiAuthenticationError) {
          await this.jobs.pauseForConfiguration(job.id, job.leaseToken!, message);
        } else if (error instanceof GeminiPermanentError) {
          await this.jobs.failPermanently(job.id, job.leaseToken!, message);
        } else {
          await this.jobs.retryOrFail(job.id, job.leaseToken!, message);
        }
      } catch { /* Stale leases cannot overwrite current worker state. */ }
    }
  }
  private async buildInput(userId: string, payload: unknown): Promise<BatchAnalysisInput> {
    if (typeof payload !== "object" || payload === null || !("incomingItems" in payload)) throw new Error("ANALYZE_IMPORT payload must contain incomingItems.");
    const items = parseIncomingItems((payload as { incomingItems?: unknown }).incomingItems);
    const profiles = await this.prisma.wordProfile.findMany({ where: { userId }, include: { senses: { include: { examples: true } } }, orderBy: [{ createdAt: "asc" }, { id: "asc" }] });
    const profileIds = profiles.map((p) => p.id);
    const senseIds = profiles.flatMap((p) => p.senses.map((s) => s.id));
    const [meaning, wordform, calibration, clusters] = await Promise.all([
      this.prisma.meaningBond.findMany({ where: { AND: [{ senseNodeAId: { in: senseIds } }, { senseNodeBId: { in: senseIds } }] } }),
      this.prisma.wordformBond.findMany({ where: { AND: [{ wordProfileAId: { in: profileIds } }, { wordProfileBId: { in: profileIds } }] } }),
      this.prisma.calibrationExample.findMany({ orderBy: [{ round: "asc" }, { createdAt: "asc" }] }),
      this.prisma.cluster.findMany({
        where: { userId },
        include: { memberships: { select: { senseNodeId: true } } },
        orderBy: [{ name: "asc" }, { id: "asc" }],
      }),
    ]);
    return {
      schemaVersion: ANALYSIS_SCHEMA_VERSION, incomingItems: items,
      existingGraph: {
        profiles: profiles.map((p) => ({ id: p.id, headword: p.headword, lexicalType: p.lexicalType, senses: p.senses.map((s) => ({
          id: s.id, partOfSpeech: s.partOfSpeech, definition: s.definition, vietnameseMeaning: s.vietnameseMeaning, context: s.context,
          register: s.register, connotation: s.connotation, intensity: s.intensity, examples: s.examples.map((e) => ({ sentence: e.sentence, translation: e.translation })),
        })) })),
        meaningBonds: meaning.map((b) => ({ id: b.id, senseNodeAId: b.senseNodeAId, senseNodeBId: b.senseNodeBId, type: b.type, strength: b.strength, antonymMode: b.antonymMode })),
        wordformBonds: wordform.map((b) => ({ id: b.id, wordProfileAId: b.wordProfileAId, wordProfileBId: b.wordProfileBId, level: b.level, evidence: b.evidence })),
        clusters: clusters.map((cluster) => ({
          id: cluster.id, name: cluster.name, description: cluster.description,
          parentClusterId: cluster.parentClusterId,
          senseNodeIds: cluster.memberships.map((membership) => membership.senseNodeId),
        })),
      },
      calibrationExamples: calibration.map((e) => ({ leftItem: e.leftItem, rightItem: e.rightItem, score: e.score, notes: e.notes })),
    };
  }
}

function parseIncomingItems(value: unknown): IncomingWordInput[] {
  if (!Array.isArray(value) || value.length === 0 || value.length > 100) {
    throw new Error("incomingItems must be an array containing 1–100 lexical items.");
  }
  const lexicalTypes = ["WORD", "PHRASE", "IDIOM"];
  const partsOfSpeech = ["NOUN", "VERB", "ADJECTIVE", "ADVERB", "PRONOUN", "DETERMINER", "PREPOSITION", "CONJUNCTION", "INTERJECTION"];
  const isRecord = (entry: unknown): entry is Record<string, unknown> =>
    typeof entry === "object" && entry !== null && !Array.isArray(entry);
  const requiredText = (entry: unknown, field: string, max: number): string => {
    if (typeof entry !== "string" || !entry.trim() || entry.length > max) throw new Error(`Incoming import ${field} must be a non-empty string of at most ${max} characters.`);
    return entry.trim();
  };
  const optionalText = (entry: unknown, field: string, max: number): string | null | undefined => {
    if (entry === undefined || entry === null) return entry;
    if (typeof entry !== "string" || entry.length > max) throw new Error(`Incoming import ${field} must be text of at most ${max} characters.`);
    return entry;
  };
  return value.map((rawItem, itemIndex) => {
    if (!isRecord(rawItem)) throw new Error(`Incoming item ${itemIndex + 1} must be an object.`);
    const itemKey = requiredText(rawItem.itemKey, "itemKey", 128);
    const headword = requiredText(rawItem.headword, "headword", 200);
    if (!lexicalTypes.includes(rawItem.lexicalType as string)) throw new Error(`Incoming item ${itemKey} has an unsupported lexicalType.`);
    if (!Array.isArray(rawItem.senses) || rawItem.senses.length === 0 || rawItem.senses.length > 50) {
      throw new Error(`Incoming item ${itemKey} must contain 1–50 senses.`);
    }
    const senses: IncomingSenseInput[] = rawItem.senses.map((rawSense, senseIndex) => {
      if (!isRecord(rawSense)) throw new Error(`Sense ${senseIndex + 1} in ${itemKey} must be an object.`);
      if (!partsOfSpeech.includes(rawSense.partOfSpeech as string)) throw new Error(`Sense ${senseIndex + 1} in ${itemKey} has an invalid partOfSpeech.`);
      const examplesRaw = rawSense.examples;
      if (examplesRaw !== undefined && (!Array.isArray(examplesRaw) || examplesRaw.length > 30)) {
        throw new Error(`Sense ${senseIndex + 1} in ${itemKey} has invalid examples.`);
      }
      const examples = (examplesRaw ?? []) as unknown[];
      return {
        partOfSpeech: rawSense.partOfSpeech as IncomingSenseInput["partOfSpeech"],
        vietnameseMeaning: requiredText(rawSense.vietnameseMeaning, "vietnameseMeaning", 2_000),
        definition: optionalText(rawSense.definition, "definition", 5_000),
        context: optionalText(rawSense.context, "context", 2_000),
        register: optionalText(rawSense.register, "register", 200),
        connotation: optionalText(rawSense.connotation, "connotation", 500),
        intensity: optionalText(rawSense.intensity, "intensity", 200),
        examples: examples.map((rawExample, exampleIndex) => {
          if (!isRecord(rawExample)) throw new Error(`Example ${exampleIndex + 1} in ${itemKey} must be an object.`);
          return {
            sentence: requiredText(rawExample.sentence, "example sentence", 2_000),
            translation: optionalText(rawExample.translation, "example translation", 2_000),
          };
        }),
      };
    });
    return {
      itemKey, headword, lexicalType: rawItem.lexicalType as IncomingWordInput["lexicalType"],
      pronunciation: optionalText(rawItem.pronunciation, "pronunciation", 500), senses,
    };
  });
}
