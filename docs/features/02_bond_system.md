# 02 — Bond System

## 1. Definition

A Bond is a specific, typed relationship between two compatible entities. It must express a meaningful relationship rather than a broad or vague association.

## 2. Bond families

### Wordform Bond
Connects two Word Profiles when their lexical forms have a valid morphological or etymological relationship. It applies only to single-word items; Phrase and Idiom profiles cannot have Wordform Bonds. See the Wordform Engine guide.

### Similarity Bond
Connects two Sense Nodes whose meanings are semantically close.

### Antonym Bond
Connects two Sense Nodes whose meanings are antonymous.

## 3. Directionality

Meaning Bonds may have directional subattributes. Direction must be explicit.

The approved Directional Attribute dimensions are `INTENSITY`, `FORMALITY`, and `SPECIFICITY`. They describe, respectively, relative intensity, formality/register, and semantic specificity between the two meanings. `CONNOTATION` and `CONTEXTUAL_SCOPE` are not approved dimensions and must not be accepted or persisted.

When direction is reversed, use the corresponding inverse label. Do not treat a directional relationship as symmetric when it is not.

Wordform Bond endpoints are treated as an unordered pair for duplicate detection. The stored source/target endpoint names do not, by themselves, assert a derivational direction.

## 4. No transitive inference

If A is related to B, and B is related to C, the system must not infer that A is related to C without independent evidence.

## 5. M2 — Multiple Bonds (DECIDED)

For any unordered pair of Sense Nodes:
- at most one active Meaning Bond may exist;
- the active Bond is either Similarity or Antonym, never both;
- duplicate/conflicting proposals may temporarily coexist during analysis but must be resolved before activation.

Resolution must not erase historical evidence, user corrections, or decision history. Distinguish temporary proposals from active Bonds.

## 6. Antonym presentation and type

The AI internally determines whether an antonym relationship is `GRADABLE`, `COMPLEMENTARY`, or `CONVERSE` from the exact pair of Sense Nodes. The selected subtype must be one of these three values. If the evidence does not support a subtype, the AI must not guess or emit an Antonym relationship; backend validation rejects a missing or unsupported subtype.

**UI decision (APPROVED):** the relationship label remains **Antonym**, and the filter control remains **Antonym Filter**. Keep the database property name `antonymMode`. The subtype is internal AI classification metadata: it may be shown as secondary explanatory detail in review/record views, but it must not replace the Antonym label or become a user-editable subtype selector.

## 7. Antonym Strength

**DECIDED:** Antonym Strength is fixed at 0. It is not a negative Similarity score.

## 8. Antonym Filter (`antonymMode`)

**DECIDED:**
- OFF: show normal Similarity relationships.
- ON: hide normal Similarity relationships and show only Antonym relationships.

## 9. Pair uniqueness and ownership

**APPROVED:** A–B and B–A are the same pair. The database/application must prevent more than one active Meaning Bond for an unordered Sense Node pair and more than one Wordform Bond for an unordered Word Profile pair.

Every Bond endpoint must belong to the same User. Backend enforcement is mandatory; frontend checks alone are insufficient.
