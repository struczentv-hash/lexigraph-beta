import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import AdminCustomConfiguration from "./AdminCustomConfiguration.js";

const apiRequest = async <T,>(): Promise<T> => undefined as T;
const navigate = () => undefined;
const setEnabled = () => undefined;

describe("Custom Configuration global Edit Mode", () => {
  it("provides a dedicated Edit Mode settings destination", () => {
    const html = renderToStaticMarkup(
      <AdminCustomConfiguration
        apiRequest={apiRequest}
        page="custom-configuration"
        onNavigate={navigate}
        showHiddenUi={false}
        onShowHiddenUiChange={setEnabled}
      />,
    );
    expect(html).toContain("Edit Mode");
    expect(html).toContain("Page-specific Edit buttons");
  });

  it("renders the global switch OFF by default", () => {
    const html = renderToStaticMarkup(
      <AdminCustomConfiguration
        apiRequest={apiRequest}
        page="custom-configuration-edit-mode"
        onNavigate={navigate}
        showHiddenUi={false}
        onShowHiddenUiChange={setEnabled}
      />,
    );
    expect(html).toContain("Enable global Edit Mode");
    expect(html).toContain("OFF");
    expect(html).not.toContain('checked=""');
  });

  it("reflects the global switch ON state", () => {
    const html = renderToStaticMarkup(
      <AdminCustomConfiguration
        apiRequest={apiRequest}
        page="custom-configuration-edit-mode"
        onNavigate={navigate}
        showHiddenUi={true}
        onShowHiddenUiChange={setEnabled}
      />,
    );
    expect(html).toContain("ON");
    expect(html).toContain("checked=\"\"");
  });
});
