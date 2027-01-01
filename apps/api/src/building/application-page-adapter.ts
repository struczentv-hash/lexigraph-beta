import { BadRequestException } from "@nestjs/common";

export const APPLICATION_PAGE_KEYS = ["VOCABULARY", "GRAPH"] as const;
export type ApplicationPageKey = (typeof APPLICATION_PAGE_KEYS)[number];

export function parseApplicationPageKey(value: string): ApplicationPageKey {
  if ((APPLICATION_PAGE_KEYS as readonly string[]).includes(value)) return value as ApplicationPageKey;
  throw new BadRequestException({
    code: "APPLICATION_PAGE_KEY_UNSUPPORTED",
    message: "Application Page key must be VOCABULARY or GRAPH.",
  });
}

/** Requires exactly one protected runtime region matching the application Page key. */
export function validateApplicationPageRegion(content: unknown, key: ApplicationPageKey): void {
  if (typeof content !== "object" || content === null || Array.isArray(content)) {
    throw new BadRequestException("Application Page content must be a structured Building Component tree.");
  }
  const root = (content as Record<string, unknown>).root;
  if (typeof root !== "object" || root === null || Array.isArray(root)) {
    throw new BadRequestException("Application Page content must contain a root Component.");
  }
  const regions: unknown[] = [];
  const visit = (node: unknown): void => {
    if (typeof node !== "object" || node === null || Array.isArray(node)) return;
    const item = node as Record<string, unknown>;
    if (item.type === "ApplicationRegion") regions.push(item);
    if (Array.isArray(item.children)) item.children.forEach(visit);
  };
  visit(root);
  if (regions.length !== 1) {
    throw new BadRequestException({
      code: "APPLICATION_PAGE_REGION_COUNT_INVALID",
      message: "An Application Page must contain exactly one protected ApplicationRegion Component.",
    });
  }
  const region = regions[0] as Record<string, unknown>;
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