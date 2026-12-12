export interface SimilarityCalibrationExample {
  id: string;
  leftItem: string;
  rightItem: string;
  score: number;
}

export interface SimilarityPrediction {
  exampleId: string;
  strength: number;
  confidence?: number;
}

export interface SimilarityEvaluationRun {
  runId: string;
  predictions: SimilarityPrediction[];
}

export interface ErrorMetrics {
  count: number;
  meanAbsoluteError: number | null;
  medianAbsoluteError: number | null;
  meanSignedError: number | null;
  exactMatchRate: number | null;
}

export interface ConfidenceMetrics {
  count: number;
  mean: number | null;
  minimum: number | null;
  maximum: number | null;
}

export interface SimilarityRunEvaluation {
  runId: string;
  referenceCount: number;
  validPredictionCount: number;
  coverage: number;
  missingExampleIds: string[];
  unknownExampleIds: string[];
  duplicateExampleIds: string[];
  invalidStrengthExampleIds: string[];
  invalidConfidenceExampleIds: string[];
  errors: ErrorMetrics;
  confidence: ConfidenceMetrics;
}

export interface SimilarityRepeatabilityEvaluation {
  comparedExampleCount: number;
  comparedRunPairs: number;
  meanAbsoluteDifference: number | null;
  maximumAbsoluteDifference: number | null;
  exactAgreementRate: number | null;
}

export interface SimilarityEvaluationReport {
  referenceCount: number;
  runCount: number;
  runs: SimilarityRunEvaluation[];
  repeatability: SimilarityRepeatabilityEvaluation | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function assertText(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim()) throw new TypeError(`${label} must be a non-empty string.`);
}

function assertScore(value: unknown, label: string): asserts value is number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0 || value > 100) {
    throw new TypeError(`${label} must be an integer from 0 to 100.`);
  }
}

function mean(values: number[]): number | null {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
}

function median(values: number[]): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

/**
 * Descriptive evaluation only. It deliberately defines no pass/fail thresholds,
 * score weights, tuning rules, or relationship between confidence and strength.
 */
export function evaluateSimilarityRuns(
  examples: SimilarityCalibrationExample[],
  runs: SimilarityEvaluationRun[],
): SimilarityEvaluationReport {
  if (!Array.isArray(examples) || examples.length === 0) {
    throw new TypeError("At least one calibration reference example is required.");
  }
  if (!Array.isArray(runs) || runs.length === 0) {
    throw new TypeError("At least one evaluation run is required.");
  }

  const referenceById = new Map<string, SimilarityCalibrationExample>();
  for (const example of examples) {
    if (!isRecord(example)) throw new TypeError("Calibration examples must be objects.");
    assertText(example.id, "Calibration example id");
    assertText(example.leftItem, "Calibration leftItem");
    assertText(example.rightItem, "Calibration rightItem");
    assertScore(example.score, `Calibration score for ${example.id}`);
    if (referenceById.has(example.id)) throw new TypeError(`Duplicate calibration example id: ${example.id}`);
    referenceById.set(example.id, example);
  }

  const seenRunIds = new Set<string>();
  const validByRun = new Map<string, Map<string, SimilarityPrediction>>();
  const evaluatedRuns: SimilarityRunEvaluation[] = [];

  for (const run of runs) {
    if (!isRecord(run)) throw new TypeError("Evaluation runs must be objects.");
    assertText(run.runId, "Run id");
    if (seenRunIds.has(run.runId)) throw new TypeError(`Duplicate run id: ${run.runId}`);
    seenRunIds.add(run.runId);
    if (!Array.isArray(run.predictions)) throw new TypeError(`Predictions for run ${run.runId} must be an array.`);

    const occurrences = new Map<string, number>();
    for (const prediction of run.predictions) {
      if (!isRecord(prediction)) throw new TypeError(`Predictions in run ${run.runId} must be objects.`);
      assertText(prediction.exampleId, `Prediction exampleId in run ${run.runId}`);
      occurrences.set(prediction.exampleId, (occurrences.get(prediction.exampleId) ?? 0) + 1);
    }

    const duplicateExampleIds = [...occurrences].filter(([, count]) => count > 1).map(([id]) => id).sort();
    const duplicateSet = new Set(duplicateExampleIds);
    const unknownExampleIds = [...new Set(run.predictions
      .map((prediction) => prediction.exampleId)
      .filter((id) => !referenceById.has(id)))].sort();
    const unknownSet = new Set(unknownExampleIds);
    const invalidStrengthExampleIds: string[] = [];
    const valid = new Map<string, SimilarityPrediction>();
    const confidenceValues: number[] = [];
    const invalidConfidenceExampleIds: string[] = [];

    for (const prediction of run.predictions) {
      const id = prediction.exampleId;
      if (duplicateSet.has(id) || unknownSet.has(id)) continue;
      if (prediction.confidence !== undefined) {
        if (typeof prediction.confidence === "number" && Number.isFinite(prediction.confidence) &&
            prediction.confidence >= 0 && prediction.confidence <= 1) {
          confidenceValues.push(prediction.confidence);
        } else {
          invalidConfidenceExampleIds.push(id);
        }
      }
      if (typeof prediction.strength !== "number" || !Number.isInteger(prediction.strength) ||
          prediction.strength < 0 || prediction.strength > 100) {
        invalidStrengthExampleIds.push(id);
        continue;
      }
      valid.set(id, prediction);
    }

    const missingExampleIds = [...referenceById.keys()].filter((id) => !valid.has(id)).sort();
    const absoluteErrors: number[] = [];
    const signedErrors: number[] = [];
    for (const [id, prediction] of valid) {
      const error = prediction.strength - referenceById.get(id)!.score;
      signedErrors.push(error);
      absoluteErrors.push(Math.abs(error));
    }
    const exactMatches = absoluteErrors.filter((error) => error === 0).length;
    const sortedInvalid = [...new Set(invalidStrengthExampleIds)].sort();
    validByRun.set(run.runId, valid);
    evaluatedRuns.push({
      runId: run.runId,
      referenceCount: examples.length,
      validPredictionCount: valid.size,
      coverage: valid.size / examples.length,
      missingExampleIds,
      unknownExampleIds,
      duplicateExampleIds,
      invalidStrengthExampleIds: sortedInvalid,
      invalidConfidenceExampleIds: [...new Set(invalidConfidenceExampleIds)].sort(),
      errors: {
        count: absoluteErrors.length,
        meanAbsoluteError: mean(absoluteErrors),
        medianAbsoluteError: median(absoluteErrors),
        meanSignedError: mean(signedErrors),
        exactMatchRate: absoluteErrors.length ? exactMatches / absoluteErrors.length : null,
      },
      confidence: {
        count: confidenceValues.length,
        mean: mean(confidenceValues),
        minimum: confidenceValues.length ? Math.min(...confidenceValues) : null,
        maximum: confidenceValues.length ? Math.max(...confidenceValues) : null,
      },
    });
  }

  let repeatability: SimilarityRepeatabilityEvaluation | null = null;
  if (runs.length >= 2) {
    const commonIds = [...referenceById.keys()].filter((id) =>
      runs.every((run) => validByRun.get(run.runId)?.has(id)),
    );
    const differences: number[] = [];
    const exactPairs: number[] = [];
    let comparedRunPairs = 0;
    for (let leftIndex = 0; leftIndex < runs.length; leftIndex += 1) {
      for (let rightIndex = leftIndex + 1; rightIndex < runs.length; rightIndex += 1) {
        comparedRunPairs += 1;
        for (const id of commonIds) {
          const left = validByRun.get(runs[leftIndex].runId)!.get(id)!.strength;
          const right = validByRun.get(runs[rightIndex].runId)!.get(id)!.strength;
          differences.push(Math.abs(left - right));
          exactPairs.push(left === right ? 1 : 0);
        }
      }
    }
    repeatability = {
      comparedExampleCount: commonIds.length,
      comparedRunPairs,
      meanAbsoluteDifference: mean(differences),
      maximumAbsoluteDifference: differences.length ? Math.max(...differences) : null,
      exactAgreementRate: mean(exactPairs),
    };
  }

  return { referenceCount: examples.length, runCount: runs.length, runs: evaluatedRuns, repeatability };
}
