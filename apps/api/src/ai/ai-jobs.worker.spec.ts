import { afterEach, describe, expect, it, vi } from "vitest";
import { AIJobsService } from "./ai-jobs.service.js";
import { AIJobsWorker } from "./ai-jobs.worker.js";
import { GeminiInputTooLargeError } from "./gemini.provider.js";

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
    (worker as any).buildInput = vi.fn().mockResolvedValue({});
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
