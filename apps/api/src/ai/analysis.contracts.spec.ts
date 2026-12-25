import { describe, expect, it } from "vitest";
import {
  ANALYSIS_SCHEMA_VERSION,
  BATCH_ANALYSIS_RESPONSE_SCHEMA,
  buildBatchAnalysisPrompt,
  parseBatchAnalysisResult,
  type BatchAnalysisInput,
  type BatchAnalysisResult,
} from "./analysis.contracts.js";

const input: BatchAnalysisInput = {
  schemaVersion: ANALYSIS_SCHEMA_VERSION,
  incomingItems: [{
    itemKey: "batch-1",
    headword: "bright",
    lexicalType: "WORD",
    senses: [{
      partOfSpeech: "ADJECTIVE",
      vietnameseMeaning: "sáng",
      definition: "Giving out or reflecting much light.",
    }],
  }],
  existingGraph: {
    profiles: [{
      id: "profile-1",
      headword: "brilliant",
      lexicalType: "WORD",
      senses: [{
        id: "sense-1",
        partOfSpeech: "ADJECTIVE",
        vietnameseMeaning: "thông minh",
        definition: "Very intelligent.",
      }],
    }],
    meaningBonds: [],
    wordformBonds: [],
  },
  calibrationExamples: [{
    leftItem: "Angry",
    rightItem: "Furious",
    score: 91,
    notes: "Very close meanings.",
  }],
};

const validResult: BatchAnalysisResult = {
  schemaVersion: ANALYSIS_SCHEMA_VERSION,
  summary: "One incoming sense was analyzed.",
  senseCandidates: [{
    sourceItemKey: "batch-1",
    sourceSenseIndex: 0,
    sense: { partOfSpeech: "ADJECTIVE", vietnameseMeaning: "sáng" },
    resolution: "CREATE",
    confidence: 0.92,
    rationale: "This is a distinct light-related sense.",
  }],
  meaningRelationships: [{
    left: { kind: "INCOMING_SENSE", itemKey: "batch-1", senseIndex: 0 },
    right: { kind: "EXISTING_SENSE", senseNodeId: "sense-1" },
    relationship: "SIMILARITY",
    strength: 12,
    confidence: 0.81,
    rationale: "The exact senses overlap only slightly.",
  }],
  wordformRelationships: [],
};

describe("batch analysis contracts", () => {
  it("builds a prompt that includes all seven approved criteria without fixed weights", () => {
    const prompt = buildBatchAnalysisPrompt(input);
    for (const criterion of [
      "Core Meaning", "Semantic Overlap", "Specificity", "Contextual Usage",
      "Nuance", "Connotation", "Intensity",
    ]) expect(prompt).toContain(criterion);
    expect(prompt).toContain("do not average");
    expect(prompt).toContain("Shared calibration examples");
    expect(prompt).toContain("SUBSTRING_RESEMBLANCE");
    expect(prompt).toContain("Level 4=INFLECTIONAL_FORM");
    expect(prompt).toContain("bright");
    expect(prompt).toContain("You MAY propose a direct SIMILARITY or ANTONYM MeaningBond");
    expect(prompt).toContain("If the summary is vague, broad, or ambiguous");
    expect(prompt).toContain("Angry");
  });

  it("publishes a structured response schema with separate confidence and strength", () => {
    expect(BATCH_ANALYSIS_RESPONSE_SCHEMA).toMatchObject({
      type: "OBJECT",
      required: ["schemaVersion", "summary", "senseCandidates", "meaningRelationships", "wordformRelationships"],
    });
    const properties = BATCH_ANALYSIS_RESPONSE_SCHEMA.properties as Record<string, unknown>;
    expect(properties.confidence).toBeUndefined();
    expect(properties.meaningRelationships).toBeDefined();
  });

  it("accepts valid candidates tied to incoming and existing graph references", () => {
    expect(parseBatchAnalysisResult(validResult, input)).toEqual(validResult);
  });

  it("requires each candidate to map to one exact incoming source sense", () => {
    const missingIndex = structuredClone(validResult) as unknown as { senseCandidates: Array<Record<string, unknown>> };
    delete missingIndex.senseCandidates[0].sourceSenseIndex;
    expect(() => parseBatchAnalysisResult(missingIndex, input)).toThrow("source sense");
    const outOfRange = structuredClone(validResult);
    outOfRange.senseCandidates[0].sourceSenseIndex = 1;
    expect(() => parseBatchAnalysisResult(outOfRange, input)).toThrow("unknown incoming source sense");
    const duplicate = structuredClone(validResult);
    duplicate.senseCandidates.push({ ...duplicate.senseCandidates[0] });
    expect(() => parseBatchAnalysisResult(duplicate, input)).toThrow("only one candidate");
  });

  it("rejects duplicate decisions that point outside this user's graph", () => {
    const invalid = structuredClone(validResult);
    invalid.senseCandidates[0] = {
      ...invalid.senseCandidates[0],
      resolution: "DUPLICATE_EXISTING",
      canonicalSenseId: "someone-elses-sense",
    };
    expect(() => parseBatchAnalysisResult(invalid, input)).toThrow("existing canonical sense");
  });

  it("allows direct meaning relationships to clearly identified omitted sense summaries", () => {
    const partialInput = structuredClone(input);
    partialInput.existingGraph = {
      ...partialInput.existingGraph,
      isPartial: true,
      omittedSenseSummaries: [{
        id: "omitted-dark",
        headword: "dark",
        partOfSpeech: "ADJECTIVE",
        lexicalType: "WORD",
        meaning: "tối, thiếu ánh sáng",
      }],
    };
    const candidate = structuredClone(validResult);
    candidate.meaningRelationships[0] = {
      left: { kind: "INCOMING_SENSE", itemKey: "batch-1", senseIndex: 0 },
      right: { kind: "EXISTING_SENSE", senseNodeId: "omitted-dark" },
      relationship: "ANTONYM",
      antonymMode: "GRADABLE",
      confidence: 0.72,
      rationale: "The supplied short meanings clearly contrast light and the absence of light.",
    };

    expect(parseBatchAnalysisResult(candidate, partialInput).meaningRelationships[0]).toMatchObject({
      relationship: "ANTONYM",
      right: { kind: "EXISTING_SENSE", senseNodeId: "omitted-dark" },
    });
  });

  it("drops relationships between existing senses that rely on an omitted summary", () => {
    const partialInput = structuredClone(input);
    partialInput.existingGraph = {
      ...partialInput.existingGraph,
      isPartial: true,
      omittedSenseSummaries: [{
        id: "omitted-dark", headword: "dark", partOfSpeech: "ADJECTIVE", lexicalType: "WORD", meaning: "tối",
      }],
    };
    const candidate = structuredClone(validResult);
    candidate.meaningRelationships.push({
      left: { kind: "EXISTING_SENSE", senseNodeId: "sense-1" },
      right: { kind: "EXISTING_SENSE", senseNodeId: "omitted-dark" },
      relationship: "SIMILARITY", strength: 40, confidence: 0.5, rationale: "Existing pair.",
    });

    expect(parseBatchAnalysisResult(candidate, partialInput).meaningRelationships)
      .toEqual(validResult.meaningRelationships);
  });

  it("does not use an omitted summary as canonical duplicate evidence", () => {
    const partialInput = structuredClone(input);
    partialInput.existingGraph = {
      ...partialInput.existingGraph,
      isPartial: true,
      omittedSenseSummaries: [{
        id: "omitted-sense",
        headword: "bright",
        partOfSpeech: "ADJECTIVE",
        lexicalType: "WORD",
        meaning: "sáng",
      }],
    };
    const candidate = structuredClone(validResult);
    candidate.senseCandidates[0] = {
      ...candidate.senseCandidates[0],
      resolution: "DUPLICATE_EXISTING",
      canonicalSenseId: "omitted-sense",
    };

    expect(() => parseBatchAnalysisResult(candidate, partialInput)).toThrow("existing canonical sense");
  });

  it("rejects relationships with unknown existing sense IDs", () => {
    const invalid = structuredClone(validResult);
    invalid.meaningRelationships[0].right = {
      kind: "EXISTING_SENSE",
      senseNodeId: "unknown-sense",
    };
    expect(() => parseBatchAnalysisResult(invalid, input)).toThrow("Unknown existing SenseNode");
  });

  it("rejects self-relations and invalid similarity strength", () => {
    const self = structuredClone(validResult);
    self.meaningRelationships[0].right = self.meaningRelationships[0].left;
    expect(() => parseBatchAnalysisResult(self, input)).toThrow("cannot connect a sense to itself");

    const badStrength = structuredClone(validResult);
    badStrength.meaningRelationships[0].strength = 101;
    expect(() => parseBatchAnalysisResult(badStrength, input)).toThrow("Similarity Strength");
  });

  it.each(["GRADABLE", "COMPLEMENTARY", "CONVERSE"] as const)("accepts the approved %s Antonym classification", (antonymMode) => {
    const validAntonym = structuredClone(validResult);
    validAntonym.meaningRelationships[0] = {
      left: { kind: "INCOMING_SENSE", itemKey: "batch-1", senseIndex: 0 },
      right: { kind: "EXISTING_SENSE", senseNodeId: "sense-1" },
      relationship: "ANTONYM", antonymMode, confidence: 0.9,
      rationale: "The exact senses express opposite meanings.",
    };
    expect(parseBatchAnalysisResult(validAntonym, input).meaningRelationships[0]).toMatchObject({
      relationship: "ANTONYM", antonymMode,
    });
  });

  it("rejects an Antonym candidate when its internal subtype is missing or invalid", () => {
    const missing = structuredClone(validResult);
    missing.meaningRelationships[0] = {
      left: { kind: "INCOMING_SENSE", itemKey: "batch-1", senseIndex: 0 },
      right: { kind: "EXISTING_SENSE", senseNodeId: "sense-1" },
      relationship: "ANTONYM", confidence: 0.9, rationale: "Opposite meanings.",
    };
    expect(() => parseBatchAnalysisResult(missing, input)).toThrow("must specify an internal antonym subtype");
    const invalid = structuredClone(missing);
    (invalid.meaningRelationships[0] as unknown as Record<string, unknown>).antonymMode = "UNKNOWN";
    expect(() => parseBatchAnalysisResult(invalid, input)).toThrow("Invalid antonymMode");
  });

  it("rejects antonym candidates carrying a similarity strength", () => {
    const invalid = structuredClone(validResult);
    invalid.meaningRelationships[0] = {
      ...invalid.meaningRelationships[0],
      relationship: "ANTONYM",
    };
    expect(() => parseBatchAnalysisResult(invalid, input)).toThrow("Antonym must not include Similarity Strength");
  });

  it("rejects confidence outside its separate 0-to-1 range", () => {
    const invalid = structuredClone(validResult);
    invalid.senseCandidates[0].confidence = 92;
    expect(() => parseBatchAnalysisResult(invalid, input)).toThrow("Confidence");
  });

  it("rejects Wordform relationships involving phrases", () => {
    const phraseInput = structuredClone(input);
    phraseInput.incomingItems[0].lexicalType = "PHRASE";
    const invalid = structuredClone(validResult);
    invalid.wordformRelationships.push({
      left: { kind: "INCOMING_PROFILE", itemKey: "batch-1" },
      right: { kind: "EXISTING_PROFILE", wordProfileId: "profile-1" },
      assessments: [{
        level: 1, basis: "SHARED_ROOT", status: "SUPPORTED", evidence: "A documented shared etymological root.",
      }],
      confidence: 0.9,
    });
    const parsed = parseBatchAnalysisResult(invalid, phraseInput);
    expect(parsed.wordformRelationships[0].verification).toMatchObject({ decision: "NO_BOND" });
  });

  it("rejects missing schema versions and malformed sense content", () => {
    const invalid = structuredClone(validResult) as unknown as Record<string, unknown>;
    invalid.schemaVersion = "2.0";
    expect(() => parseBatchAnalysisResult(invalid, input)).toThrow("schemaVersion");
    const badSense = structuredClone(validResult);
    badSense.senseCandidates[0].sense.vietnameseMeaning = " ";
    expect(() => parseBatchAnalysisResult(badSense, input)).toThrow("Vietnamese meaning");
  });
});
