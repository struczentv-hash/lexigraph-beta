# 03 — Wordform Engine

## 1. Scope

Wordform Bonds connect Word Profiles, not Sense Nodes.

**DECIDED:** Wordform Bonds apply only to single-word items. Phrases, idioms, collocations, and other multiword expressions do not receive Wordform Bonds.

## 2. Evidence principle

A Wordform Bond requires a genuine shared etymological root or a valid inflectional/derivational relationship.

Substring resemblance is not sufficient evidence. The AI must not infer a shared root merely because two words look alike.

## 3. Levels

| Level | Meaning |
|---|---|
| 0 | Not related |
| 1 | Same genuine etymological root, but no more specific level applies |
| 2 | Same root; multiple differing affixes are needed to transform one form into the other |
| 3 | Base plus exactly one derivational affix, or the reverse |
| 4 | Inflectional forms, including regular and irregular forms |

Apply precedence in this order: **Level 4 → Level 3 → Level 2 → Level 1 → Level 0**.

Count only the differing affixes added or removed to transform one word into the other. Do not count every affix that happens to appear in either word.

## 4. Etymological verification

The root relationship must be supported by reliable etymological evidence. Do not use spelling similarity as a substitute for verification.

When evidence is incomplete, retain uncertainty rather than inventing a relationship.

## 5. Wordform Clusters

**REJECTED:** Do not create Wordform Clusters. Wordform Bonds connect Word Profiles directly; they do not form a separate grouping structure.

## 6. Open edge cases

The following remain unresolved and must not be silently converted into fixed rules:
- compound words and words with multiple roots;
- root variants;
- difficult Level 2 affix comparisons;
- evidence standards for irregular inflection;
- the preferred set of authoritative etymological sources.
