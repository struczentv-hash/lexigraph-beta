import type {
  ExistingGraphContext,
  ExistingProfileContext,
  IncomingWordInput,
} from "./analysis.contracts.js";

const STOP_WORDS = new Set([
  "about", "after", "again", "also", "because", "before", "being", "between", "could",
  "from", "have", "into", "more", "most", "other", "over", "same", "some", "such",
  "than", "that", "their", "there", "these", "they", "this", "those", "through", "with",
]);

function tokens(value: string): Set<string> {
  return new Set(
    value.toLocaleLowerCase("en-US")
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .split(/[^\p{L}\p{N}]+/u)
      .filter((part) => part.length > 2 && !STOP_WORDS.has(part)),
  );
}

function profileText(profile: ExistingProfileContext): string {
  return [
    profile.headword,
    ...profile.senses.flatMap((sense) => [
      sense.definition ?? "",
      sense.vietnameseMeaning,
      sense.context ?? "",
      sense.register ?? "",
      sense.connotation ?? "",
      sense.intensity ?? "",
      ...(sense.examples ?? []).flatMap((example) => [example.sentence, example.translation ?? ""]),
    ]),
  ].join(" ");
}

function truncate(value: string | null | undefined, max = 400): string | null | undefined {
  if (typeof value !== "string" || value.length <= max) return value;
  return value.slice(0, max);
}

function compactProfile(profile: ExistingProfileContext, exactHeadword: boolean): ExistingProfileContext {
  const senseLimit = exactHeadword ? 20 : 8;
  return {
    ...profile,
    headword: truncate(profile.headword, 200) ?? profile.headword,
    senses: profile.senses.slice(0, senseLimit).map((sense) => ({
      ...sense,
      definition: truncate(sense.definition),
      vietnameseMeaning: truncate(sense.vietnameseMeaning, 500) ?? sense.vietnameseMeaning,
      context: truncate(sense.context),
      register: truncate(sense.register, 120),
      connotation: truncate(sense.connotation, 200),
      intensity: truncate(sense.intensity, 120),
      examples: (sense.examples ?? []).slice(0, 2).map((example) => ({
        sentence: truncate(example.sentence, 300) ?? example.sentence,
        translation: truncate(example.translation, 300),
      })),
    })),
  };
}

/**
 * Select a bounded, lexically relevant graph slice for the model prompt.
 * The worker retains the complete graph separately for authoritative server-side validation.
 */
export function selectRelevantGraphContext(
  graph: ExistingGraphContext,
  incomingItems: IncomingWordInput[],
  maxGraphCharacters = 60_000,
): ExistingGraphContext {
  // Preserve the complete graph verbatim whenever it already fits. Lexical overlap is
  // only a fallback for genuinely oversized graphs; semantic opposites/synonyms need
  // not share any surface tokens.
  if (new TextEncoder().encode(JSON.stringify(graph)).length <= maxGraphCharacters) return graph;

  const incomingHeadwords = incomingItems.map((item) => item.headword.trim().toLocaleLowerCase("en-US"));
  const incomingTokens = new Set(incomingItems.flatMap((item) => [
    ...tokens(item.headword),
    ...item.senses.flatMap((sense) => [
      ...tokens(sense.vietnameseMeaning),
      ...tokens(sense.definition ?? ""),
      ...tokens(sense.context ?? ""),
    ]),
  ]));

  const lexicalMatches = graph.profiles.map((profile) => {
    const normalizedHeadword = profile.headword.trim().toLocaleLowerCase("en-US");
    const exact = incomingHeadwords.includes(normalizedHeadword);
    const profileTokens = tokens(profileText(profile));
    let overlap = 0;
    for (const token of profileTokens) if (incomingTokens.has(token)) overlap += 1;
    return { profile, exact, score: (exact ? 10_000 : 0) + overlap };
  }).filter((entry) => entry.score > 0);
  const lexicalProfileIds = new Set(lexicalMatches.map((entry) => entry.profile.id));
  const senseToProfileId = new Map<string, string>();
  for (const profile of graph.profiles) {
    for (const sense of profile.senses) senseToProfileId.set(sense.id, profile.id);
  }
  const neighborProfileIds = new Set<string>();
  for (const bond of graph.meaningBonds) {
    const left = senseToProfileId.get(bond.senseNodeAId);
    const right = senseToProfileId.get(bond.senseNodeBId);
    if (left && right && lexicalProfileIds.has(left)) neighborProfileIds.add(right);
    if (left && right && lexicalProfileIds.has(right)) neighborProfileIds.add(left);
  }
  for (const bond of graph.wordformBonds) {
    if (lexicalProfileIds.has(bond.wordProfileAId)) neighborProfileIds.add(bond.wordProfileBId);
    if (lexicalProfileIds.has(bond.wordProfileBId)) neighborProfileIds.add(bond.wordProfileAId);
  }
  const scoreById = new Map(lexicalMatches.map((entry) => [entry.profile.id, entry]));
  const ranked = graph.profiles.flatMap((profile) => {
    const lexical = scoreById.get(profile.id);
    if (lexical) return [lexical];
    return neighborProfileIds.has(profile.id) ? [{ profile, exact: false, score: 1 }] : [];
  }).sort((a, b) => b.score - a.score || a.profile.id.localeCompare(b.profile.id)).slice(0, 40);

  const selectedProfiles: ExistingProfileContext[] = [];
  for (const entry of ranked) {
    const candidate = compactProfile(entry.profile, entry.exact);
    const proposed = [...selectedProfiles, candidate];
    if (new TextEncoder().encode(JSON.stringify(proposed)).length > maxGraphCharacters) continue;
    selectedProfiles.push(candidate);
  }

  const profileIds = new Set(selectedProfiles.map((profile) => profile.id));
  const senseIds = new Set(selectedProfiles.flatMap((profile) => profile.senses.map((sense) => sense.id)));
  const meaningBonds = graph.meaningBonds.filter((bond) =>
    senseIds.has(bond.senseNodeAId) && senseIds.has(bond.senseNodeBId),
  ).slice(0, 300);
  const wordformBonds = graph.wordformBonds.filter((bond) =>
    profileIds.has(bond.wordProfileAId) && profileIds.has(bond.wordProfileBId),
  ).slice(0, 200);
  const clusters = (graph.clusters ?? []).filter((cluster) =>
    cluster.senseNodeIds.some((senseId) => senseIds.has(senseId)),
  ).slice(0, 30).map((cluster) => ({
    ...cluster,
    description: truncate(cluster.description, 500),
    senseNodeIds: cluster.senseNodeIds.filter((senseId) => senseIds.has(senseId)).slice(0, 100),
  }));

  // Related edges and clusters are secondary context. If they push the serialized graph
  // over budget, progressively drop the lowest-ranked profiles and recompute their edges.
  let result: ExistingGraphContext = { profiles: selectedProfiles, meaningBonds, wordformBonds, clusters };
  while (selectedProfiles.length > 0 && new TextEncoder().encode(JSON.stringify(result)).length > maxGraphCharacters) {
    selectedProfiles.pop();
    const keptProfileIds = new Set(selectedProfiles.map((profile) => profile.id));
    const keptSenseIds = new Set(selectedProfiles.flatMap((profile) => profile.senses.map((sense) => sense.id)));
    result = {
      profiles: [...selectedProfiles],
      meaningBonds: meaningBonds.filter((bond) => keptSenseIds.has(bond.senseNodeAId) && keptSenseIds.has(bond.senseNodeBId)),
      wordformBonds: wordformBonds.filter((bond) => keptProfileIds.has(bond.wordProfileAId) && keptProfileIds.has(bond.wordProfileBId)),
      clusters: clusters.filter((cluster) => cluster.senseNodeIds.some((senseId) => keptSenseIds.has(senseId)))
        .map((cluster) => ({ ...cluster, senseNodeIds: cluster.senseNodeIds.filter((senseId) => keptSenseIds.has(senseId)) })),
    };
  }
  // Keep a compact index of senses omitted from the detailed graph slice. This gives
  // the model visibility into the rest of the user's vocabulary without pretending
  // that those entries have full definitions or relationship context.
  const omittedSenseSummaries: NonNullable<ExistingGraphContext["omittedSenseSummaries"]> = [];
  const includedSenseIds = new Set(result.profiles.flatMap((profile) => profile.senses.map((sense) => sense.id)));
  const partialResult: ExistingGraphContext = {
    ...result,
    isPartial: true,
    omittedSenseSummaries,
  };
  const incomingPartsOfSpeech = new Set(incomingItems.flatMap((item) => item.senses.map((sense) => sense.partOfSpeech)));
  const incomingLexicalTypes = new Set(incomingItems.map((item) => item.lexicalType));
  const incomingSummaryTokens = new Set(incomingItems.flatMap((item) => [
    ...tokens(item.headword),
    ...item.senses.flatMap((sense) => tokens(sense.vietnameseMeaning)),
  ]));
  const summaryCandidates = graph.profiles.flatMap((profile) => profile.senses
    .filter((sense) => !includedSenseIds.has(sense.id))
    .map((sense) => {
      const summaryText = [profile.headword, sense.vietnameseMeaning];
      const overlap = [...tokens(summaryText.join(" "))].filter((token) => incomingSummaryTokens.has(token)).length;
      const samePartOfSpeech = incomingPartsOfSpeech.has(sense.partOfSpeech);
      const sameLexicalType = incomingLexicalTypes.has(profile.lexicalType);
      const exactHeadword = incomingHeadwords.includes(profile.headword.trim().toLocaleLowerCase("en-US"));
      // POS is a strong and deterministic first signal; lexical type and direct
      // lexical overlap refine ordering without excluding potentially useful senses.
      const relevance = (samePartOfSpeech ? 1_000 : 0) +
        (sameLexicalType ? 100 : 0) + (exactHeadword ? 10_000 : 0) + overlap;
      return {
        relevance,
        summary: {
          id: sense.id,
          headword: truncate(profile.headword, 120) ?? profile.headword,
          partOfSpeech: sense.partOfSpeech,
          lexicalType: profile.lexicalType,
          meaning: truncate(sense.vietnameseMeaning, 180) ?? "",
        },
      };
    }))
    .sort((a, b) => b.relevance - a.relevance ||
      a.summary.headword.localeCompare(b.summary.headword) ||
      a.summary.id.localeCompare(b.summary.id));
  for (const candidate of summaryCandidates) {
    omittedSenseSummaries.push(candidate.summary);
    if (new TextEncoder().encode(JSON.stringify(partialResult)).length > maxGraphCharacters) {
      omittedSenseSummaries.pop();
      break;
    }
  }
  return partialResult;
}
