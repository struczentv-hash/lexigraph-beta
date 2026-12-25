export const TSV_IMPORT_LIMITS = { bytes: 1_000_000, rows: 500, columns: 32 } as const;
export const IMPORT_POS = ["NOUN", "VERB", "ADJECTIVE", "ADVERB", "PRONOUN", "DETERMINER", "PREPOSITION", "CONJUNCTION", "INTERJECTION"] as const;
export const IMPORT_LEXICAL_TYPES = ["WORD", "PHRASE", "IDIOM"] as const;
export const IMPORT_CEFR_BANDS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export type ImportField = "word" | "pos" | "vietnameseMeaning" | "definition" | "example" | "translation" | "context" | "register" | "connotation" | "intensity" | "cefrBand" | "lexicalType" | "pronunciation";
export type ImportMapping = Partial<Record<ImportField, string>>;
export type NormalizedImportRow = {
  headword: string; lexicalType: typeof IMPORT_LEXICAL_TYPES[number]; pronunciation: string | null;
  cefrBand: typeof IMPORT_CEFR_BANDS[number] | null; partOfSpeech: typeof IMPORT_POS[number];
  vietnameseMeaning: string; definition: string | null; example: string | null; translation: string | null;
  context: string | null; register: string | null; connotation: string | null; intensity: string | null;
};
export type ParsedImportRow = { rowNumber: number; input: NormalizedImportRow; errors: string[] };
export type ParsedTsv = { headers: string[]; rows: ParsedImportRow[]; unknownHeaders: string[] };

export function parseTsvMatrix(source: string): string[][] {
  source = source.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [], field = "", quoted = false;
  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (quoted) {
      if (ch === '"' && source[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
      continue;
    }
    if (ch === '"' && field.length === 0) { quoted = true; continue; }
    if (ch === "\t") { row.push(field); field = ""; continue; }
    if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && source[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some(value => value.trim() !== "")) rows.push(row);
      row = [];
      continue;
    }
    field += ch;
  }
  if (quoted) throw new Error("The TSV contains an unterminated quoted field.");
  row.push(field);
  if (row.some(value => value.trim() !== "")) rows.push(row);
  return rows;
}

function normalizedHeader(value: string): string {
  return value.replace(/^\uFEFF/, "").trim().toLocaleLowerCase().replace(/[\s_-]+/g, "");
}
const HEADER_ALIASES: Record<ImportField, string[]> = {
  word: ["word", "headword"], pos: ["pos", "partofspeech"],
  vietnameseMeaning: ["vietnamesemeaning", "vietnamese", "vietnamesegloss"],
  definition: ["definition", "englishdefinition"], example: ["example", "examplesentence"],
  translation: ["translation", "exampletranslation"], context: ["context"], register: ["register"],
  connotation: ["connotation"], intensity: ["intensity"], cefrBand: ["cefr", "cefrband"],
  lexicalType: ["lexicaltype"], pronunciation: ["pronunciation", "ipa", "phonetic"],
};
export function suggestTsvMapping(headers: string[]): ImportMapping {
  const mapping: ImportMapping = {};
  for (const [field, aliases] of Object.entries(HEADER_ALIASES) as Array<[ImportField, string[]]>) {
    const matches = headers.filter(header => aliases.includes(normalizedHeader(header)));
    if (matches.length === 1) mapping[field] = matches[0];
  }
  return mapping;
}

export function parseTsv(source: string, mapping: ImportMapping): ParsedTsv {
  if (Buffer.byteLength(source, "utf8") > TSV_IMPORT_LIMITS.bytes) throw new Error("The TSV file must be 1 MB or smaller.");
  const matrix = parseTsvMatrix(source.replace(/^\uFEFF/, ""));
  if (matrix.length < 2) throw new Error("The TSV must contain a header row and at least one data row.");
  const headers = matrix[0].map(value => value.trim());
  if (headers.length > TSV_IMPORT_LIMITS.columns) throw new Error(`The TSV can contain at most ${TSV_IMPORT_LIMITS.columns} columns.`);
  if (matrix.length - 1 > TSV_IMPORT_LIMITS.rows) throw new Error(`The TSV can contain at most ${TSV_IMPORT_LIMITS.rows} data rows.`);
  if (headers.some(value => !value)) throw new Error("Every TSV column must have a header.");
  const normalized = headers.map(normalizedHeader);
  if (new Set(normalized).size !== normalized.length) throw new Error("The TSV contains duplicate column headers.");
  for (const field of ["word", "pos", "vietnameseMeaning"] as const) {
    if (!mapping[field] || !headers.includes(mapping[field]!)) throw new Error(`Map a column to required field “${field}”.`);
  }
  const mappedHeaders = Object.values(mapping).filter((value): value is string => typeof value === "string");
  if (new Set(mappedHeaders).size !== mappedHeaders.length) throw new Error("Each TSV column can map to only one field.");
  const usedHeaders = new Set(mappedHeaders);
  const unknownHeaders = headers.filter(header => !usedHeaders.has(header));
  const index = (field: ImportField) => mapping[field] ? headers.indexOf(mapping[field]!) : -1;
  const value = (cells: string[], field: ImportField) => { const i = index(field); return i < 0 ? "" : (cells[i] ?? "").trim(); };
  const rows = matrix.slice(1).map((cells, i): ParsedImportRow => {
    const headword = value(cells, "word");
    const pos = value(cells, "pos").toUpperCase();
    const vietnameseMeaning = value(cells, "vietnameseMeaning");
    const lexicalTypeRaw = value(cells, "lexicalType").toUpperCase();
    const lexicalType = (lexicalTypeRaw || "WORD") as NormalizedImportRow["lexicalType"];
    const cefrRaw = value(cells, "cefrBand").toUpperCase();
    const cefrBand = (cefrRaw || null) as NormalizedImportRow["cefrBand"];
    const errors: string[] = [];
    if (!headword) errors.push("Word is required.");
    if (headword.length > 256) errors.push("Word must be 256 characters or fewer.");
    if (lexicalType === "WORD" && /\s/.test(headword)) errors.push("WORD must be a single word; use PHRASE or IDIOM for multi-word entries.");
    if (!(IMPORT_POS as readonly string[]).includes(pos)) errors.push("POS must be one of the supported part-of-speech values.");
    if (!vietnameseMeaning) errors.push("Vietnamese meaning is required; the importer will not invent it.");
    if (vietnameseMeaning.length > 2000) errors.push("Vietnamese meaning must be 2,000 characters or fewer.");
    if (!(IMPORT_LEXICAL_TYPES as readonly string[]).includes(lexicalType)) errors.push("Lexical type must be WORD, PHRASE, or IDIOM.");
    if (cefrBand && !(IMPORT_CEFR_BANDS as readonly string[]).includes(cefrBand)) errors.push("CEFR must be A1, A2, B1, B2, C1, or C2.");
    const fields: Array<[ImportField, number]> = [["definition",5000],["example",2000],["translation",2000],["context",2000],["register",200],["connotation",500],["intensity",200],["pronunciation",500]];
    for (const [field, max] of fields) if (value(cells, field).length > max) errors.push(`${field} must be ${max} characters or fewer.`);
    return { rowNumber: i + 2, errors, input: {
      headword, lexicalType, pronunciation: value(cells, "pronunciation") || null,
      cefrBand, partOfSpeech: pos as NormalizedImportRow["partOfSpeech"], vietnameseMeaning,
      definition: value(cells, "definition") || null, example: value(cells, "example") || null,
      translation: value(cells, "translation") || null, context: value(cells, "context") || null,
      register: value(cells, "register") || null, connotation: value(cells, "connotation") || null,
      intensity: value(cells, "intensity") || null,
    }};
  });
  const profileGroups = new Map<string, ParsedImportRow[]>();
  for (const row of rows) {
    if (row.errors.length) continue;
    const key = `${row.input.headword}\u0000${row.input.lexicalType}`;
    profileGroups.set(key, [...(profileGroups.get(key) ?? []), row]);
  }
  for (const group of profileGroups.values()) {
    const pronunciations = [...new Set(group.flatMap(row => row.input.pronunciation ? [row.input.pronunciation] : []))];
    const cefrBands = [...new Set(group.flatMap(row => row.input.cefrBand ? [row.input.cefrBand] : []))];
    if (pronunciations.length > 1 || cefrBands.length > 1) {
      for (const row of group) row.errors.push("Rows for the same WordProfile must use one consistent pronunciation and CEFR band.");
      continue;
    }
    for (const row of group) {
      if (pronunciations[0]) row.input.pronunciation = pronunciations[0];
      if (cefrBands[0]) row.input.cefrBand = cefrBands[0];
    }
  }
  return { headers, rows, unknownHeaders };
}
