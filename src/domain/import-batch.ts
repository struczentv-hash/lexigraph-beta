export const LEXICAL_TYPES = ["WORD", "PHRASE", "IDIOM"] as const;
export type LexicalType = typeof LEXICAL_TYPES[number];

export const PARTS_OF_SPEECH = [
  "NOUN", "VERB", "ADJECTIVE", "ADVERB", "PRONOUN",
  "DETERMINER", "PREPOSITION", "CONJUNCTION", "INTERJECTION",
] as const;
export type PartOfSpeech = typeof PARTS_OF_SPEECH[number];

export interface DraftSense {
  id: string;
  partOfSpeech: PartOfSpeech;
  definition: string;
  vietnameseMeaning: string;
  context: string;
  register: string;
  connotation: string;
  intensity: string;
  examplesText: string;
}

export interface DraftItem {
  itemKey: string;
  headword: string;
  lexicalType: LexicalType;
  pronunciation: string;
  senses: DraftSense[];
}

export interface IncomingSensePayload {
  partOfSpeech: PartOfSpeech;
  vietnameseMeaning: string;
  definition?: string;
  context?: string;
  register?: string;
  connotation?: string;
  intensity?: string;
  examples: Array<{ sentence: string }>;
}

export interface IncomingItemPayload {
  itemKey: string;
  headword: string;
  lexicalType: LexicalType;
  pronunciation?: string;
  senses: IncomingSensePayload[];
}

export interface ImportValidationIssue {
  itemKey: string | null;
  senseId: string | null;
  field: string;
  message: string;
}

const optionalText = (value: string): string | undefined => value.trim() || undefined;

/** Split examples on real line boundaries, including Windows CRLF input. */
export function splitExampleLines(value: string): string[] {
  return value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
}

export function createDraftSense(id: string): DraftSense {
  return {
    id, partOfSpeech: "NOUN", definition: "", vietnameseMeaning: "",
    context: "", register: "", connotation: "", intensity: "", examplesText: "",
  };
}

export function createDraftItem(itemKey: string, senseId: string): DraftItem {
  return {
    itemKey, headword: "", lexicalType: "WORD", pronunciation: "",
    senses: [createDraftSense(senseId)],
  };
}

/** Validate all rows without dropping valid neighbors; the UI can point to every issue. */
export function validateDraftItems(items: DraftItem[]): ImportValidationIssue[] {
  const issues: ImportValidationIssue[] = [];
  const add = (itemKey: string | null, senseId: string | null, field: string, message: string) =>
    issues.push({ itemKey, senseId, field, message });

  if (items.length === 0) add(null, null, "items", "Add at least one lexical item.");
  if (items.length > 100) add(null, null, "items", "A batch can contain at most 100 lexical items.");

  const seenKeys = new Set<string>();
  for (const item of items) {
    const key = item.itemKey.trim();
    if (!key) add(item.itemKey || null, null, "itemKey", "The item key is missing.");
    else if (seenKeys.has(key)) add(item.itemKey, null, "itemKey", "Each item must have a unique key.");
    seenKeys.add(key);

    const headword = item.headword.trim();
    if (!headword) add(item.itemKey, null, "headword", "Enter a word, phrase, or idiom.");
    else if (headword.length > 200) add(item.itemKey, null, "headword", "The headword must be 200 characters or fewer.");
    if (!LEXICAL_TYPES.includes(item.lexicalType)) add(item.itemKey, null, "lexicalType", "Choose WORD, PHRASE, or IDIOM.");
    if (item.lexicalType === "WORD" && headword && /\s/.test(headword)) {
      add(item.itemKey, null, "headword", "WORD must be a single word. Choose PHRASE or IDIOM for multi-word items.");
    }
    if (item.pronunciation.length > 500) add(item.itemKey, null, "pronunciation", "AmE IPA must be 500 characters or fewer.");

    if (item.senses.length === 0) add(item.itemKey, null, "senses", "Add at least one sense to this item.");
    if (item.senses.length > 50) add(item.itemKey, null, "senses", "An item can contain at most 50 senses.");

    for (const sense of item.senses) {
      if (!PARTS_OF_SPEECH.includes(sense.partOfSpeech)) {
        add(item.itemKey, sense.id, "partOfSpeech", "Choose a valid part of speech.");
      }
      if (!sense.vietnameseMeaning.trim()) {
        add(item.itemKey, sense.id, "vietnameseMeaning", "Vietnamese meaning is required.");
      } else if (sense.vietnameseMeaning.length > 2_000) {
        add(item.itemKey, sense.id, "vietnameseMeaning", "Vietnamese meaning must be 2,000 characters or fewer.");
      }
      const limits: Array<[keyof DraftSense, number, string]> = [
        ["definition", 5_000, "English definition"],
        ["context", 2_000, "Context"],
        ["register", 200, "Register"],
        ["connotation", 500, "Connotation"],
        ["intensity", 200, "Intensity"],
      ];
      for (const [field, max, label] of limits) {
        if (sense[field].length > max) add(item.itemKey, sense.id, field, `${label} must be ${max} characters or fewer.`);
      }
      const examples = splitExampleLines(sense.examplesText);
      if (examples.length > 30) add(item.itemKey, sense.id, "examplesText", "A sense can contain at most 30 example sentences.");
      if (examples.some((sentence) => sentence.length > 2_000)) {
        add(item.itemKey, sense.id, "examplesText", "Each example sentence must be 2,000 characters or fewer.");
      }
    }
  }
  return issues;
}

export function buildIncomingItems(items: DraftItem[]): IncomingItemPayload[] {
  return items.map((item) => ({
    itemKey: item.itemKey,
    headword: item.headword.trim(),
    lexicalType: item.lexicalType,
    ...(optionalText(item.pronunciation) ? { pronunciation: optionalText(item.pronunciation) } : {}),
    senses: item.senses.map((sense) => ({
      partOfSpeech: sense.partOfSpeech,
      vietnameseMeaning: sense.vietnameseMeaning.trim(),
      ...(optionalText(sense.definition) ? { definition: optionalText(sense.definition) } : {}),
      ...(optionalText(sense.context) ? { context: optionalText(sense.context) } : {}),
      ...(optionalText(sense.register) ? { register: optionalText(sense.register) } : {}),
      ...(optionalText(sense.connotation) ? { connotation: optionalText(sense.connotation) } : {}),
      ...(optionalText(sense.intensity) ? { intensity: optionalText(sense.intensity) } : {}),
      examples: splitExampleLines(sense.examplesText).map((sentence) => ({ sentence })),
    })),
  }));
}


export interface PendingImportSubmission {
  key: string;
  payload: string;
}

/** Reuse an idempotency key only when retrying the exact same serialized batch. */
export function getPendingImportSubmission(
  previous: PendingImportSubmission | null,
  payload: string,
  createKey: () => string,
): PendingImportSubmission {
  return previous?.payload === payload ? previous : { key: createKey(), payload };
}
