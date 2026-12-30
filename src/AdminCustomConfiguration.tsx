import AdminDiagnosticSettings from "./AdminDiagnosticSettings";
import type { NavigationPage } from "./navigation";

type ApiRequest = <T,>(path: string, init?: RequestInit) => Promise<T>;

const sections: Array<{
  page: NavigationPage;
  title: string;
  description: string;
}> = [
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
}: {
  apiRequest: ApiRequest;
  page: NavigationPage;
  onNavigate: (page: NavigationPage) => void;
}) {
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
