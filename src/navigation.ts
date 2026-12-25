export type AppPage =
  | "vocabulary" | "graph" | "add" | "tsv-import" | "packs"
  | "account" | "media" | "history" | "appearance"
  | "overview" | "users" | "workspaces";

export type PrimaryNavigationId = "vocabulary" | "graph" | "add" | "account" | "appearance" | "admin";
export type NavigationRole = "ADMIN" | "USER";

export const PRIMARY_NAVIGATION_ITEMS: ReadonlyArray<{
  id: PrimaryNavigationId;
  label: string;
  adminOnly?: boolean;
}> = [
  { id: "vocabulary", label: "Từ vựng" },
  { id: "graph", label: "Đồ thị" },
  { id: "add", label: "Thêm từ" },
  { id: "account", label: "Tài khoản" },
  { id: "appearance", label: "Giao diện" },
  { id: "admin", label: "Admin", adminOnly: true },
];

export function getPrimaryNavigationId(page: AppPage): PrimaryNavigationId | null {
  switch (page) {
    case "vocabulary": return "vocabulary";
    case "graph": return "graph";
    case "add":
    case "tsv-import":
    case "packs": return "add";
    case "account":
    case "media":
    case "history": return "account";
    case "appearance": return "appearance";
    case "overview":
    case "users": return "admin";
    case "workspaces": return null;
  }
}

export function canAccessPrimaryNavigation(id: PrimaryNavigationId, role: NavigationRole): boolean {
  const item = PRIMARY_NAVIGATION_ITEMS.find(candidate => candidate.id === id);
  return Boolean(item && (!item.adminOnly || role === "ADMIN"));
}
