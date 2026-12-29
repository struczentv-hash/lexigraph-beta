import AdminDiagnosticSettings from "./AdminDiagnosticSettings";

type ApiRequest = <T,>(path: string, init?: RequestInit) => Promise<T>;

export default function AdminCustomConfiguration({ apiRequest }: { apiRequest: ApiRequest }) {
  return (
    <>
      <div className="page-heading admin-page-heading">
        <div>
          <p className="eyebrow">ADMIN CONSOLE / CUSTOM CONFIGURATION</p>
          <h1>Custom Configuration</h1>
          <p>Specialized controls for configuring Lexigraph's administrative interface.</p>
        </div>
        <span className="role-tag">ADMIN ONLY</span>
      </div>
      <div className="custom-configuration-sections" aria-label="Custom configuration sections">
        <AdminDiagnosticSettings apiRequest={apiRequest} />
      </div>
    </>
  );
}
