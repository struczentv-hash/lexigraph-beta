# 04 — Meaning Engine

## 1. Scope

The Meaning Engine evaluates relationships between Sense Nodes, not whole Word Profiles.

Its two Meaning Bond types are:
- Similarity;
- Antonym.

## 2. Similarity Strength

**DECIDED definition:**

> Similarity Strength measures the overall semantic closeness between two Sense Nodes, considering both their shared meaning and the differences in their semantic characteristics and usage.

Strength ranges from 0 to 100.

It measures semantic closeness, **not AI confidence**. Confidence is a separate AI-analysis value, persisted with the `AIProposal` / AI analysis data. It must never be stored on `MeaningBond` or automatically modify Similarity Strength.

## 3. Seven analytical criteria

The AI considers these dimensions:
1. Core Meaning
2. Semantic Overlap
3. Specificity
4. Contextual Usage
5. Nuance
6. Connotation
7. Intensity

These are analytical dimensions, not independent numerical scores or fixed weights. Do not calculate Strength by mechanically averaging seven criterion scores.

## 4. Analysis process

The agreed conceptual process is:

1. **Sense Alignment:** verify that the exact intended senses have been selected. If information is insufficient, reflect uncertainty in the separate Confidence value rather than assigning unjustified Strength. Confidence belongs to AI analysis / `AIProposal`, not `MeaningBond`.
2. **Semantic Analysis:** autonomously analyze the seven criteria.
3. **Relationship Analysis:** identify the nature of the semantic relationship and avoid confusing similarity with topic association or category membership.
4. **Strength Estimation:** autonomously estimate a value from 0 to 100.

The AI is not required to produce a fixed intermediate assessment, evidence, or impact template. It should perform the analysis autonomously.

## 5. Important distinctions

- Similar topic does not mean similar meaning.
- Co-membership in a category does not automatically mean high Similarity.
- A general term and a specific instance may share some meaning but still have limited semantic closeness.
- Register differences do not necessarily make two meanings dissimilar.
- Connotation and nuance can substantially reduce closeness.
- Intensity differences must be evaluated in context; they do not automatically make meanings distant.

## 6. Antonym

Antonym is a separate relationship type, not a negative Similarity value. The AI internally classifies an exact sense pair as `GRADABLE`, `COMPLEMENTARY`, or `CONVERSE`. A missing or unsupported classification is invalid; if the exact senses do not support one subtype, the AI must not guess or propose that Antonym relationship. Antonym Strength remains fixed at 0.

The user-facing relationship label remains **Antonym**, and the filter control remains **Antonym Filter**. The internal subtype may appear as secondary explanatory metadata during proposal/record review, but it is not a replacement UI label or a user-editable choice.

## 7. No transitivity

Never infer A–C Similarity or Antonym solely from A–B and B–C relationships.
