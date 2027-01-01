import { describe, expect, it } from "vitest";
import { getPrimaryNavigation, isPrimaryNavigationActive, PRIMARY_NAVIGATION } from "./navigation";
describe("primary navigation", () => {
  it("defines exactly the six approved destinations in order", () => {
    expect(PRIMARY_NAVIGATION.map(item => item.label)).toEqual(["Từ vựng", "Map từ vựng", "Thêm từ", "Tài khoản", "Giao diện", "Admin"]);
  });
  it("hides Admin from USER accounts and keeps it for ADMIN accounts", () => {
    expect(getPrimaryNavigation("USER").map(item => item.id)).not.toContain("admin");
    expect(getPrimaryNavigation("ADMIN").map(item => item.id)).toContain("admin");
    expect(getPrimaryNavigation("USER")).toHaveLength(5);
    expect(getPrimaryNavigation("USER").some(item => item.pages.includes("custom-configuration"))).toBe(false);
    expect(getPrimaryNavigation("ADMIN")).toHaveLength(6);
  });
  it("keeps existing pages grouped under their approved destination", () => {
    const userNavigation = getPrimaryNavigation("USER");
    const add = userNavigation.find(item => item.id === "add");
    const account = userNavigation.find(item => item.id === "account");
    expect(add?.pages).toEqual(["add", "tsv-import", "packs"]);
    expect(add?.children.map(item => item.page)).toEqual(["tsv-import", "packs"]);
    expect(account?.pages).toEqual(["account", "media", "history"]);
    expect(account?.children.map(item => item.page)).toEqual(["media", "history"]);
    const admin = getPrimaryNavigation("ADMIN").find(item => item.id === "admin");
    expect(admin?.pages).toEqual(["overview", "users", "custom-configuration", "custom-configuration-preview-pin", "custom-configuration-edit-mode"]);
    expect(admin?.children.map(item => item.page)).toEqual(["users", "custom-configuration", "custom-configuration-edit-mode"]);
    expect(isPrimaryNavigationActive(admin!, "custom-configuration")).toBe(true);
    expect(isPrimaryNavigationActive(admin!, "custom-configuration-preview-pin")).toBe(true);\n    expect(isPrimaryNavigationActive(admin!, "custom-configuration-edit-mode")).toBe(true);
    expect(isPrimaryNavigationActive(admin!, "overview")).toBe(true);
    expect(isPrimaryNavigationActive(add!, "tsv-import")).toBe(true);
    expect(isPrimaryNavigationActive(account!, "media")).toBe(true);
  });
});
