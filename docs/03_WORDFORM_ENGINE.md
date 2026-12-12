# 03 — Wordform Engine

## 1. Scope

Wordform Bonds connect Word Profiles, not Sense Nodes.

**DECIDED:** Wordform Bonds apply only to single-word items. Phrases, idioms, collocations, and other multiword expressions do not receive Wordform Bonds.

## 2. Evidence principle

A Wordform Bond requires a genuine shared etymological root or a valid inflectional/derivational relationship.

Substring resemblance is not sufficient evidence. The AI must not infer a shared root merely because two words look alike.

## 3. Levels and persistence

The Engine may evaluate a pair using all five outcomes:

| Level | Meaning | Persist a WordformBond? |
|---|---|---|
| 0 | Not related | **No** |
| 1 | Same genuine etymological root, but no more specific level applies | Yes |
| 2 | Same root; multiple differing affixes are needed to transform one form into the other | Yes |
| 3 | Base plus exactly one derivational affix, or the reverse | Yes |
| 4 | Inflectional forms, including regular and irregular forms | Yes |

**Important:** Level 0 is an analysis result, not a stored Bond level. The database field `WordformBond.level` accepts only 1, 2, 3, or 4. If the result is Level 0, no WordformBond record is created.

Apply precedence in this order: **Level 4 → Level 3 → Level 2 → Level 1 → Level 0**.

Count only the differing affixes added or removed to transform one word into the other. Do not count every affix that happens to appear in either word.

## 4. Pair handling

A Wordform Bond pair is unordered for uniqueness: A–B and B–A represent the same relationship. Do not create duplicate records with reversed endpoints. Endpoint field names do not automatically encode a base-to-derived direction.

## 5. Etymological verification

The root relationship must be supported by reliable etymological evidence. Do not use spelling similarity as a substitute for verification.

When evidence is incomplete, retain uncertainty rather than inventing a relationship. A persisted WordformBond requires non-empty supporting evidence.

## 6. Wordform Clusters

**REJECTED:** Do not create Wordform Clusters. Wordform Bonds connect Word Profiles directly; they do not form a separate grouping structure.

## 7. Open edge cases

The following remain unresolved and must not be silently converted into fixed rules:
- compound words and words with multiple roots;
- root variants;
- difficult Level 2 affix comparisons;
- evidence standards for irregular inflection;
- the preferred set of authoritative etymological sources.


## 8. Verification contract — Phase 2.6.2

The following items restate existing approved rules as implementation and test requirements; they do not resolve the open edge cases in Section 7.

- Classification precedence is Level 4 → Level 3 → Level 2 → Level 1 → Level 0. When more than one level is independently supported, select the highest-precedence valid level.
- Level 0 is analysis-only. Never persist it as a WordformBond.
- Persist only Levels 1–4, with non-empty supporting evidence.
- Wordform Bonds apply only to single-word `WORD` profiles. Exclude phrases, idioms, collocations, and other multiword expressions.
- Spelling/substring resemblance alone is not etymological or morphological evidence.
- Missing or conflicting evidence must remain uncertain; do not invent roots, affixes, source references, or certainty.
- A non-empty evidence field is a storage invariant, not proof that the evidence is authoritative.
- Compound/multiple-root items, root variants, difficult Level 2 comparisons, and conflicting source policy remain open questions in [08 — Open Questions](08_OPEN_QUESTIONS.md).

Phase 2.6.2 must add deterministic tests for precedence, persistence eligibility, and uncertainty handling. AI prompt wording or a successful provider response alone is not sufficient verification. Tests must run without invoking Gemini or any paid service.
