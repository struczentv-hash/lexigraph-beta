import { describe, expect, it } from "vitest";
import { parseTsv, parseTsvMatrix, suggestTsvMapping } from "./tsv-import.js";

describe("TSV import parsing", () => {
  it("parses BOM, CRLF and quoted tabs/newlines", () => {
    expect(parseTsvMatrix('\uFEFFword\tpos\tnote\r\n"bank"\tNOUN\t"line one\nline two\tinside"')).toEqual([
      ["word","pos","note"],["bank","NOUN","line one\nline two\tinside"],
    ]);
  });
  it("requires explicit mapping for ambiguous meaning headers", () => {
    const headers = ["word","pos","meaning"];
    const suggested = suggestTsvMapping(headers);
    expect(suggested.word).toBe("word");
    expect(suggested.pos).toBe("pos");
    expect(suggested.vietnameseMeaning).toBeUndefined();
    expect(() => parseTsv("word\tpos\tmeaning\nbank\tNOUN\tngân hàng", suggested)).toThrow(/Map a column/);
  });
  it("validates required Vietnamese meaning and preserves different senses", () => {
    const source = "word\tpos\tvietnameseMeaning\nbank\tNOUN\tngân hàng\nbank\tNOUN\tbờ sông\nrun\tVERB\t";
    const parsed = parseTsv(source, suggestTsvMapping(["word","pos","vietnameseMeaning"]));
    expect(parsed.rows.map(row => row.errors.length)).toEqual([0,0,1]);
    expect(parsed.rows[0].input.vietnameseMeaning).not.toBe(parsed.rows[1].input.vietnameseMeaning);
  });
  it("shares profile-level metadata across senses and rejects conflicts", () => {
    const headers = ["word","pos","vietnameseMeaning","pronunciation","cefrBand"];
    const mapping = suggestTsvMapping(headers);
    const consistentSource = [
      headers.join("\t"),
      ["bank","NOUN","ngân hàng","/bæŋk/","B1"].join("\t"),
      ["bank","VERB","bờ sông","",""].join("\t"),
    ].join("\n");
    const consistent = parseTsv(consistentSource, mapping);
    expect(consistent.rows.every(row => row.errors.length === 0)).toBe(true);
    expect(consistent.rows[1].input.pronunciation).toBe("/bæŋk/");
    const conflictingSource = [
      headers.join("\t"),
      ["bank","NOUN","ngân hàng","/bæŋk/","B1"].join("\t"),
      ["bank","VERB","bờ sông","/baŋk/","B2"].join("\t"),
    ].join("\n");
    const conflicting = parseTsv(conflictingSource, mapping);
    expect(conflicting.rows.every(row => row.errors.some(error => error.includes("consistent pronunciation")))).toBe(true);
  });
  it("rejects mapping one source column to multiple fields", () => {
    const headers = ["word","pos","vietnameseMeaning"];
    expect(() => parseTsv("word\tpos\tvietnameseMeaning\nbank\tNOUN\tngân hàng", {
      word: "word", pos: "pos", vietnameseMeaning: "vietnameseMeaning", definition: "vietnameseMeaning",
    })).toThrow(/only one field/);
  });
  it("rejects unterminated quotes and oversized files", () => {
    expect(() => parseTsvMatrix('word\tpos\n"bank\tNOUN')).toThrow(/unterminated/);
    expect(() => parseTsv("x".repeat(1_000_001), {})).toThrow(/1 MB/);
  });
});
