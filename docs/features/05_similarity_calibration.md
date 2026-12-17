# 05 — Similarity Calibration

## 1. Purpose

The examples below are shared system-wide calibration evidence for estimating Similarity Strength. They are not universal linguistic truths, rigid rules, or a fixed scoring formula.

Use them to understand the user's holistic judgments. Do not overfit to individual examples.

## 1.1 Storage and ownership

The approved model stores calibration examples in a global `CalibrationExample` table without `userId` ownership. The 60 scored judgments from Rounds 1–4 are seeded once as shared reference data and are available to every authenticated account. ADMIN alone manages the collection; USER accounts have read-only access. New examples may be added over time. These records are calibration evidence, not universal linguistic truths, active MeaningBonds, or graph entities. The scores guide holistic judgment and must not become fixed weights or a formula.

The concrete field layout is specified in [10 — Database Schema](../technical/02_database_schema.md).

## 2. Calibration principles observed

- The user strongly distinguishes semantic similarity from topic association.
- Co-hyponyms that merely belong to the same topic/category may receive 0.
- Hypernym/hyponym pairs have generally received modest scores, around 25–34 in the examples.
- Register differences alone do not necessarily reduce closeness sharply.
- Connotation differences can sharply reduce closeness.
- Intensity differences do not automatically make meanings distant.
- Treat each pair according to the exact senses and usage, not just dictionary headwords.

## 3. Round 1

| Pair | Score |
|---|---:|
| Angry – Furious | 91 |
| Frustrated – Annoyed | 85 |
| Afraid – Terrified | 70 |
| Sad – Miserable | 70 |
| Intelligent – Clever | 70 |
| Difficult – Challenging | 90 |
| Huge – Enormous | 85 |
| Begin – Commence | 85 |
| End – Conclude | 62 |
| Help – Assist | 85 |
| Observe – Notice | 25 |
| Watch – Stare | 25 |
| Walk – Stroll | 52 |
| Reduce – Diminish | 71 |
| Persuade – Convince | 86 |
| Refuse – Reject | 92 |
| Thin – Slim | 50 |
| Famous – Notorious | 10 |
| Economical – Cheap | 50 |
| Curious – Nosy | 36 |

## 4. Round 2

| Pair | Score | User note |
|---|---:|---|
| Whisper – Murmur | 91 | Quite similar; user cannot distinguish them |
| Scream – Shout | 54 | Scream feels more general/lasting; Shout is sudden |
| Hate – Detest | 55 | Hate is general; Detest expresses stronger hatred |
| Purchase – Acquire | 71 | Purchase is more general in the user's judgment; acquire can mean obtaining without buying |
| Teach – Instruct | 86 | Instruct is more formal/official; Teach is more ordinary |
| Damage – Destroy | 29 | Damage harms; Destroy usually means complete destruction |
| Run – Sprint | 87 | User sees them as quite similar |
| Look – Glance | 23 | Look is general; Glance is brief or sideways |
| Resent – Regret | 8 | Resent involves bitterness; Regret involves feeling sorry |
| Lonely – Alone | 83 | Similar meanings, with usage differences |
| Brave – Reckless | 14 | Brave is praiseworthy courage; Reckless is rash action |
| Frugal – Stingy | 9 | Frugal is thrifty/modest and positive; Stingy is miserly and negative |
| Ancient – Old | 33 | Old is general; Ancient specifies the distant past |
| Prevent – Protect | 0 | Prevent means stop; Protect means keep safe |
| Accurate – Precise | Not rated | User could not distinguish them |

## 5. Round 3

| Pair | Score | User note |
|---|---:|---|
| Vacant – Empty | Not rated | — |
| Vehicle – Car | 34 | Vehicle is more general |
| Apple – Orange | 0 | Same topic only; meanings are not similar |
| Reply – Respond | 40 | Reply often concerns a written message; Respond includes replies and other actions |
| Bird – Eagle | 31 | All eagles are birds, but not all birds are eagles |
| Violin – Guitar | 0 | Same topic only |
| Purchase – Buy | 73 | Buy is more general; Purchase is more formal |
| Furniture – Chair | 34 | Furniture includes Chair |
| Rose – Tulip | 0 | Same topic only |
| Terminate – End | 68 | End is more general; Terminate is more formal/academic |
| Dog – Wolf | 50 | Different species, but perceived as not too different in Vietnamese |
| Beverage – Coffee | 33 | Beverage includes Coffee |
| Physician – Doctor | 32 | Physician is a medical doctor; Doctor is broader |
| Shirt – Clothing | 25 | Clothing includes Shirt |
| Piano – Keyboard | 0 | Not considered related in this judgment |

## 6. Round 4

| Pair | Score | User note |
|---|---:|---|
| Slim – Skinny | 30 | Slim often sounds positive/complimentary; Skinny can sound critical or imply extreme thinness |
| Frugal – Economical | 48 | Frugal feels more everyday/lifestyle-oriented; Economical more formal/academic |
| Angry – Resentful | 12 | Angry is ordinary anger; Resentful involves deeper, lingering resentment |
| House – Home | 87 | Not much difference |
| Job – Occupation | 75 | Quite similar; mainly a formality difference |
| Fear – Anxiety | 28 | Fear versus worry; Anxiety feels softer/different in nuance |
| Reply – Answer | 28 | Answer is broader than Reply |
| Look – Examine | 20 | Look is general; Examine is careful inspection |
| Hear – Listen | 74 | Hear is involuntary; Listen is intentional |
| Warm – Hot | 76 | Hot has greater intensity |
| Walk – Hike | 62 | Walk is more general, but not extremely distant |
| Tiny – Small | 78 | Slight nuance difference |

## 7. How to use this calibration

- Treat the scores as reference examples, not hard thresholds.
- Prioritize exact Sense Alignment.
- Do not infer that every category pair should receive the same score.
- Do not assume a fixed numerical penalty for formality, intensity, or specificity.
- The AI autonomously estimates Strength using the agreed seven criteria and the calibration evidence.
- Do not introduce fixed weights, formulas, or mandatory intermediate output fields without user approval.


## 8. Repeatable evaluation harness

The API's shared calibration endpoint exposes the reference collection to authenticated accounts. The current baseline contains 60 scored examples. The offline evaluator accepts the full reference response and one or more independently produced prediction runs; it does not call Gemini, another model provider, or any network service.

Input JSON shape:

```json
{
  "examples": [
    { "id": "calibration-example-uuid", "leftItem": "Angry", "rightItem": "Furious", "score": 91 }
  ],
  "runs": [
    {
      "runId": "model-config-a-run-1",
      "predictions": [
        { "exampleId": "calibration-example-uuid", "strength": 88, "confidence": 0.82 }
      ]
    },
    {
      "runId": "model-config-a-run-2",
      "predictions": [
        { "exampleId": "calibration-example-uuid", "strength": 90, "confidence": 0.79 }
      ]
    }
  ]
}
```

Run it from the repository root:

```bash
npm run api:evaluate:similarity -- --input ./similarity-evaluation.json
```

The command builds the API module and prints a JSON report. Obtain `examples` from the authenticated `GET /api/calibration-examples` endpoint; include every current reference row. Add prediction outputs to `runs` using the exact reference IDs.

The report is descriptive and includes:
- Coverage, missing/unknown/duplicate reference IDs, invalid Strength values, and invalid Confidence values for each run. Invalid Confidence diagnostics do not remove an otherwise valid Strength prediction.
- Mean absolute error, median absolute error, mean signed error, and exact-match rate against the reference scores.
- Confidence summary in a separate section; confidence is never used to weight, adjust, or replace Strength.
- Repeat-run mean and maximum absolute difference, plus exact agreement rate, computed only over reference examples with valid predictions in every run.

These metrics have no pass/fail thresholds. They do not define new score bands, fixed weights, formulas, automatic tuning, or an approval threshold. Interpret the report alongside exact sense alignment and all seven holistic criteria. The 60 examples are user-specific calibration evidence, not a universal linguistic gold standard.
