# 02 — Bond System

## 1. Definition

A Bond is a specific, typed relationship between two compatible entities. It must express a meaningful relationship rather than a broad or vague association.

## 2. Bond families

### Wordform Bond
Connects two Word Profiles when their lexical forms have a valid morphological or etymological relationship. See the Wordform Engine guide.

### Similarity Bond
Connects two Sense Nodes whose meanings are semantically close.

### Antonym Bond
Connects two Sense Nodes whose meanings are antonymous.

## 3. Directionality

Some relationships have directional subattributes. Direction must be explicit.

Examples of directional distinctions include:
- more specific / more general;
- stronger / weaker;
- more formal / less formal.

When direction is reversed, use the corresponding inverse label. Do not treat a directional relationship as symmetric when it is not.

The domain model stores directional labels together with their inverse labels, while retaining the explicit source and target Sense Node IDs on the Meaning Bond. This preserves direction without imposing an unapproved fixed taxonomy of directional attributes.

## 4. No transitive inference

If A is related to B, and B is related to C, the system must not infer that A is related to C without independent evidence.

## 5. M2 — Multiple Bonds (DECIDED)

For any unordered pair of Sense Nodes:
- at most one active Meaning Bond may exist;
- the active Bond is either Similarity or Antonym, never both;
- at most one active Similarity Bond may exist;
- at most one active Antonym Bond may exist.

During analysis, the AI may temporarily surface duplicate or conflicting proposals. It must detect and resolve these before they become active Bonds.

Resolution must not erase historical evidence, user corrections, or decision history. Implementations should distinguish temporary proposals from active Bonds.

## 6. Antonym presentation and type

Antonym is a separate Bond type, not a negative Similarity score.

The AI internally determines whether an antonym relationship is:
- Gradable;
- Complementary;
- Converse.

**UI decision (DECIDED):** the UI displays the relationship simply as **Anto**. Do not display the subtype or add a subtype explanation to the Bond UI.

## 7. Antonym Strength

**DECIDED:** Antonym Strength is fixed at 0. Do not reinterpret it as a negative Similarity score or introduce a variable Antonym Strength without approval.

## 8. Antonym Mode

**DECIDED:**
- OFF: show normal Similarity relationships.
- ON: hide normal Similarity relationships and show only Antonym relationships.
