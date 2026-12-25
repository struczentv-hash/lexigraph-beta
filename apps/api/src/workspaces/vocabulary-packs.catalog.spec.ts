import { describe, expect, it } from "vitest";
import { VOCABULARY_PACKS } from "./vocabulary-packs.catalog.js";

describe("Lexigraph 2.0-F pack catalog contract", () => {
  it("contains no duplicate word/POS/meaning rows inside a published version", () => {
    for (const pack of VOCABULARY_PACKS) {
      const keys = pack.entries.map(entry => [entry.word.toLocaleLowerCase(), entry.pos, entry.vietnameseMeaning.normalize("NFC")].join("\\u0000"));
      expect(new Set(keys).size).toBe(keys.length);
    }
  });
});
