import { describe, expect, it } from "vitest";
import { selectRelevantGraphContext } from "./graph-context.js";
import type { ExistingGraphContext, IncomingWordInput } from "./analysis.contracts.js";

const incoming: IncomingWordInput[] = [{
  itemKey: "incoming-1",
  headword: "serendipity",
  lexicalType: "WORD",
  senses: [{ partOfSpeech: "NOUN", vietnameseMeaning: "sự tình cờ may mắn", definition: "finding something valuable by chance" }],
}];

describe("selectRelevantGraphContext", () => {
  it("returns a small graph in full without lexical filtering", () => {
    const graph: ExistingGraphContext = {
      profiles: [
        { id: "hot-profile", headword: "hot", lexicalType: "WORD", senses: [{ id: "hot-sense", partOfSpeech: "ADJECTIVE", vietnameseMeaning: "nóng" }] },
        { id: "cold-profile", headword: "cold", lexicalType: "WORD", senses: [{ id: "cold-sense", partOfSpeech: "ADJECTIVE", vietnameseMeaning: "lạnh" }] },
      ],
      meaningBonds: [{ id: "hot-cold", senseNodeAId: "hot-sense", senseNodeBId: "cold-sense", type: "ANTONYM", strength: 0 }],
      wordformBonds: [],
      clusters: [],
    };

    const selected = selectRelevantGraphContext(graph, incoming, 10_000);

    expect(selected).toEqual(graph);
    expect(selected.profiles.map((profile) => profile.headword)).toEqual(["hot", "cold"]);
    expect(selected.meaningBonds.map((bond) => bond.id)).toContain("hot-cold");
  });

  it("filters a large graph to a bounded relevant slice and keeps only valid related edges", () => {
    const profiles = Array.from({ length: 2_000 }, (_, index) => ({
      id: `profile-${index}`,
      headword: index === 1_999 ? "serendipity" : `unrelatedword${index}`,
      lexicalType: "WORD" as const,
      senses: [{
        id: `sense-${index}`,
        partOfSpeech: "NOUN" as const,
        vietnameseMeaning: index === 1_999 ? "sự tình cờ may mắn" : "một nghĩa không liên quan",
        definition: index === 1_999 ? "finding something valuable by chance" : "unrelated definition ".repeat(40),
        examples: Array.from({ length: 20 }, () => ({ sentence: "example ".repeat(80), translation: "translation ".repeat(80) })),
      }],
    }));
    const graph: ExistingGraphContext = {
      profiles,
      meaningBonds: [
        { id: "related", senseNodeAId: "sense-1999", senseNodeBId: "sense-1998", type: "SIMILARITY", strength: 80 },
        { id: "unrelated", senseNodeAId: "sense-0", senseNodeBId: "sense-1", type: "ANTONYM", strength: 0 },
      ],
      wordformBonds: [],
      clusters: [
        { id: "related-cluster", name: "Relevant", parentClusterId: null, senseNodeIds: ["sense-1999"] },
        { id: "unrelated-cluster", name: "Unrelated", parentClusterId: null, senseNodeIds: ["sense-0"] },
      ],
    };

    const selected = selectRelevantGraphContext(graph, incoming, 12_000);
    expect(selected.profiles.length).toBeLessThan(10);
    expect(selected.profiles.map((profile) => profile.id)).toContain("profile-1999");
    expect(selected.profiles.map((profile) => profile.id)).not.toContain("profile-0");
    expect(selected.isPartial).toBe(true);
    expect(selected.omittedSenseSummaries).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: "sense-0", headword: "unrelatedword0", meaning: "một nghĩa không liên quan" }),
    ]));
    expect(selected.meaningBonds.every((bond) =>
      selected.profiles.some((profile) => profile.senses.some((sense) => sense.id === bond.senseNodeAId)) &&
      selected.profiles.some((profile) => profile.senses.some((sense) => sense.id === bond.senseNodeBId)),
    )).toBe(true);
    expect(selected.clusters?.map((cluster) => cluster.id)).toEqual(["related-cluster"]);
    expect(new TextEncoder().encode(JSON.stringify(selected)).length).toBeLessThanOrEqual(12_000);
    // Filtering is for model context only; the caller's complete graph is unchanged.
    expect(graph.profiles).toHaveLength(2_000);
  // The large fixture can exceed the default 5s timeout on a slow CI runner.
  }, 30_000);

  it("prioritizes omitted sense summaries with a matching part of speech", () => {
    const graph: ExistingGraphContext = {
      profiles: Array.from({ length: 30 }, (_, index) => ({
        id: `profile-${index}`,
        headword: `word${index}`,
        lexicalType: "WORD" as const,
        senses: [{
          id: `sense-${index}`,
          partOfSpeech: (index === 0 ? "ADJECTIVE" : "NOUN") as "ADJECTIVE" | "NOUN",
          vietnameseMeaning: `meaning ${index}`,
        }],
      })),
      meaningBonds: [], wordformBonds: [], clusters: [],
    };

    const selected = selectRelevantGraphContext(graph, incoming, 700);

    expect(selected.isPartial).toBe(true);
    expect(selected.omittedSenseSummaries?.length).toBeGreaterThan(0);
    expect(selected.omittedSenseSummaries?.[0]).toMatchObject({
      id: "sense-1",
      partOfSpeech: "NOUN",
      lexicalType: "WORD",
    });
  });

  it("preserves a small graph even when it has no lexical matches", () => {
    const graph: ExistingGraphContext = {
      profiles: [{
        id: "profile-1", headword: "unrelated", lexicalType: "WORD",
        senses: [{ id: "sense-1", partOfSpeech: "NOUN", vietnameseMeaning: "không liên quan" }],
      }],
      meaningBonds: [], wordformBonds: [], clusters: [],
    };
    expect(selectRelevantGraphContext(graph, incoming)).toEqual(graph);
  });
});
