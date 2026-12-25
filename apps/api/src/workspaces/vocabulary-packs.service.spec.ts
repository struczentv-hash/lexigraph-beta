import { describe, expect, it, vi } from "vitest";
import type { AuthenticatedUser } from "../auth/auth.guard.js";
import { VOCABULARY_PACKS } from "./vocabulary-packs.catalog.js";
import { VocabularyPacksService } from "./vocabulary-packs.service.js";

describe("VocabularyPacksService — Lexigraph 2.0-F/G acceptance", () => {
  const user = { id: "11111111-1111-4111-8111-111111111111", username: "tester", role: "USER" } as AuthenticatedUser;

  it("publishes stable, versioned packs with valid required entry data", () => {
    expect(new Set(VOCABULARY_PACKS.map(pack => pack.id)).size).toBe(VOCABULARY_PACKS.length);
    for (const pack of VOCABULARY_PACKS) {
      expect(pack.id).toMatch(/^[a-z0-9-]+$/);
      expect(pack.version).toMatch(/^\\d+\\.\\d+\\.\\d+$/);
      expect(pack.entries.length).toBeGreaterThan(0);
      for (const entry of pack.entries) {
        expect(entry.word.trim()).not.toBe("");
        expect(entry.vietnameseMeaning.trim()).not.toBe("");
        expect(entry.cefrBand).toBe(pack.cefrBand);
        expect(["NOUN", "VERB", "ADJECTIVE", "ADVERB"]).toContain(entry.pos);
      }
    }
  });

  it("returns catalog metadata without copying canonical vocabulary", () => {
    const imports = { preview: vi.fn(), commit: vi.fn() };
    const service = new VocabularyPacksService(imports as never);
    const listed = service.list();
    expect(listed).toHaveLength(VOCABULARY_PACKS.length);
    expect(listed[0]).toHaveProperty("entryCount", VOCABULARY_PACKS[0]!.entries.length);
    expect(listed[0]).not.toHaveProperty("entries");
  });

  it("routes pack acquisition through strict TSV preview and explicit commit", async () => {
    let captured: { filename?: string; tsv: string; mapping: import("./tsv-import.js").ImportMapping; idempotencyKey: string } | undefined;
    const imports = {
      preview: vi.fn(async (_user: AuthenticatedUser, _workspaceId: string, input: { filename?: string; tsv: string; mapping: import("./tsv-import.js").ImportMapping; idempotencyKey: string }) => { captured = input; return { id: "batch-1", status: "PREVIEWED" }; }),
      commit: vi.fn(async (_user: AuthenticatedUser, _batchId: string) => ({ id: "batch-1", status: "COMMITTED" })),
    };
    const service = new VocabularyPacksService(imports as never);
    const preview = await service.preview(user, "workspace-1", VOCABULARY_PACKS[0]!.id, "request-123456");
    expect(preview).toEqual({ id: "batch-1", status: "PREVIEWED" });
    const input = captured!;
    expect(input.filename).toContain(VOCABULARY_PACKS[0]!.id);
    expect(input.mapping).toMatchObject({ word: "word", pos: "pos", vietnameseMeaning: "vietnameseMeaning" });
    expect(input.tsv.split("\\n")).toHaveLength(VOCABULARY_PACKS[0]!.entries.length + 1);
    expect(input.idempotencyKey).toContain(VOCABULARY_PACKS[0]!.version);
    await expect(service.commit(user, "batch-1")).resolves.toEqual({ id: "batch-1", status: "COMMITTED" });
    expect(imports.commit).toHaveBeenCalledWith(user, "batch-1");
  });

  it("rejects unknown packs and malformed idempotency keys before preview", async () => {
    const imports = { preview: vi.fn() };
    const service = new VocabularyPacksService(imports as never);
    expect(() => service.get("not-a-real-pack")).toThrow("Vocabulary Pack not found.");
    await expect(service.preview(user, "workspace-1", VOCABULARY_PACKS[0]!.id, "bad")).rejects.toThrow("idempotencyKey");
    expect(imports.preview).not.toHaveBeenCalled();
  });
});
