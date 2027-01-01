import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { createHash, randomUUID } from "node:crypto";
import { Prisma } from "../generated/prisma/client.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { getBuildingPropertyDefaults, getBuildingPropertySchema, validateBuildingProperties } from "./building-property-schema.js";
import { snapshotBuildingStateDefinition, validateAdminPropertyDefaults, validateBuildingStateDefinition, validateStateDefinitionForComponent, type BuildingStateDefinition } from "./building-configuration.js";
import { validateBuildingAction, validateBuildingDataBinding } from "./building-action-registry.js";
import { validateComponentStateConfig } from "./building-state-runtime.js";
import { APPLICATION_PAGE_KEYS, createVocabularyPageContent, migrateLegacyVocabularyRegion, parseApplicationPageKey, validateApplicationPageRegion } from "./application-page-adapter.js";

const COMPONENTS = new Set([
  "Section", "Container", "Column", "Row", "Grid", "Stack", "Spacer",
  "Text", "Heading", "Image", "Icon", "Divider", "Badge", "Link",
  "Button", "Input", "Select", "Empty State", "Error State", "ApplicationRegion",
  "VocabularyPageTitle", "VocabularyWordList", "VocabularyAddEditForm", "VocabularySelectedWord", "VocabularySenseList",
]);
const MAX_NODES = 500;
const MAX_DEPTH = 30;

type JsonObject = Record<string, unknown>;
function object(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
export function validateBuildingContent(value: unknown): asserts value is JsonObject {
  if (!object(value) || value.schemaVersion !== 1 || !object(value.root)) {
    throw new BadRequestException("Page content must use schemaVersion 1 and contain a root component.");
  }
  let count = 0;
  const ids = new Set<string>();
  const visit = (node: unknown, depth: number): void => {
    if (!object(node)) throw new BadRequestException("Every component must be an object.");
    count += 1;
    if (count > MAX_NODES || depth > MAX_DEPTH) throw new BadRequestException("Page exceeds component resource limits.");
    if (typeof node.id !== "string" || !/^[A-Za-z0-9_-]{1,80}$/.test(node.id) || ids.has(node.id)) {
      throw new BadRequestException("Component IDs must be unique, non-empty and at most 80 safe characters.");
    }
    ids.add(node.id);
    if (typeof node.type !== "string" || !COMPONENTS.has(node.type)) {
      throw new BadRequestException("Unsupported V1 component type.");
    }
    if (!object(node.props ?? {})) throw new BadRequestException("Component props must be an object.");
    const props = (node.props ?? {}) as JsonObject;
    validateBuildingProperties(node.id, node.type, props);
    if (node.responsiveProps !== undefined) {
      if (!object(node.responsiveProps) || Object.keys(node.responsiveProps).some(key => !["tablet", "mobile"].includes(key))) {
        throw new BadRequestException({ code: "BUILDING_RESPONSIVE_INVALID", message: `Component ${node.id} has invalid responsive overrides.`, componentId: node.id });
      }
      for (const [breakpoint, override] of Object.entries(node.responsiveProps)) {
        if (!object(override)) throw new BadRequestException({ code: "BUILDING_RESPONSIVE_INVALID", message: `Component ${node.id} has invalid ${breakpoint} overrides.`, componentId: node.id, breakpoint });
        validateBuildingProperties(node.id, node.type, override);
      }
    }
    if (node.stateConfig !== undefined) validateComponentStateConfig(node.id, node.type, node.stateConfig);
    if (node.action !== undefined) {
      if (node.type !== "Button") throw new BadRequestException({ code: "BUILDING_ACTION_COMPONENT_UNSUPPORTED", message: `Component ${node.id} cannot host an Action; only Button is supported.`, componentId: node.id });
      if (!object(node.action) || Object.keys(node.action).some(key => !["id", "input"].includes(key))
        || typeof node.action.id !== "string") {
        throw new BadRequestException({ code: "BUILDING_ACTION_INVALID", message: `Component ${node.id} has an invalid Action reference.`, componentId: node.id });
      }
      validateBuildingAction(node.action.id, "ADMIN", node.action.input ?? {});
    }
    if (node.bindings !== undefined) {
      if (!Array.isArray(node.bindings)) {
        throw new BadRequestException({ code: "BUILDING_BINDING_INVALID", message: `Component ${node.id} bindings must be an array.`, componentId: node.id });
      }
      const schema = getBuildingPropertySchema(node.type);
      for (const binding of node.bindings) {
        if (!object(binding) || Object.keys(binding).some(key => !["property", "bindingId"].includes(key))
          || typeof binding.property !== "string" || typeof binding.bindingId !== "string"
          || !schema[binding.property] || !["String", "DataBindingReference"].includes(schema[binding.property].type)) {
          throw new BadRequestException({ code: "BUILDING_BINDING_INVALID", message: `Component ${node.id} has an invalid Data Binding target.`, componentId: node.id });
        }
        validateBuildingDataBinding(binding.bindingId, schema[binding.property].type, "ADMIN");
      }
    }
    for (const key of Object.keys(props)) {
      if (/^on[A-Z]/.test(key) || ["dangerouslysetinnerhtml", "html", "script", "javascript"].includes(key.toLowerCase())) {
        throw new BadRequestException("Executable or raw HTML component properties are not allowed.");
      }
    }
    if (node.notes !== undefined && (typeof node.notes !== "string" || node.notes.length > 2000)) {
      throw new BadRequestException("Component notes must be plain text up to 2,000 characters.");
    }
    if (node.children !== undefined && !Array.isArray(node.children)) {
      throw new BadRequestException("Component children must be an array.");
    }
    for (const child of (node.children ?? []) as unknown[]) visit(child, depth + 1);
  };
  visit(value.root, 0);
}
export function nextVariationName(requestedName: string, existingNames: string[]): string {
  const clean = requestedName.trim();
  if (!clean) throw new BadRequestException("Variation name is required.");
  const names = new Set(existingNames);
  if (!names.has(clean)) return clean;
  const base = clean.replace(/ \(\d+\)$/, "");
  let suffix = 2;
  while (names.has(`${base} (${suffix})`)) suffix += 1;
  return `${base} (${suffix})`;
}
export function isSerializationConflict(error: unknown): boolean {
  return object(error) && error.code === "P2034";
}
export function isUniqueConstraintConflict(error: unknown): boolean {
  return object(error) && error.code === "P2002";
}

function slugify(value: string): string {
  return value.normalize("NFKD").toLowerCase().replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70);
}


export function collectBuildingPageLinkTargets(value: unknown): string[] {
  validateBuildingContent(value);
  const slugs = new Set<string>();
  const visit = (node: unknown): void => {
    if (!object(node)) return;
    if (node.type === "Link" && object(node.props) && node.props.targetSlug !== undefined) {
      const slug = node.props.targetSlug;
      if (typeof slug !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(slug) || slug.length > 80) {
        throw new BadRequestException("Page Link target must be a valid internal Page slug.");
      }
      slugs.add(slug);
    }
    for (const child of (node.children ?? []) as unknown[]) visit(child);
  };
  visit((value as JsonObject).root);
  return [...slugs];
}

export function assertPublishedNavigationTarget(
  page: { id: string; activeVersionNumber: number | null } | null,
): asserts page is { id: string; activeVersionNumber: number } {
  if (!page || page.activeVersionNumber === null) {
    throw new BadRequestException("A Navigation Trigger can target only an already-published Page.");
  }
}

export function assertExistingBuildingPageDraft(
  page: { id: string; draft: { id: string; pageId: string } | null } | null,
): asserts page is { id: string; draft: { id: string; pageId: string } } {
  if (!page) throw new NotFoundException("Page not found.");
  if (!page.draft) throw new BadRequestException({
    code: "BUILDING_EDIT_DRAFT_REQUIRED",
    message: "This Page does not have an existing Draft and cannot be opened in Edit Page mode.",
  });
  if (page.draft.pageId !== page.id) {
    throw new ConflictException({
      code: "BUILDING_EDIT_DRAFT_IDENTITY_MISMATCH",
      message: "The Page Draft identity does not match the requested Page.",
    });
  }
}

export function assertBuildingActionTargets(targetSlugs: string[], publishedSlugs: string[]): void {
  const published = new Set(publishedSlugs);
  for (const slug of targetSlugs) {
    if (!published.has(slug)) throw new BadRequestException({
      code: "BUILDING_ACTION_TARGET_UNAVAILABLE",
      message: `Action A001 target "${slug}" does not resolve to a published Page.`,
      actionId: "A001",
      slug,
    });
  }
}

export function validateNavigationTriggerLabel(label: string): string {
  const clean = label.trim();
  if (!clean || clean.length > 60) throw new BadRequestException("Trigger label must contain 1–60 characters.");
  return clean;
}

export function validateNavigationTriggerOrder(ids: string[], existingIds: string[]): string[] {
  if (new Set(ids).size !== ids.length) throw new BadRequestException("Trigger order contains duplicate IDs.");
  const known = new Set(existingIds);
  if (ids.length !== known.size || ids.some(id => !known.has(id))) {
    throw new ConflictException("Navigation Triggers changed. Reload before reordering.");
  }
  return ids;
}

@Injectable()
export class BuildingService {
  constructor(private readonly prisma: PrismaService) {}
  
  private async getBuildingConfiguration() {
    return this.prisma.buildingConfiguration.upsert({ where: { id: "global" }, update: {}, create: { id: "global" } });
  }

  async getPropertyDefaults() {
    const config = await this.getBuildingConfiguration();
    return { revision: config.revision, defaults: config.propertyDefaults };
  }

  async updatePropertyDefaults(componentType: string, values: unknown, expectedRevision: number) {
    validateAdminPropertyDefaults(componentType, values);
    if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 1) throw new BadRequestException("expectedRevision must be a positive integer.");
    return this.prisma.$transaction(async tx => {
      const config = await tx.buildingConfiguration.upsert({ where: { id: "global" }, update: {}, create: { id: "global" } });
      if (config.revision !== expectedRevision) throw new ConflictException("Building configuration changed. Reload before saving.");
      const current = object(config.propertyDefaults) ? config.propertyDefaults : {};
      const next = { ...current, [componentType]: values } as Prisma.InputJsonValue;
      const changed = await tx.buildingConfiguration.updateMany({ where: { id: "global", revision: expectedRevision }, data: { propertyDefaults: next, revision: { increment: 1 } } });
      if (changed.count !== 1) throw new ConflictException("Building configuration changed during save. Reload before saving.");
      const saved = await tx.buildingConfiguration.findUniqueOrThrow({ where: { id: "global" } });
      return { revision: saved.revision, defaults: saved.propertyDefaults };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  async resolveComponentDefaults(componentType: string, reusableValues: Record<string, unknown> = {}) {
    const config = await this.getBuildingConfiguration();
    const defaults = object(config.propertyDefaults) ? config.propertyDefaults : {};
    const admin = object(defaults[componentType]) ? defaults[componentType] as Record<string, unknown> : {};
    return getBuildingPropertyDefaults(componentType, admin, reusableValues);
  }

  async listStateDefinitions() {
    const config = await this.getBuildingConfiguration();
    return { revision: config.revision, definitions: Array.isArray(config.stateDefinitions) ? config.stateDefinitions : [] };
  }

  async saveStateDefinition(value: unknown, expectedVersion: number) {
    if (!Number.isSafeInteger(expectedVersion) || expectedVersion < 0) throw new BadRequestException("expectedVersion must be a non-negative integer.");
    const candidate = { ...(object(value) ? value : {}), version: expectedVersion + 1 };
    validateBuildingStateDefinition(candidate);
    return this.prisma.$transaction(async tx => {
      const config = await tx.buildingConfiguration.upsert({ where: { id: "global" }, update: {}, create: { id: "global" } });
      const definitions = Array.isArray(config.stateDefinitions) ? config.stateDefinitions as unknown[] : [];
      const index = definitions.findIndex(item => object(item) && item.id === candidate.id);
      if ((index < 0 && expectedVersion !== 0) || (index >= 0 && (!object(definitions[index]) || definitions[index].version !== expectedVersion))) throw new ConflictException("State Definition changed. Reload before saving.");
      const next = [...definitions];
      if (index < 0) next.push(candidate); else next[index] = candidate;
      const changed = await tx.buildingConfiguration.updateMany({ where: { id: "global", revision: config.revision }, data: { stateDefinitions: next as Prisma.InputJsonValue, revision: { increment: 1 } } });
      if (changed.count !== 1) throw new ConflictException("Building configuration changed during save. Reload before saving.");
      const saved = await tx.buildingConfiguration.findUniqueOrThrow({ where: { id: "global" } });
      return { revision: saved.revision, definitions: saved.stateDefinitions, savedDefinition: candidate };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  async deleteStateDefinition(id: string, expectedVersion: number) {
    if (!Number.isSafeInteger(expectedVersion) || expectedVersion < 1) throw new BadRequestException("expectedVersion must be a positive integer.");
    return this.prisma.$transaction(async tx => {
      const config = await tx.buildingConfiguration.upsert({ where: { id: "global" }, update: {}, create: { id: "global" } });
      const definitions = Array.isArray(config.stateDefinitions) ? config.stateDefinitions as unknown[] : [];
      const found = definitions.find(item => object(item) && item.id === id);
      if (!object(found)) throw new NotFoundException("State Definition not found.");
      if (found.version !== expectedVersion) throw new ConflictException("State Definition changed. Reload before deleting.");
      const next = definitions.filter(item => !object(item) || item.id !== id);
      const changed = await tx.buildingConfiguration.updateMany({ where: { id: "global", revision: config.revision }, data: { stateDefinitions: next as Prisma.InputJsonValue, revision: { increment: 1 } } });
      if (changed.count !== 1) throw new ConflictException("Building configuration changed during delete. Reload before retrying.");
      return { success: true as const, revision: config.revision + 1 };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  async adoptStateDefinition(adminId: string, pageId: string, componentId: string, definitionId: string, expectedRevision: number) {
    const config = await this.getBuildingConfiguration();
    const definitions = Array.isArray(config.stateDefinitions) ? config.stateDefinitions : [];
    const raw = definitions.find(item => object(item) && item.id === definitionId);
    if (!object(raw)) throw new NotFoundException("State Definition not found.");
    const definition = raw as unknown as BuildingStateDefinition;
    const page = await this.get(pageId);
    if (!page.draft || !object(page.draft.content) || !object(page.draft.content.root)) throw new NotFoundException("Page Draft not found.");
    const content = JSON.parse(JSON.stringify(page.draft.content)) as JsonObject;
    let target: JsonObject | undefined;
    const visit = (node: unknown): void => {
      if (!object(node)) return;
      if (node.id === componentId) target = node;
      for (const child of (Array.isArray(node.children) ? node.children : [])) visit(child);
    };
    visit(content.root);
    if (!target || typeof target.type !== "string") throw new NotFoundException("Component not found in Draft.");
    validateStateDefinitionForComponent(definition, target.type);
    const stateConfig = object(target.stateConfig) ? target.stateConfig : {};
    const custom = Array.isArray(stateConfig.custom) ? stateConfig.custom.filter(item => !object(item) || item.sourceDefinitionId !== definition.id) : [];
    target.stateConfig = { ...stateConfig, custom: [...custom, snapshotBuildingStateDefinition(definition)] };
    return this.saveDraft(adminId, pageId, content, expectedRevision);
  }


  async list() {
    return this.prisma.buildingPage.findMany({
      orderBy: { updatedAt: "desc" },
      include: { draft: { select: { revision: true, updatedAt: true } } },
    });
  }

  async create(adminId: string, title: string) {
    const clean = title.trim();
    if (!clean || clean.length > 100) throw new BadRequestException("Page title must contain 1–100 characters.");
    const base = slugify(clean);
    if (!base) throw new BadRequestException("Page title must contain letters or numbers.");
    const slug = base + "-" + randomUUID().slice(0, 8);
    const content = {
      schemaVersion: 1,
      root: { id: "root", type: "Section", props: { background: "#FFFFFF" }, children: [] },
    } as Prisma.InputJsonValue;
    return this.prisma.$transaction(async tx => {
      const page = await tx.buildingPage.create({ data: { title: clean, slug, createdByAdminId: adminId } });
      const draft = await tx.buildingPageDraft.create({
        data: { pageId: page.id, content, updatedByAdminId: adminId },
      });
      return { ...page, draft };
    });
  }

  async listDefinitions() {
    return this.prisma.buildingReusableDefinition.findMany({
      orderBy: [{ parentDefinitionId: "asc" }, { name: "asc" }],
    });
  }

  async createDefinition(adminId: string, name: string, description: string | null, content: unknown, parentDefinitionId: string | null = null) {
    const requestedName = name.trim();
    if (!requestedName || requestedName.length > 80) throw new BadRequestException("Reusable Component name must contain 1–80 characters.");
    validateBuildingContent(content);
    try {
      return await this.prisma.$transaction(async tx => {
        if (parentDefinitionId) {
          const parent = await tx.buildingReusableDefinition.findUnique({
            where: { id: parentDefinitionId }, select: { id: true, parentDefinitionId: true },
          });
          if (!parent || parent.parentDefinitionId !== null) {
            throw new BadRequestException("A Custom Variation must reference an existing parent Definition, not another Variation.");
          }
        }
        let clean = requestedName;
        if (parentDefinitionId) {
          const siblings = await tx.buildingReusableDefinition.findMany({
            where: { parentDefinitionId }, select: { name: true },
          });
          clean = nextVariationName(clean, siblings.map(item => item.name));
        }
        return tx.buildingReusableDefinition.create({
          data: {
            name: clean,
            description: description?.trim() || null,
            content: content as Prisma.InputJsonValue,
            createdByAdminId: adminId,
            parentDefinitionId,
          },
        });
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error) {
      if (error instanceof ConflictException) throw error;
      if (isSerializationConflict(error)) {
        throw new ConflictException("Reusable Components changed concurrently. Retry the operation.");
      }
      throw error;
    }
  }

  async updateDefinition(id: string, name: string, description: string | null, content: unknown) {
    const clean = name.trim();
    if (!clean || clean.length > 80) throw new BadRequestException("Reusable Component name must contain 1–80 characters.");
    validateBuildingContent(content);
    try {
      return await this.prisma.$transaction(async tx => {
        const existing = await tx.buildingReusableDefinition.findUnique({
          where: { id }, select: { id: true, parentDefinitionId: true },
        });
        if (!existing) throw new NotFoundException("Reusable Component definition not found.");
        let finalName = clean;
        if (existing.parentDefinitionId) {
          const siblings = await tx.buildingReusableDefinition.findMany({
            where: { parentDefinitionId: existing.parentDefinitionId, id: { not: id } },
            select: { name: true },
          });
          finalName = nextVariationName(clean, siblings.map(item => item.name));
        }
        return tx.buildingReusableDefinition.update({
          where: { id },
          data: { name: finalName, description: description?.trim() || null, content: content as Prisma.InputJsonValue },
        });
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error) {
      if (error instanceof ConflictException) throw error;
      if (isSerializationConflict(error)) {
        throw new ConflictException("Reusable Components changed concurrently. Reload and retry the edit.");
      }
      throw error;
    }
  }

  async deleteDefinition(id: string) {
    const deleted = await this.prisma.buildingReusableDefinition.deleteMany({ where: { id } });
    if (deleted.count !== 1) throw new NotFoundException("Reusable Component definition not found.");
    return { success: true as const };
  }

  async updateSettings(id: string, title: string, exposure: "NAVIGATION" | "PAGE_LINK" | "UNLISTED") {
    const clean = title.trim();
    if (!clean || clean.length > 100) throw new BadRequestException("Page title must contain 1–100 characters.");
    const exists = await this.prisma.buildingPage.findUnique({ where: { id }, select: { id: true } });
    if (!exists) throw new NotFoundException("Page not found.");
    return this.prisma.buildingPage.update({ where: { id }, data: { title: clean, exposure } });
  }

  async get(id: string) {
    const page = await this.prisma.buildingPage.findUnique({
      where: { id }, include: { draft: true, versions: { orderBy: { versionNumber: "desc" }, take: 10 } },
    });
    if (!page) throw new NotFoundException("Page not found.");
    return page;
  }

  async resolveExistingPageForEdit(id: string) {
    const page = await this.prisma.buildingPage.findUnique({
      where: { id },
      include: { draft: true },
    });
    assertExistingBuildingPageDraft(page);
    validateBuildingContent(page.draft.content);
    await this.validateBuildingReferences(page.draft.content);
    const pageLinkTargets = collectBuildingPageLinkTargets(page.draft.content);
    if (pageLinkTargets.length) {
      const targets = await this.prisma.buildingPage.findMany({
        where: { slug: { in: pageLinkTargets } },
        select: { slug: true, exposure: true, activeVersionNumber: true },
      });
      const bySlug = new Map(targets.map(target => [target.slug, target]));
      for (const slug of pageLinkTargets) {
        const target = bySlug.get(slug);
        if (!target || target.exposure !== "PAGE_LINK" || target.activeVersionNumber === null) {
          throw new BadRequestException({
            code: "BUILDING_EDIT_PAGE_LINK_UNAVAILABLE",
            message: `Page Link target "${slug}" is missing, unpublished, or not exposed as a Page Link.`,
          });
        }
      }
    }
    return {
      pageId: page.id,
      draftId: page.draft.id,
      revision: page.draft.revision,
      title: page.title,
      slug: page.slug,
    };
  }

  async saveDraft(adminId: string, pageId: string, content: unknown, expectedRevision: number) {
    validateBuildingContent(content);
    if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 0) {
      throw new BadRequestException("expectedRevision must be a non-negative integer.");
    }
    const page = await this.prisma.buildingPage.findUnique({ where: { id: pageId }, select: { id: true, applicationPageKey: true } });
    if (!page) throw new NotFoundException("Page not found.");
    if (page.applicationPageKey) {
      validateApplicationPageRegion(content, parseApplicationPageKey(page.applicationPageKey));
      if (expectedRevision === 0) throw new ConflictException("A bound Application Page must keep its existing Draft; implicit Draft creation is not allowed.");
    }
    await this.validateBuildingReferences(content);
    const json = content as Prisma.InputJsonValue;
    if (expectedRevision === 0) {
      try {
        return await this.prisma.buildingPageDraft.create({
          data: { pageId, content: json, revision: 1, updatedByAdminId: adminId },
        });
      } catch (error) {
        if (isUniqueConstraintConflict(error) || isSerializationConflict(error)) {
          throw new ConflictException("Draft already exists or changed concurrently. Reload the latest revision before saving.");
        }
        throw error;
      }
    }
    try {
      return await this.prisma.$transaction(async tx => {
        const changed = await tx.buildingPageDraft.updateMany({
          where: { pageId, revision: expectedRevision },
          data: { content: json, revision: { increment: 1 }, updatedByAdminId: adminId },
        });
        if (changed.count !== 1) throw new ConflictException("Draft revision changed. Reload before saving.");
        return tx.buildingPageDraft.findUniqueOrThrow({ where: { pageId } });
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error) {
      if (error instanceof ConflictException) throw error;
      if (isSerializationConflict(error)) {
        throw new ConflictException("Draft revision changed during a concurrent save. Reload before saving.");
      }
      throw error;
    }
  }

  private async validateBuildingReferences(content: unknown): Promise<void> {
    validateBuildingContent(content);
    const slugs = new Set<string>();
    const visit = (node: unknown): void => {
      if (!object(node)) return;
      if (object(node.action) && node.action.id === "A001" && object(node.action.input) && typeof node.action.input.slug === "string") slugs.add(node.action.input.slug);
      for (const child of (Array.isArray(node.children) ? node.children : [])) visit(child);
    };
    visit((content as JsonObject).root);
    if (!slugs.size) return;
    const targets = await this.prisma.buildingPage.findMany({ where: { slug: { in: [...slugs] }, activeVersionNumber: { not: null } }, select: { slug: true } });
    assertBuildingActionTargets([...slugs], targets.map(item => item.slug));
  }

  async publish(adminId: string, pageId: string, expectedRevision: number) {
    return this.prisma.$transaction(async tx => {
      const page = await tx.buildingPage.findUnique({ where: { id: pageId }, include: { draft: true } });
      if (!page?.draft) throw new NotFoundException("Page or Draft not found.");
      if (page.draft.revision !== expectedRevision) throw new ConflictException("Draft changed. Reload before publishing.");
      validateBuildingContent(page.draft.content);
      if (page.applicationPageKey) validateApplicationPageRegion(page.draft.content, parseApplicationPageKey(page.applicationPageKey));
      await this.validateBuildingReferences(page.draft.content);
      const targetSlugs = collectBuildingPageLinkTargets(page.draft.content);
      if (targetSlugs.length) {
        const targets = await tx.buildingPage.findMany({
          where: { slug: { in: targetSlugs } },
          select: { slug: true, exposure: true, activeVersionNumber: true },
        });
        const bySlug = new Map(targets.map(target => [target.slug, target]));
        for (const slug of targetSlugs) {
          const target = bySlug.get(slug);
          if (!target || target.exposure !== "PAGE_LINK" || target.activeVersionNumber === null) {
            throw new BadRequestException("Every Page Link target must exist, be published, and use PAGE_LINK exposure.");
          }
        }
      }
      const content = page.draft.content as Prisma.InputJsonValue;
      const serialized = JSON.stringify(content);
      const contentHash = createHash("sha256").update(serialized).digest("hex");
      const versionNumber = (page.activeVersionNumber ?? 0) + 1;
      const version = await tx.buildingPublishedVersion.create({
        data: { pageId, versionNumber, content, contentHash, publishedByAdminId: adminId },
      });
      const previousVersionNumber = page.activeVersionNumber;
      await tx.buildingPage.update({
        where: { id: pageId },
        data: { activeVersionNumber: versionNumber },
      });
      await tx.buildingPublicationEvent.create({
        data: { pageId, action: "PUBLISHED", activatedVersionNumber: versionNumber, previousVersionNumber, actorAdminId: adminId },
      });
      return { version, activeVersionNumber: versionNumber };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  async versionHistory(pageId: string) {
    const page = await this.prisma.buildingPage.findUnique({ where: { id: pageId }, select: { id: true } });
    if (!page) throw new NotFoundException("Page not found.");
    const [versions, events] = await Promise.all([
      this.prisma.buildingPublishedVersion.findMany({ where: { pageId }, orderBy: { versionNumber: "desc" }, select: { id: true, versionNumber: true, contentHash: true, publishedByAdminId: true, createdAt: true } }),
      this.prisma.buildingPublicationEvent.findMany({ where: { pageId }, orderBy: { createdAt: "desc" } }),
    ]);
    return { versions, events };
  }

  async getVersion(pageId: string, versionNumber: number) {
    const version = await this.prisma.buildingPublishedVersion.findUnique({
      where: { pageId_versionNumber: { pageId, versionNumber } },
    });
    if (!version) throw new NotFoundException("Published Version not found.");
    return version;
  }

  async rollback(adminId: string, pageId: string, versionNumber: number, expectedActiveVersionNumber: number | null) {
    if (!Number.isSafeInteger(versionNumber) || versionNumber < 1) {
      throw new BadRequestException("versionNumber must be a positive integer.");
    }
    return this.prisma.$transaction(async tx => {
      const page = await tx.buildingPage.findUnique({ where: { id: pageId } });
      if (!page) throw new NotFoundException("Page not found.");
      if (page.activeVersionNumber !== expectedActiveVersionNumber) {
        throw new ConflictException("The active Published Version changed. Reload history before rolling back.");
      }
      const target = await tx.buildingPublishedVersion.findUnique({
        where: { pageId_versionNumber: { pageId, versionNumber } },
      });
      if (!target) throw new NotFoundException("Published Version not found for this Page.");
      if (page.applicationPageKey) validateApplicationPageRegion(target.content, parseApplicationPageKey(page.applicationPageKey));
      if (page.activeVersionNumber === versionNumber) {
        throw new ConflictException("This version is already active.");
      }
      const previousVersionNumber = page.activeVersionNumber;
      await tx.buildingPage.update({ where: { id: pageId }, data: { activeVersionNumber: versionNumber } });
      const event = await tx.buildingPublicationEvent.create({
        data: { pageId, action: "ROLLED_BACK", activatedVersionNumber: versionNumber, previousVersionNumber, actorAdminId: adminId },
      });
      return { activeVersionNumber: versionNumber, event };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  async listApplicationPageBindings() {
    const pages = await this.prisma.buildingPage.findMany({
      where: { applicationPageKey: { in: [...APPLICATION_PAGE_KEYS] } },
      select: { id: true, title: true, slug: true, activeVersionNumber: true, applicationPageKey: true, draft: { select: { id: true, revision: true } } },
    });
    return APPLICATION_PAGE_KEYS.map(key => ({ key, page: pages.find(page => page.applicationPageKey === key) ?? null }));
  }

  async bindApplicationPage(keyValue: string, pageId: string | null) {
    const key = parseApplicationPageKey(keyValue);
    if (pageId === null) {
      await this.prisma.buildingPage.updateMany({ where: { applicationPageKey: key }, data: { applicationPageKey: null } });
      return { key, page: null };
    }
    const page = await this.prisma.buildingPage.findUnique({ where: { id: pageId }, include: { draft: true } });
    const draftContent = page?.draft?.content;
    const activeVersionNumber = page?.activeVersionNumber;
    assertExistingBuildingPageDraft(page);
    if (activeVersionNumber === null || activeVersionNumber === undefined) throw new BadRequestException("An Application Page must have an active Published Version before it can be bound.");
    validateBuildingContent(draftContent);
    validateApplicationPageRegion(draftContent, key);
    await this.validateBuildingReferences(draftContent);
    const version = await this.prisma.buildingPublishedVersion.findUnique({
      where: { pageId_versionNumber: { pageId, versionNumber: activeVersionNumber } },
    });
    if (!version) throw new NotFoundException("The active Published Version for this Application Page was not found.");
    validateBuildingContent(version.content);
    validateApplicationPageRegion(version.content, key);
    await this.validateBuildingReferences(version.content);
    try {
      return await this.prisma.$transaction(async tx => {
        const current = await tx.buildingPage.findUnique({ where: { id: pageId }, select: { applicationPageKey: true } });
        if (!current) throw new NotFoundException("Page not found.");
        if (current.applicationPageKey && current.applicationPageKey !== key) {
          throw new ConflictException("This Page is already bound to another application destination.");
        }
        await tx.buildingPage.updateMany({ where: { applicationPageKey: key, id: { not: pageId } }, data: { applicationPageKey: null } });
        const updated = await tx.buildingPage.update({
          where: { id: pageId }, data: { applicationPageKey: key },
          select: { id: true, title: true, slug: true, activeVersionNumber: true, applicationPageKey: true, draft: { select: { id: true, revision: true } } },
        });
        return { key, page: updated };
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error) {
      if (isSerializationConflict(error) || isUniqueConstraintConflict(error)) {
        throw new ConflictException("Application Page bindings changed concurrently. Reload the binding panel and retry.");
      }
      throw error;
    }
  }

  /**
   * Idempotently provisions the owner-approved Vocabulary Page and its Draft/Published baseline.
   * Existing Page identity and surrounding content are preserved. Legacy protected regions are
   * converted transactionally into five functional asset instances; prior Published snapshots
   * remain immutable and a new version is activated for the converted tree.
   */
  async ensureVocabularyApplicationPage() {
    const admin = await this.prisma.user.findFirst({ where: { role: "ADMIN" }, select: { id: true } });
    if (!admin) throw new NotFoundException("The ADMIN account must exist before Vocabulary Page provisioning.");
    try {
      return await this.prisma.$transaction(async tx => {
        let page = await tx.buildingPage.findUnique({
          where: { applicationPageKey: "VOCABULARY" },
          include: { draft: true },
        });
        if (!page) {
          page = await tx.buildingPage.create({
            data: {
              title: "Vocabulary",
              slug: "lexigraph-vocabulary-" + randomUUID().slice(0, 8),
              isSystem: true,
              exposure: "UNLISTED",
              createdByAdminId: admin.id,
              applicationPageKey: "VOCABULARY",
            },
            include: { draft: true },
          });
        }

        let activeContent: unknown = null;
        if (page.activeVersionNumber !== null) {
          const active = await tx.buildingPublishedVersion.findUnique({
            where: { pageId_versionNumber: { pageId: page.id, versionNumber: page.activeVersionNumber } },
            select: { content: true },
          });
          if (!active) throw new NotFoundException("The active Vocabulary Published Version is missing.");
          activeContent = active.content;
        }

        if (activeContent !== null) {
          const migrated = migrateLegacyVocabularyRegion(activeContent);
          if (migrated.changed) {
            validateBuildingContent(migrated.content);
            validateApplicationPageRegion(migrated.content, "VOCABULARY");
            const previousVersionNumber = page.activeVersionNumber;
            const versionNumber = (previousVersionNumber ?? 0) + 1;
            const serialized = JSON.stringify(migrated.content);
            await tx.buildingPublishedVersion.create({
              data: {
                pageId: page.id,
                versionNumber,
                content: migrated.content as Prisma.InputJsonValue,
                contentHash: createHash("sha256").update(serialized).digest("hex"),
                publishedByAdminId: admin.id,
              },
            });
            page = await tx.buildingPage.update({
              where: { id: page.id },
              data: { activeVersionNumber: versionNumber },
              include: { draft: true },
            });
            await tx.buildingPublicationEvent.create({
              data: { pageId: page.id, action: "PUBLISHED", activatedVersionNumber: versionNumber, previousVersionNumber, actorAdminId: admin.id },
            });
            activeContent = migrated.content;
          }
        }

        let draftContent: unknown = page.draft?.content ?? activeContent ?? createVocabularyPageContent();
        const migratedDraft = migrateLegacyVocabularyRegion(draftContent);
        if (migratedDraft.changed) draftContent = migratedDraft.content;
        validateBuildingContent(draftContent);
        validateApplicationPageRegion(draftContent, "VOCABULARY");

        if (!page.draft) {
          await tx.buildingPageDraft.create({
            data: {
              pageId: page.id,
              content: draftContent as Prisma.InputJsonValue,
              revision: 1,
              updatedByAdminId: admin.id,
            },
          });
        } else if (migratedDraft.changed) {
          await tx.buildingPageDraft.update({
            where: { pageId: page.id },
            data: {
              content: draftContent as Prisma.InputJsonValue,
              revision: { increment: 1 },
              updatedByAdminId: admin.id,
            },
          });
        }

        if (page.activeVersionNumber === null) {
          const serialized = JSON.stringify(draftContent);
          const version = await tx.buildingPublishedVersion.create({
            data: {
              pageId: page.id,
              versionNumber: 1,
              content: draftContent as Prisma.InputJsonValue,
              contentHash: createHash("sha256").update(serialized).digest("hex"),
              publishedByAdminId: admin.id,
            },
          });
          page = await tx.buildingPage.update({
            where: { id: page.id },
            data: { activeVersionNumber: version.versionNumber },
            include: { draft: true },
          });
          await tx.buildingPublicationEvent.create({
            data: { pageId: page.id, action: "PUBLISHED", activatedVersionNumber: version.versionNumber, previousVersionNumber: null, actorAdminId: admin.id },
          });
        }
        return { pageId: page.id, title: page.title, slug: page.slug, activeVersionNumber: page.activeVersionNumber };
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error) {
      if (isSerializationConflict(error) || isUniqueConstraintConflict(error)) {
        // Another request may have provisioned the same fixed application Page. Verify its result.
        const existing = await this.prisma.buildingPage.findUnique({
          where: { applicationPageKey: "VOCABULARY" },
          select: { id: true, title: true, slug: true, activeVersionNumber: true, draft: { select: { id: true } } },
        });
        if (existing?.activeVersionNumber !== null && existing?.draft) {
          return { pageId: existing.id, title: existing.title, slug: existing.slug, activeVersionNumber: existing.activeVersionNumber };
        }
        throw new ConflictException("Vocabulary Page provisioning conflicted. Retry the request.");
      }
      throw error;
    }
  }

  async getApplicationPage(keyValue: string) {
    const key = parseApplicationPageKey(keyValue);
    if (key === "VOCABULARY") await this.ensureVocabularyApplicationPage();
    const page = await this.prisma.buildingPage.findUnique({ where: { applicationPageKey: key } });
    if (!page || page.activeVersionNumber === null) throw new NotFoundException("Application Page is not configured or has no Published Version.");
    const version = await this.prisma.buildingPublishedVersion.findUnique({
      where: { pageId_versionNumber: { pageId: page.id, versionNumber: page.activeVersionNumber } },
      select: { content: true, versionNumber: true, contentHash: true },
    });
    if (!version) throw new NotFoundException("Application Page Published Version not found.");
    validateBuildingContent(version.content);
    validateApplicationPageRegion(version.content, key);
    return { key, pageId: page.id, page: { title: page.title, slug: page.slug }, content: version.content, versionNumber: version.versionNumber };
  }

  async resolveApplicationPageForEdit(keyValue: string) {
    const key = parseApplicationPageKey(keyValue);
    if (key === "VOCABULARY") await this.ensureVocabularyApplicationPage();
    const page = await this.prisma.buildingPage.findUnique({ where: { applicationPageKey: key }, include: { draft: true } });
    const draftContent = page?.draft?.content;
    assertExistingBuildingPageDraft(page);
    validateApplicationPageRegion(draftContent, key);
    return { key, ...(await this.resolveExistingPageForEdit(page.id)) };
  }
  async listNavigationTriggers() {
    return this.prisma.buildingNavigationTrigger.findMany({
      where: { page: { activeVersionNumber: { not: null } } },
      orderBy: [{ position: "asc" }, { createdAt: "asc" }],
      select: {
        id: true, label: true, pageId: true, position: true, createdAt: true, updatedAt: true,
        page: { select: { title: true, slug: true, activeVersionNumber: true } },
      },
    });
  }

  async createNavigationTrigger(adminId: string, label: string, pageId: string) {
    const clean = validateNavigationTriggerLabel(label);
    return this.prisma.$transaction(async tx => {
      const page = await tx.buildingPage.findUnique({ where: { id: pageId }, select: { id: true, activeVersionNumber: true } });
      assertPublishedNavigationTarget(page);
      const last = await tx.buildingNavigationTrigger.findFirst({ orderBy: { position: "desc" }, select: { position: true } });
      const position = (last?.position ?? -1) + 1;
      return tx.buildingNavigationTrigger.create({
        data: { label: clean, pageId, position, createdByAdminId: adminId },
        select: {
          id: true, label: true, pageId: true, position: true, createdAt: true, updatedAt: true,
          page: { select: { title: true, slug: true, activeVersionNumber: true } },
        },
      });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  async updateNavigationTrigger(id: string, label: string, pageId: string) {
    const clean = validateNavigationTriggerLabel(label);
    return this.prisma.$transaction(async tx => {
      const existing = await tx.buildingNavigationTrigger.findUnique({ where: { id }, select: { id: true } });
      if (!existing) throw new NotFoundException("Navigation Trigger not found.");
      const page = await tx.buildingPage.findUnique({ where: { id: pageId }, select: { id: true, activeVersionNumber: true } });
      if (!page || page.activeVersionNumber === null) {
        throw new BadRequestException("A Navigation Trigger can target only an already-published Page.");
      }
      return tx.buildingNavigationTrigger.update({
        where: { id }, data: { label: clean, pageId },
        select: {
          id: true, label: true, pageId: true, position: true, createdAt: true, updatedAt: true,
          page: { select: { title: true, slug: true, activeVersionNumber: true } },
        },
      });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  async reorderNavigationTriggers(ids: string[]) {
    if (new Set(ids).size !== ids.length) throw new BadRequestException("Trigger order contains duplicate IDs.");
    return this.prisma.$transaction(async tx => {
      const existing = await tx.buildingNavigationTrigger.findMany({ select: { id: true } });
      validateNavigationTriggerOrder(ids, existing.map(item => item.id));
      for (let position = 0; position < ids.length; position += 1) {
        await tx.buildingNavigationTrigger.update({ where: { id: ids[position] }, data: { position } });
      }
      return tx.buildingNavigationTrigger.findMany({
        where: { page: { activeVersionNumber: { not: null } } },
        orderBy: [{ position: "asc" }, { createdAt: "asc" }],
        select: {
          id: true, label: true, pageId: true, position: true, createdAt: true, updatedAt: true,
          page: { select: { title: true, slug: true, activeVersionNumber: true } },
        },
      });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  async deleteNavigationTrigger(id: string) {
    const deleted = await this.prisma.buildingNavigationTrigger.deleteMany({ where: { id } });
    if (deleted.count !== 1) throw new NotFoundException("Navigation Trigger not found.");
    return { success: true as const };
  }

  async publicPage(slug: string) {
    const page = await this.prisma.buildingPage.findUnique({ where: { slug } });
    if (!page || page.activeVersionNumber === null) throw new NotFoundException("Published Page not found.");
    if (page.exposure === "UNLISTED") {
      const trigger = await this.prisma.buildingNavigationTrigger.findFirst({ where: { pageId: page.id }, select: { id: true } });
      if (!trigger) throw new NotFoundException("Published Page not found.");
    }
    const version = await this.prisma.buildingPublishedVersion.findUnique({
      where: { pageId_versionNumber: { pageId: page.id, versionNumber: page.activeVersionNumber } },
      select: { content: true, versionNumber: true, contentHash: true, createdAt: true },
    });
    if (!version) throw new NotFoundException("Published Page snapshot not found.");
    return { ...version, page: { title: page.title, slug: page.slug } };
  }
}
