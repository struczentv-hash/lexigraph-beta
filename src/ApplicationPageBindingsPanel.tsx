import { useEffect, useState } from "react";

type ApiRequest = <T,>(path: string, init?: RequestInit) => Promise<T>;
type PageOption = { id: string; title: string; slug: string; activeVersionNumber: number | null; draft?: { id: string; revision: number } | null };
type ApplicationPageKey = "VOCABULARY" | "GRAPH";
type Binding = { key: ApplicationPageKey; page: (PageOption & { applicationPageKey: string | null }) | null };

const KEYS: Array<{ key: ApplicationPageKey; label: string; description: string }> = [
  { key: "VOCABULARY", label: "Vocabulary", description: "Wraps the Vocabulary workspace as a protected runtime region." },
  { key: "GRAPH", label: "Graph", description: "Wraps the Graph workspace as a protected runtime region." },
];

export default function ApplicationPageBindingsPanel({ apiRequest, pages }: { apiRequest: ApiRequest; pages: PageOption[] }) {
  const [bindings, setBindings] = useState<Binding[]>([]);
  const [selected, setSelected] = useState<Record<ApplicationPageKey, string>>({ VOCABULARY: "", GRAPH: "" });
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState<ApplicationPageKey | "">("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function refresh() {
    setLoading(true); setError("");
    try {
      const rows = await apiRequest<Binding[]>("/building/application-pages");
      setBindings(rows);
      setSelected(current => ({
        VOCABULARY: current.VOCABULARY || rows.find(row => row.key === "VOCABULARY")?.page?.id || "",
        GRAPH: current.GRAPH || rows.find(row => row.key === "GRAPH")?.page?.id || "",
      }));
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to load Application Page bindings."); }
    finally { setLoading(false); }
  }

  useEffect(() => { void refresh(); }, [apiRequest]);

  async function save(key: ApplicationPageKey, pageId: string | null) {
    setBusyKey(key); setError(""); setNotice("");
    try {
      await apiRequest("/building/application-pages/" + key, { method: "PUT", body: JSON.stringify({ pageId }) });
      setNotice(key + " application destination binding saved.");
      await refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to save the Application Page binding."); }
    finally { setBusyKey(""); }
  }

  return <section className="content-card building-draft-list application-page-bindings">
    <h2>Application Page Adapters</h2>
    <p className="building-muted">Bind each application destination to an existing Published Page whose Draft and Published Version both contain exactly one matching ApplicationRegion. No Page or Draft is created automatically.</p>
    {error && <p className="form-error" role="alert">{error}</p>}
    {notice && <p className="notice-banner" role="status">{notice}</p>}
    {loading ? <p role="status">Loading application bindings…</p> : KEYS.map(item => {
      const binding = bindings.find(row => row.key === item.key);
      return <article key={item.key} style={{ display: "grid", gap: 8, padding: "12px 0", borderTop: "1px solid var(--color-border)" }}>
        <div><strong>{item.label}</strong><p className="building-muted">{item.description}</p></div>
        <p className="building-muted">{binding?.page ? "Currently bound to " + binding.page.title + " · /" + binding.page.slug : "Not bound — the original React workspace remains active."}</p>
        <label className="field"><span>Published Page</span><select value={selected[item.key]} onChange={event => setSelected(current => ({ ...current, [item.key]: event.target.value }))}><option value="">Select an existing Published Page</option>{pages.filter(page => page.activeVersionNumber !== null && Boolean(page.draft)).map(page => <option key={page.id} value={page.id}>{page.title} · /{page.slug}</option>)}</select></label>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button type="button" className="primary-button" disabled={busyKey !== "" || !selected[item.key]} onClick={() => void save(item.key, selected[item.key])}>{busyKey === item.key ? "Saving…" : "Bind Page"}</button>
          <button type="button" disabled={busyKey !== "" || !binding?.page} onClick={() => { setSelected(current => ({ ...current, [item.key]: "" })); void save(item.key, null); }}>Unbind</button>
        </div>
      </article>;
    })}
  </section>;
}