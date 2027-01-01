export type PublishedBuildingPageAdapter = {
  /** Stable identity is derived from the immutable BuildingPage UUID, never its title or slug. */
  key: string;
  pageId: string;
  editModeEndpoint: string;
  editorPath: (resolvedPageId: string) => string;
};

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Adapter for an already-published Building Page. The PublishedPage renderer and
 * Shared Visual Editor consume the same schemaVersion 1 Component tree. This
 * adapter binds the immutable Page identity to the existing ADMIN resolver and
 * editor route; it never creates or substitutes a Draft.
 */
export function createPublishedBuildingPageAdapter(pageId: string): PublishedBuildingPageAdapter {
  if (!UUID_PATTERN.test(pageId)) throw new Error("A valid BuildingPage UUID is required for an edit adapter.");
  return {
    key: "published-building-page:" + pageId,
    pageId,
    editModeEndpoint: "/building/pages/" + encodeURIComponent(pageId) + "/edit-mode",
    editorPath: resolvedPageId => {
      if (resolvedPageId !== pageId) throw new Error("The resolved BuildingPage identity does not match this adapter.");
      return "/admin/custom-configuration/building-mode/edit?pageId=" + encodeURIComponent(pageId);
    },
  };
}
export type ApplicationPageKey = "VOCABULARY" | "GRAPH";

export type ApplicationPageAdapter = {
  key: ApplicationPageKey;
  contentEndpoint: string;
  editModeEndpoint: string;
  editorPath: (resolvedPageId: string) => string;
};

/** Code-owned stable adapter for one of the application destinations. */
export function createApplicationPageAdapter(key: ApplicationPageKey, expectedPageId?: string): ApplicationPageAdapter {
  if (key !== "VOCABULARY" && key !== "GRAPH") throw new Error("Unsupported application Page key.");
  return {
    key,
    contentEndpoint: "/building/application-pages/" + key,
    editModeEndpoint: "/building/application-pages/" + key + "/edit-mode",
    editorPath: resolvedPageId => {
      if (expectedPageId && resolvedPageId !== expectedPageId) throw new Error("The resolved application Page identity changed; reload before editing.");
      return createPublishedBuildingPageAdapter(resolvedPageId).editorPath(resolvedPageId);
    },
  };
}
