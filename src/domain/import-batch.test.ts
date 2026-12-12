import { describe, expect, it } from "vitest";
import {
  buildIncomingItems,
  createDraftItem,
  getPendingImportSubmission,
  splitExampleLines,
  validateDraftItems,
} from "./import-batch.js";

function validItem(itemKey = "item-a") {
  const item = createDraftItem(itemKey, `${itemKey}-sense-1`);
  item.headword = "bright";
  item.senses[0].vietnameseMeaning = "sáng";
  return item;
}

describe("import batch helpers", () => {
  it("splits LF and CRLF example lines and ignores blank lines", () => {
    expect(splitExampleLines("  First.\r\n\r\nSecond.\n Third. "))
      .toEqual(["First.", "Second.", "Third."]);
  });

  it("rejects whitespace in WORD headwords but permits multi-word PHRASE and IDIOM", () => {
    const word = validItem("word");
    word.headword = "ice cream";
    const phrase = validItem("phrase");
    phrase.headword = "take off";
    phrase.lexicalType = "PHRASE";
    const idiom = validItem("idiom");
    idiom.headword = "spill the beans";
    idiom.lexicalType = "IDIOM";

    expect(validateDraftItems([word, phrase, idiom]))
      .toContainEqual(expect.objectContaining({ itemKey: "word", field: "headword" }));
    expect(validateDraftItems([phrase, idiom])).toEqual([]);
  });

  it("builds one batch with multiple items and multiple senses without dropping fields", () => {
    const first = validItem("first");
    first.senses[0].examplesText = "Example one.\nExample two.";
    first.senses[0].definition = "giving out light";
    const second = validItem("second");
    second.headword = "take off";
    second.lexicalType = "PHRASE";
    const extraSense = {
      ...second.senses[0],
      id: "second-sense-2",
      partOfSpeech: "VERB" as const,
      vietnameseMeaning: "cất cánh",
      examplesText: "",
    };
    second.senses.push(extraSense);

    expect(validateDraftItems([first, second])).toEqual([]);
    expect(buildIncomingItems([first, second])).toEqual([
      {
        itemKey: "first", headword: "bright", lexicalType: "WORD",
        senses: [{
          partOfSpeech: "NOUN", vietnameseMeaning: "sáng",
          definition: "giving out light",
          examples: [{ sentence: "Example one." }, { sentence: "Example two." }],
        }],
      },
      {
        itemKey: "second", headword: "take off", lexicalType: "PHRASE",
        senses: [
          { partOfSpeech: "NOUN", vietnameseMeaning: "sáng", examples: [] },
          { partOfSpeech: "VERB", vietnameseMeaning: "cất cánh", examples: [] },
        ],
      },
    ]);
  });

  it("reports errors per item and sense while retaining valid neighboring items", () => {
    const valid = validItem("valid");
    const invalid = validItem("invalid");
    invalid.headword = "two words";
    invalid.senses[0].vietnameseMeaning = "";
    const issues = validateDraftItems([valid, invalid]);

    expect(issues).toEqual(expect.arrayContaining([
      expect.objectContaining({ itemKey: "invalid", field: "headword" }),
      expect.objectContaining({ itemKey: "invalid", senseId: "invalid-sense-1", field: "vietnameseMeaning" }),
    ]));
    expect(issues.every((issue) => issue.itemKey !== "valid")).toBe(true);
  });

  it("enforces item, sense, and example limits", () => {
    const item = validItem();
    item.senses = Array.from({ length: 51 }, (_, index) => ({
      ...item.senses[0], id: `sense-${index}`,
    }));
    item.senses[0].examplesText = Array.from({ length: 31 }, (_, index) => `Example ${index}`).join("\n");
    const issues = validateDraftItems([item]);
    expect(issues).toEqual(expect.arrayContaining([
      expect.objectContaining({ field: "senses" }),
      expect.objectContaining({ field: "examplesText" }),
    ]));
  });
});


describe("getPendingImportSubmission", () => {
  it("reuses the key for an identical retry and creates a new key when the batch changes", () => {
    const first = getPendingImportSubmission(null, '{"incomingItems":[]}', () => "key-1");
    const retry = getPendingImportSubmission(first, '{"incomingItems":[]}', () => "key-2");
    const changed = getPendingImportSubmission(retry, '{"incomingItems":[{"itemKey":"new"}]}', () => "key-3");

    expect(retry).toBe(first);
    expect(changed).toEqual({ key: "key-3", payload: '{"incomingItems":[{"itemKey":"new"}]}' });
  });
});
