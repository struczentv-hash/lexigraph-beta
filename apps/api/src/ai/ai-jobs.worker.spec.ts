import { afterEach, describe, expect, it, vi } from "vitest";
import { AIJobsService } from "./ai-jobs.service.js";
import { AIJobsWorker } from "./ai-jobs.worker.js";
import { GeminiAuthenticationError, GeminiInputTooLargeError } from "./gemini.provider.js";

const env = {
  enabled: process.env.GEMINI_ENABLED,
  freeTier: process.env.GEMINI_FREE_TIER_ONLY,
  key: process.env.GEMINI_API_KEY,
};
afterEach(() => {
  for (const [key, value] of Object.entries({
    GEMINI_ENABLED: env.enabled,
    GEMINI_FREE_TIER_ONLY: env.freeTier,
    GEMINI_API_KEY: env.key,
  })) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

describe("AIJobsWorker queue controls", () => {
  it("does not call Gemini for the next job while the shared quota cooldown is active", async () => {
    process.env.GEMINI_ENABLED = "true";
    process.env.GEMINI_FREE_TIER_ONLY = "true";
    process.env.GEMINI_API_KEY = "test-key";
    const prisma = {
      aIQueueControl: {
        upsert: vi.fn().mockResolvedValue({
          pauseReason: "quota",
          pausedUntil: new Date(Date.now() + 60_000),
          quotaPauseCount: 1,
        }),
        update: vi.fn(),
      },
      aIJob: { updateMany: vi.fn() },
      $queryRaw: vi.fn(),
      $transaction: vi.fn(),
    } as any;
    prisma.$transaction.mockImplementation((callback: (tx: typeof prisma) => unknown) => callback(prisma));
    const jobs = new AIJobsService(prisma);
    const gemini = { isEnabled: () => true, generateJson: vi.fn() };
    const worker = new AIJobsWorker(jobs, {} as never, gemini as never, {} as never);
    (worker as any).stopped = true;

    await (worker as any).tick();

    expect(prisma.$queryRaw).not.toHaveBeenCalled();
    expect(gemini.generateJson).not.toHaveBeenCalled();
  });


  it.each([
    [400, "invalid-key"],
    [400, "precondition"],
    [404, "model-not-found"],
  ] as const)("keeps jobs pending and pauses the queue for configuration error HTTP %s", async (status, reason) => {
    const jobs = {
      failPermanently: vi.fn(),
      deferForQuota: vi.fn(),
      pauseForConfiguration: vi.fn().mockResolvedValue(undefined),
      retryOrFail: vi.fn(),
      complete: vi.fn(),
    };
    const proposals = { findForJob: vi.fn().mockResolvedValue(null) };
    const gemini = {
      isEnabled: () => true,
      generateJson: vi.fn().mockRejectedValue(new GeminiAuthenticationError(status, reason)),
    };
    const worker = new AIJobsWorker(jobs as never, proposals as never, gemini as never, {} as never);
    const input = {
      incomingItems: [{ itemKey: "i1", headword: "test", lexicalType: "WORD", senses: [{ partOfSpeech: "NOUN", vietnameseMeaning: "thử nghiệm" }] }],
      existingGraph: { profiles: [], meaningBonds: [], wordformBonds: [], clusters: [] },
      calibrationExamples: [],
      schemaVersion: "1.1",
    };
    (worker as any).buildInput = vi.fn().mockResolvedValue(input);
    const job = { id: "job-config", userId: "user-1", jobType: "ANALYZE_IMPORT", payload: {}, leaseToken: "lease-config" };

    await (worker as any).process(job);

    expect(jobs.pauseForConfiguration).toHaveBeenCalledWith("job-config", "lease-config", expect.stringContaining("queue is paused"));
    expect(jobs.failPermanently).not.toHaveBeenCalled();
    expect(jobs.retryOrFail).not.toHaveBeenCalled();
    expect(jobs.deferForQuota).not.toHaveBeenCalled();
  });

  it("sends a bounded graph slice to Gemini but retains the full graph for backend validation", async () => {
    const jobs = { complete: vi.fn().mockResolvedValue(undefined) };
    const proposals = {
      findForJob: vi.fn().mockResolvedValue(null),
      processBatchAnalysis: vi.fn().mockResolvedValue({ status: "ACTIVATED" }),
    };
    const gemini = { generateJson: vi.fn().mockResolvedValue({ result: true }) };
    const worker = new AIJobsWorker(jobs as never, proposals as never, gemini as never, {} as never);
    const incomingItems = [{
      itemKey: "i1", headword: "serendipity", lexicalType: "WORD",
      senses: [{ partOfSpeech: "NOUN", vietnameseMeaning: "sự tình cờ may mắn" }],
    }];
    const profiles = Array.from({ length: 500 }, (_, index) => ({
      id: `profile-${index}`,
      headword: index === 499 ? "serendipity" : `unrelatedword${index}`,
      lexicalType: "WORD",
      senses: [{ id: `sense-${index}`, partOfSpeech: "NOUN", vietnameseMeaning: index === 499 ? "sự tình cờ may mắn" : "unrelated definition ".repeat(40) }],
    }));
    const fullInput = {
      schemaVersion: "1.1", incomingItems, calibrationExamples: [],
      existingGraph: { profiles, meaningBonds: [], wordformBonds: [], clusters: [] },
    };
    (worker as any).buildInput = vi.fn().mockResolvedValue(fullInput);

    await (worker as any).process({
      id: "job-graph", userId: "user-1", jobType: "ANALYZE_IMPORT", payload: {}, leaseToken: "lease-graph",
    });

    const prompt = gemini.generateJson.mock.calls[0][0] as string;
    expect(prompt).toContain("profile-499");
    expect(prompt).not.toContain("profile-0");
    expect(proposals.processBatchAnalysis).toHaveBeenCalledWith(
      "user-1", "job-graph", "lease-graph", fullInput, { result: true, clusterOperations: [] },
      expect.objectContaining({ isPartial: true }),
    );
  });

  it("suppresses cluster operations when Gemini received a partial graph context", async () => {
    const jobs = { complete: vi.fn().mockResolvedValue(undefined) };
    const proposals = {
      findForJob: vi.fn().mockResolvedValue(null),
      processBatchAnalysis: vi.fn().mockResolvedValue({ status: "ACTIVATED" }),
    };
    const gemini = { generateJson: vi.fn().mockResolvedValue({ clusterOperations: [{ kind: "MERGE" }] }) };
    const worker = new AIJobsWorker(jobs as never, proposals as never, gemini as never, {} as never);
    (worker as any).buildInput = vi.fn().mockResolvedValue({
      schemaVersion: "1.1",
      incomingItems: [{ itemKey: "i1", headword: "serendipity", lexicalType: "WORD", senses: [{ partOfSpeech: "NOUN", vietnameseMeaning: "sự tình cờ may mắn" }] }],
      existingGraph: {
        profiles: Array.from({ length: 500 }, (_, index) => ({
          id: `profile-${index}`, headword: index === 499 ? "serendipity" : `unrelatedword${index}`,
          lexicalType: "WORD", senses: [{ id: `sense-${index}`, partOfSpeech: "NOUN", vietnameseMeaning: "nghĩa ".repeat(100) }],
        })),
        meaningBonds: [], wordformBonds: [], clusters: [],
      },
      calibrationExamples: [],
    });

    await (worker as any).process({
      id: "job-partial-clusters", userId: "user-1", jobType: "ANALYZE_IMPORT", payload: {}, leaseToken: "lease-partial",
    });

    expect(proposals.processBatchAnalysis.mock.calls[0][4]).toEqual({ clusterOperations: [] });
  });

  it("fails an oversized job without pausing or consuming the rest of the queue", async () => {
    const jobs = {
      failPermanently: vi.fn().mockResolvedValue(undefined),
      deferForQuota: vi.fn(),
      pauseForConfiguration: vi.fn(),
      retryOrFail: vi.fn(),
      complete: vi.fn(),
    };
    const proposals = { findForJob: vi.fn().mockResolvedValue(null) };
    const gemini = {
      isEnabled: () => true,
      generateJson: vi.fn().mockRejectedValue(new GeminiInputTooLargeError(100_001, 100_000)),
    };
    const worker = new AIJobsWorker(jobs as never, proposals as never, gemini as never, {} as never);
    (worker as any).buildInput = vi.fn().mockResolvedValue({
      schemaVersion: "1.1",
      incomingItems: [{
        itemKey: "large-item", headword: "large", lexicalType: "WORD",
        senses: [{ partOfSpeech: "NOUN", vietnameseMeaning: "nội dung lớn" }],
      }],
      existingGraph: { profiles: [], meaningBonds: [], wordformBonds: [], clusters: [] },
      calibrationExamples: [],
    });
    const job = {
      id: "job-large",
      userId: "user-1",
      jobType: "ANALYZE_IMPORT",
      payload: { incomingItems: [] },
      leaseToken: "lease-large",
    };

    await (worker as any).process(job);

    expect(jobs.failPermanently).toHaveBeenCalledWith(
      "job-large",
      "lease-large",
      expect.stringContaining("Reduce the incoming batch size"),
    );
    expect(jobs.deferForQuota).not.toHaveBeenCalled();
    expect(jobs.pauseForConfiguration).not.toHaveBeenCalled();
    expect(jobs.retryOrFail).not.toHaveBeenCalled();
  });
});
