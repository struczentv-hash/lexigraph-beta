import AdminDiagnosticSettings from "./AdminDiagnosticSettings";
import type { NavigationPage } from "./navigation";

type ApiRequest = <T,>(path: string, init?: RequestInit) => Promise<T>;

const sections: Array<{ page: NavigationPage; title: string; description: string }> = [
  {
    page: "custom-configuration-edit-mode",
    title: "Edit Mode",
    description: "Control the visibility of Page-specific Edit buttons across Lexigraph.",
  },
  {
    page: "building-mode",
    title: "Building Mode",
    description: "Create new drafts, manage drafts and access the protected Edit mode workspace.",
  },
  {
    page: "custom-configuration-preview-pin",
    title: "Preview Button and PIN",
    description: "Configure the hidden preview entry image and its four-digit access PIN.",
  },
];

export default function AdminCustomConfiguration({
  apiRequest,
  page,
  onNavigate,
  showHiddenUi,
  onShowHiddenUiChange,
}: {
  apiRequest: ApiRequest;
  page: NavigationPage;
  onNavigate: (page: NavigationPage) => void;
  showHiddenUi: boolean;
  onShowHiddenUiChange: (enabled: boolean) => void;
}) {
  if (page === "custom-configuration-edit-mode") {
    return (
      <>
        <div className="page-heading admin-page-heading custom-configuration-child-heading">
          <div>
            <p className="eyebrow">ADMIN CONSOLE / CUSTOM CONFIGURATION</p>
            <h1>Edit Mode</h1>
            <p>Show or hide the Page-specific editing controls across the application.</p>
          </div>
          <span className="role-tag">ADMIN ONLY</span>
          <button type="button" className="quiet-button custom-configuration-back" onClick={() => onNavigate("custom-configuration")}>
            <span aria-hidden="true">←</span> Back to Custom Configuration
          </button>
        </div>
        <section className="content-card" aria-labelledby="global-edit-mode-heading">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 20, flexWrap: "wrap" }}>
            <div>
              <h2 id="global-edit-mode-heading">Global Edit Mode</h2>
              <p>When enabled, Page Edit buttons are visible only to authenticated ADMIN accounts on every Page. Turning it off hides all Page Edit buttons.</p>
            </div>
            <label className="field" style={{ minWidth: 150, maxWidth: 220 }}>
              <input
                type="checkbox"
                checked={showHiddenUi}
                onChange={event => onShowHiddenUiChange(event.target.checked)}
                aria-label="Enable global Edit Mode"
              />
              <span>{showHiddenUi ? "ON" : "OFF"}</span>
            </label>
          </div>
          <p className="building-muted">This switch controls visibility only. It does not change Page content, create Drafts, or grant access to the editor.</p>
        </section>
      </>
    );
  }

  if (page === "custom-configuration-preview-pin") {
    return (
      <>
        <div className="page-heading admin-page-heading custom-configuration-child-heading">
          <div>
            <p className="eyebrow">ADMIN CONSOLE / CUSTOM CONFIGURATION</p>
            <h1>Preview Button and PIN</h1>
            <p>Manage the shared preview image and diagnostic PIN independently.</p>
          </div>
          <span className="role-tag">ADMIN ONLY</span>
          <button type="button" className="quiet-button custom-configuration-back" onClick={() => onNavigate("custom-configuration")}>
            <span aria-hidden="true">←</span> Back to Custom Configuration
          </button>
        </div>
        <AdminDiagnosticSettings apiRequest={apiRequest} />
      </>
    );
  }

  return (
    <>
      <div className="page-heading admin-page-heading">
        <div>
          <p className="eyebrow">ADMIN CONSOLE</p>
          <h1>Custom Configuration</h1>
          <p>Choose a configuration section to open its dedicated settings page.</p>
        </div>
        <span className="role-tag">ADMIN ONLY</span>
      </div>
      <div className="custom-configuration-sections" aria-label="Custom configuration sections">
        {sections.map(section => (
          <button
            type="button"
            className="custom-configuration-bar"
            key={section.page}
            onClick={() => onNavigate(section.page)}
          >
            <span className="custom-configuration-bar-copy">
              <strong>{section.title}</strong>
              <small>{section.description}</small>
            </span>
            <span className="custom-configuration-bar-arrow" aria-hidden="true">→</span>
          </button>
        ))}
      </div>
    </>
  );
}
