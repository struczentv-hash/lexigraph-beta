import { describe, expect, it } from "vitest";
import { evaluateSimilarityRuns } from "./similarity-evaluation.js";

const examples = [
  { id: "ex-1", leftItem: "Angry", rightItem: "Furious", score: 91 },
  { id: "ex-2", leftItem: "Apple", rightItem: "Orange", score: 0 },
  { id: "ex-3", leftItem: "House", rightItem: "Home", score: 87 },
];

describe("Similarity calibration evaluation", () => {
  it("reports descriptive score error and confidence separately", () => {
    const report = evaluateSimilarityRuns(examples, [{
      runId: "run-a",
      predictions: [
        { exampleId: "ex-1", strength: 86, confidence: 0.9 },
        { exampleId: "ex-2", strength: 10, confidence: 0.4 },
        { exampleId: "ex-3", strength: 87, confidence: 0.8 },
      ],
    }]);

    expect(report.runs[0].errors).toEqual({
      count: 3,
      meanAbsoluteError: 5,
      medianAbsoluteError: 5,
      meanSignedError: 5 / 3,
      exactMatchRate: 1 / 3,
    });
    expect(report.runs[0].confidence).toMatchObject({
      count: 3,
      minimum: 0.4,
      maximum: 0.9,
    });
    expect(report.runs[0].confidence.mean).toBeCloseTo(0.7);
    expect(report.repeatability).toBeNull();
  });

  it("measures repeat-run agreement only on examples present in every run", () => {
    const report = evaluateSimilarityRuns(examples, [
      { runId: "run-a", predictions: [
        { exampleId: "ex-1", strength: 90 },
        { exampleId: "ex-2", strength: 0 },
      ] },
      { runId: "run-b", predictions: [
        { exampleId: "ex-1", strength: 92 },
        { exampleId: "ex-2", strength: 5 },
        { exampleId: "ex-3", strength: 87 },
      ] },
      { runId: "run-c", predictions: [
        { exampleId: "ex-1", strength: 90 },
        { exampleId: "ex-2", strength: 5 },
      ] },
    ]);

    expect(report.repeatability).toEqual({
      comparedExampleCount: 2,
      comparedRunPairs: 3,
      meanAbsoluteDifference: 14 / 6,
      maximumAbsoluteDifference: 5,
      exactAgreementRate: 1 / 3,
    });
  });

  it("reports missing, unknown, duplicate, and invalid predictions without hiding them", () => {
    const report = evaluateSimilarityRuns(examples, [{
      runId: "run-a",
      predictions: [
        { exampleId: "ex-1", strength: 91 },
        { exampleId: "ex-1", strength: 90 },
        { exampleId: "ex-2", strength: 101 },
        { exampleId: "not-in-reference", strength: 50 },
      ],
    }]);

    expect(report.runs[0]).toMatchObject({
      validPredictionCount: 0,
      coverage: 0,
      missingExampleIds: ["ex-1", "ex-2", "ex-3"],
      unknownExampleIds: ["not-in-reference"],
      duplicateExampleIds: ["ex-1"],
      invalidStrengthExampleIds: ["ex-2"],
      errors: {
        count: 0,
        meanAbsoluteError: null,
        medianAbsoluteError: null,
        meanSignedError: null,
        exactMatchRate: null,
      },
    });
  });

  it("does not use confidence to change or weight Similarity Strength metrics", () => {
    const withConfidence = evaluateSimilarityRuns(examples, [{
      runId: "run-a",
      predictions: examples.map((example) => ({
        exampleId: example.id,
        strength: example.score + 2,
        confidence: 0.01,
      })),
    }]);
    const withoutConfidence = evaluateSimilarityRuns(examples, [{
      runId: "run-a",
      predictions: examples.map((example) => ({
        exampleId: example.id,
        strength: example.score + 2,
      })),
    }]);

    expect(withConfidence.runs[0].errors).toEqual(withoutConfidence.runs[0].errors);
  });

  it("reports invalid confidence separately without excluding a valid Strength prediction", () => {
    const report = evaluateSimilarityRuns(examples, [{
      runId: "run-a",
      predictions: [
        { exampleId: "ex-1", strength: 91, confidence: 1.2 },
        { exampleId: "ex-2", strength: 0, confidence: 0.6 },
        { exampleId: "ex-3", strength: 87 },
      ],
    }]);

    expect(report.runs[0].validPredictionCount).toBe(3);
    expect(report.runs[0].invalidConfidenceExampleIds).toEqual(["ex-1"]);
    expect(report.runs[0].confidence).toEqual({
      count: 1,
      mean: 0.6,
      minimum: 0.6,
      maximum: 0.6,
    });
  });

  it("rejects invalid or duplicate reference data and duplicate run identifiers", () => {
    expect(() => evaluateSimilarityRuns([], [{ runId: "run", predictions: [] }])).toThrow("At least one calibration");
    expect(() => evaluateSimilarityRuns([examples[0], examples[0]], [{ runId: "run", predictions: [] }])).toThrow("Duplicate calibration example id");
    expect(() => evaluateSimilarityRuns(examples, [
      { runId: "run", predictions: [] },
      { runId: "run", predictions: [] },
    ])).toThrow("Duplicate run id");
  });
});
