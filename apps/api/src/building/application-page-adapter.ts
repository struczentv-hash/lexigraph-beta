import { BadRequestException } from "@nestjs/common";

export const APPLICATION_PAGE_KEYS = ["VOCABULARY", "GRAPH"] as const;
export type ApplicationPageKey = (typeof APPLICATION_PAGE_KEYS)[number];

export const VOCABULARY_FUNCTIONAL_BLOCKS = [
  "VocabularyPageTitle",
  "VocabularyWordList",
  "VocabularyAddEditForm",
  "VocabularySelectedWord",
  "VocabularySenseList",
] as const;

export function parseApplicationPageKey(value: string): ApplicationPageKey {
  if ((APPLICATION_PAGE_KEYS as readonly string[]).includes(value)) return value as ApplicationPageKey;
  throw new BadRequestException({
    code: "APPLICATION_PAGE_KEY_UNSUPPORTED",
    message: "Application Page key must be VOCABULARY or GRAPH.",
  });
}

function vocabularyBlocks(prefix: string): Record<string, unknown>[] {
  const ids = VOCABULARY_FUNCTIONAL_BLOCKS.map((_, index) => prefix + "-block-" + (index + 1));
  return [
    { id: ids[0], type: "VocabularyPageTitle", props: { width: "100%", hidden: false }, children: [] },
    {
      id: prefix + "-layout-row", type: "Row", props: { width: "100%", gap: "24px", align: "start" },
      children: [
        { id: ids[1], type: "VocabularyWordList", props: { width: "320px", hidden: false }, children: [] },
        {
          id: prefix + "-detail-column", type: "Column", props: { width: "70%", gap: "16px" }, responsiveProps: { mobile: { width: "100%" } },
          children: [
            { id: ids[2], type: "VocabularyAddEditForm", props: { width: "100%", hidden: false }, children: [] },
            { id: ids[3], type: "VocabularySelectedWord", props: { width: "100%", hidden: false }, children: [] },
            { id: ids[4], type: "VocabularySenseList", props: { width: "100%", hidden: false }, children: [] },
          ],
        },
      ],
    },
  ];
}
export function createVocabularyPageContent(): Record<string, unknown> {
  return {
    schemaVersion: 1,
    root: {
      id: "vocabulary-page-root",
      type: "Section",
      props: { width: "100%", padding: "0px" },
      children: vocabularyBlocks("vocabulary"),
    },
  };
}

/** Converts only the protected legacy runtime slot; all surrounding tree nodes are retained. */
export function migrateLegacyVocabularyRegion(content: unknown): { content: Record<string, unknown>; changed: boolean } {
  if (typeof content !== "object" || content === null || Array.isArray(content)) {
    throw new BadRequestException("Application Page content must be a structured Building Component tree.");
  }
  const source = content as Record<string, unknown>;
  const root = source.root;
  let changed = false;

  const visit = (raw: unknown): Record<string, unknown> => {
    if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return raw as Record<string, unknown>;
    const node = raw as Record<string, unknown>;
    if (node.type === "ApplicationRegion" && (node.props as Record<string, unknown> | undefined)?.regionKey === "VOCABULARY") {
      changed = true;
      const prefix = String(node.id ?? "vocabulary-legacy-region") + "-converted";
      const blocks = vocabularyBlocks(prefix);
      return { id: prefix, type: "Section", props: { width: "100%", padding: "0px" }, children: blocks };
    }
    const children = Array.isArray(node.children) ? node.children.map(visit) : node.children;
    return children === node.children ? node : { ...node, children };
  };
  let nextRoot = visit(root);
  if (changed && (nextRoot as Record<string, unknown>).type === "Section" && (nextRoot as Record<string, unknown>).id === "vocabulary-legacy-region-converted") {
    nextRoot = { ...(nextRoot as Record<string, unknown>), id: "vocabulary-page-root" };
  }
  return { content: { ...source, root: nextRoot }, changed };
}

/** Accepts the one legacy slot during migration or the complete five-block Vocabulary asset tree. */
export function validateApplicationPageRegion(content: unknown, key: ApplicationPageKey): void {
  if (typeof content !== "object" || content === null || Array.isArray(content)) {
    throw new BadRequestException("Application Page content must be a structured Building Component tree.");
  }
  const root = (content as Record<string, unknown>).root;
  if (typeof root !== "object" || root === null || Array.isArray(root)) {
    throw new BadRequestException("Application Page content must contain a root Component.");
  }
  const regions: Record<string, unknown>[] = [];
  const assets: string[] = [];
  const visit = (raw: unknown): void => {
    if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return;
    const node = raw as Record<string, unknown>;
    if (node.type === "ApplicationRegion") regions.push(node);
    if (typeof node.type === "string" && (VOCABULARY_FUNCTIONAL_BLOCKS as readonly string[]).includes(node.type)) assets.push(node.type);
    if (Array.isArray(node.children)) node.children.forEach(visit);
  };
  visit(root);
  if (key === "VOCABULARY" && assets.length === VOCABULARY_FUNCTIONAL_BLOCKS.length &&
      VOCABULARY_FUNCTIONAL_BLOCKS.every(type => assets.filter(item => item === type).length === 1) && regions.length === 0) return;
  if (regions.length !== 1 || assets.length !== 0) {
    throw new BadRequestException({
      code: "APPLICATION_PAGE_ASSETS_INVALID",
      message: key === "VOCABULARY"
        ? "Vocabulary Page must contain each of its five registered functional blocks exactly once."
        : "An Application Page must contain exactly one protected ApplicationRegion Component.",
    });
  }
  const region = regions[0];
  const props = region.props;
  if (Array.isArray(region.children) && region.children.length > 0) {
    throw new BadRequestException("A protected ApplicationRegion cannot contain editable child Components.");
  }
  if (typeof props !== "object" || props === null || Array.isArray(props) || (props as Record<string, unknown>).regionKey !== key) {
    throw new BadRequestException({
      code: "APPLICATION_PAGE_REGION_KEY_MISMATCH",
      message: "The protected ApplicationRegion key must match the bound application Page key.",
    });
  }
  if ((props as Record<string, unknown>).hidden === true) {
    throw new BadRequestException("A protected ApplicationRegion cannot be hidden in the Published Page.");
  }
}
