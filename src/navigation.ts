export type NavigationRole = "ADMIN" | "USER";
export type NavigationPage =
  | "vocabulary" | "graph" | "add" | "tsv-import" | "packs"
  | "account" | "media" | "history" | "appearance"
  | "overview" | "users" | "custom-configuration" | "custom-configuration-preview-pin" | "custom-configuration-edit-mode" | "building-mode" | "workspaces";
export type NavigationChild = { page: NavigationPage; label: string };
export type PrimaryNavigationItem = {
  id: "vocabulary" | "graph" | "add" | "account" | "appearance" | "admin";
  label: string;
  icon: string;
  landingPage: NavigationPage;
  pages: readonly NavigationPage[];
  children: readonly NavigationChild[];
  adminOnly?: boolean;
};
export const PRIMARY_NAVIGATION: readonly PrimaryNavigationItem[] = [
  { id: "vocabulary", label: "Từ vựng", icon: "Aa", landingPage: "vocabulary", pages: ["vocabulary"], children: [] },
  { id: "graph", label: "Map từ vựng", icon: "⌘", landingPage: "graph", pages: ["graph"], children: [] },
  { id: "add", label: "Thêm từ", icon: "+", landingPage: "add", pages: ["add", "tsv-import", "packs"], children: [
    { page: "tsv-import", label: "Nhập TSV" },
    { page: "packs", label: "Vocabulary Packs" },
  ] },
  { id: "account", label: "Tài khoản", icon: "◉", landingPage: "account", pages: ["account", "media", "history"], children: [
    { page: "media", label: "Ảnh đại diện & hồ sơ" },
    { page: "history", label: "Lịch sử thay đổi" },
  ] },
  { id: "appearance", label: "Giao diện", icon: "◐", landingPage: "appearance", pages: ["appearance"], children: [] },
  { id: "admin", label: "Admin", icon: "⌑", landingPage: "overview", pages: ["overview", "users", "custom-configuration", "custom-configuration-preview-pin", "custom-configuration-edit-mode"], children: [
    { page: "users", label: "Quản lý người dùng" },
    { page: "custom-configuration", label: "Custom Configuration" },\n    { page: "custom-configuration-edit-mode", label: "Edit Mode" },
  ], adminOnly: true },
] as const;
export function getPrimaryNavigation(role: NavigationRole): readonly PrimaryNavigationItem[] {
  return PRIMARY_NAVIGATION.filter(item => !item.adminOnly || role === "ADMIN");
}
export function isPrimaryNavigationActive(item: PrimaryNavigationItem, page: NavigationPage): boolean {
  return item.pages.includes(page);
}
