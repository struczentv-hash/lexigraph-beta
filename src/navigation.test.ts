import { describe, expect, it } from "vitest";
import { canAccessPrimaryNavigation, getPrimaryNavigationId, PRIMARY_NAVIGATION_ITEMS } from "./navigation";

describe("primary navigation", () => {
  it("defines the six approved destinations in their approved order", () => {
    expect(PRIMARY_NAVIGATION_ITEMS.map(item => item.label)).toEqual([
      "Từ vựng", "Đồ thị", "Thêm từ", "Tài khoản", "Giao diện", "Admin",
    ]);
  });

  it("groups import routes under Thêm từ", () => {
    expect(getPrimaryNavigationId("add")).toBe("add");
    expect(getPrimaryNavigationId("tsv-import")).toBe("add");
    expect(getPrimaryNavigationId("packs")).toBe("add");
  });

  it("groups account-related routes under Tài khoản", () => {
    expect(getPrimaryNavigationId("account")).toBe("account");
    expect(getPrimaryNavigationId("media")).toBe("account");
    expect(getPrimaryNavigationId("history")).toBe("account");
  });

  it("keeps Workspace management outside the six primary destinations", () => {
    expect(getPrimaryNavigationId("workspaces")).toBeNull();
  });

  it("exposes Admin only to ADMIN accounts", () => {
    expect(canAccessPrimaryNavigation("admin", "ADMIN")).toBe(true);
    expect(canAccessPrimaryNavigation("admin", "USER")).toBe(false);
    expect(canAccessPrimaryNavigation("graph", "USER")).toBe(true);
  });
});
