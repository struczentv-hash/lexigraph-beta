# 05 — Similarity Calibration

## 1. Purpose

The examples below are user-specific calibration evidence for estimating Similarity Strength. They are not universal linguistic truths, rigid rules, or a fixed scoring formula.

Use them to understand the user's holistic judgments. Do not overfit to individual examples.

## 1.1 Storage and ownership

The approved model stores calibration examples in a separate `CalibrationExamples` table. Each record is scoped to its owner through `userId`. Calibration examples are personal calibration evidence for that user's account; they are not global training data, shared calibration records, active MeaningBonds, or graph entities. The user's 60 scored examples across Rounds 1–4 belong to that user's calibration set. For Lexigraph setup, these 60 examples must be loaded into the specific personal User account designated by you as the calibration account; they are not assigned automatically to the first ADMIN. The seed/import operation must receive that account's explicit `userId`. If the designated account has not yet been created, defer loading the examples until it exists.

The concrete field layout is specified in [10 — Database Schema](10_DATABASE_SCHEMA.md). It must preserve per-user ownership and the example/score information. Do not invent cross-user sharing or treat these scores as universal linguistic truths.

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
