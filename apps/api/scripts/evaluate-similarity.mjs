import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { evaluateSimilarityRuns } from "../dist/ai/similarity-evaluation.js";

const inputIndex = process.argv.indexOf("--input");
const inputPath = inputIndex >= 0 ? process.argv[inputIndex + 1] : undefined;

if (!inputPath || inputPath.startsWith("--")) {
  process.stderr.write("Usage: npm run api:evaluate:similarity -- --input <evaluation.json>\n");
  process.exitCode = 2;
} else {
  try {
    const source = await readFile(resolve(process.cwd(), inputPath), "utf8");
    const input = JSON.parse(source);
    if (!input || typeof input !== "object" || !Array.isArray(input.examples) || !Array.isArray(input.runs)) {
      throw new TypeError("Input JSON must contain examples[] and runs[].");
    }
    const report = evaluateSimilarityRuns(input.examples, input.runs);
    process.stdout.write(JSON.stringify(report, null, 2) + "\n");
  } catch (error) {
    const message = error instanceof Error ? error.message : "Similarity evaluation failed.";
    process.stderr.write(message + "\n");
    process.exitCode = 1;
  }
}
