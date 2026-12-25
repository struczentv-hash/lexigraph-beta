import { useEffect, useState } from "react";

type ApiRequest = <T,>(path: string, init?: RequestInit) => Promise<T>;
type Workspace = { id: string; name: string; isDefault: boolean };
type PackSummary = { id: string; version: string; title: string; description: string; cefrBand: string; entryCount: number; source: string; curation: string };
type Pack = PackSummary & { entries: Array<{ word: string; pos: string; vietnameseMeaning: string; definition: string; example: string; translation: string }> };
type Batch = { id: string; status: "PREVIEWED" | "COMMITTED"; totalRows: number; readyRows: number; invalidRows: number; createdProfiles: number; reusedProfiles: number; createdSenses: number; reusedSenses: number; rows: Array<{ id: string; rowNumber: number; status: string; error: string | null; normalizedInput: Record<string, unknown>; outcome: Record<string, unknown> | null }> };

export default function VocabularyPackWorkspace({ apiRequest, activeWorkspaceId }: { apiRequest: ApiRequest; activeWorkspaceId: string }) {
  const [packs, setPacks] = useState<PackSummary[]>([]);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState(activeWorkspaceId);
  const [selectedPack, setSelectedPack] = useState<Pack | null>(null);
  const [batch, setBatch] = useState<Batch | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => { setSelectedWorkspaceId(activeWorkspaceId); }, [activeWorkspaceId]);
  useEffect(() => { let live = true; Promise.all([apiRequest<PackSummary[]>("/vocabulary-packs"), apiRequest<Workspace[]>("/workspaces")]).then(([p, w]) => { if (live) { setPacks(p); setWorkspaces(w); } }).catch(e => { if (live) setError(e instanceof Error ? e.message : "Unable to load Vocabulary Packs."); }); return () => { live = false; }; }, [apiRequest]);

  async function choosePack(packId: string) {
    setBusy(true); setError(""); setNotice(""); setBatch(null);
    try { setSelectedPack(await apiRequest<Pack>(`/vocabulary-packs/${encodeURIComponent(packId)}`)); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to load this pack."); }
    finally { setBusy(false); }
  }

  async function preview() {
    if (!selectedPack || !selectedWorkspaceId) return;
    setBusy(true); setError(""); setNotice(""); setBatch(null);
    try {
      const idempotencyKey = `pack-${crypto.randomUUID()}`;
      const result = await apiRequest<Batch>(`/workspaces/${selectedWorkspaceId}/vocabulary-packs/${selectedPack.id}/preview`, { method: "POST", body: JSON.stringify({ idempotencyKey }) });
      setBatch(result);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to prepare the pack preview."); }
    finally { setBusy(false); }
  }

  async function commit() {
    if (!batch || batch.status !== "PREVIEWED") return;
    if (!window.confirm(`Add ${batch.readyRows} valid entries to the selected Workspace? Existing vocabulary and your corrections will be preserved.`)) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const result = await apiRequest<Batch>(`/vocabulary-packs/imports/${batch.id}/commit`, { method: "POST" });
      setBatch(result); setNotice("Vocabulary Pack added. Existing canonical records were reused where an exact match was found.");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to add this pack."); }
    finally { setBusy(false); }
  }

  return <div className="workspace-manager">
    <div className="page-heading"><div><p className="eyebrow">CURATED VOCABULARY</p><h1>Vocabulary Pack Library</h1><p>Choose a curated set, review its entries, then add them to one of your Workspaces. Packs never create a separate copy of your Word Database.</p></div></div>
    {error && <p className="form-error" role="alert">{error}</p>}{notice && <p className="notice-banner" role="status">{notice}</p>}
    <section className="content-card"><p className="eyebrow">AVAILABLE PACKS</p><h2>Start with a curated collection</h2>
      {packs.length === 0 ? <p className="muted-copy">No Vocabulary Packs are currently published.</p> : <div className="entry-list">{packs.map(pack => <article className="entry-card" key={pack.id}>
        <div className="entry-heading"><strong>{pack.title}</strong><span className="type-pill">{pack.cefrBand} · v{pack.version}</span></div><p>{pack.description}</p><small>{pack.entryCount} entries · {pack.source}</small>
        <button className="secondary-button section-spacer" type="button" disabled={busy} onClick={() => void choosePack(pack.id)}>{selectedPack?.id === pack.id ? "Selected" : "View pack"}</button>
      </article>)}</div>}
    </section>
    {selectedPack && <section className="content-card section-spacer"><div className="card-title-row"><div><p className="eyebrow">PACK PREVIEW · {selectedPack.id}</p><h2>{selectedPack.title}</h2></div><span className="type-pill">{selectedPack.entries.length} entries</span></div>
      <p>{selectedPack.curation}</p><label className="field"><span>Target Workspace</span><select value={selectedWorkspaceId} onChange={e => { setSelectedWorkspaceId(e.target.value); setBatch(null); }}><option value="">Choose a Workspace</option>{workspaces.map(w => <option key={w.id} value={w.id}>{w.name}{w.isDefault ? " · Default" : ""}</option>)}</select></label>
      <div className="entry-list">{selectedPack.entries.map((entry, i) => <article className="entry-card" key={entry.word}><div className="entry-heading"><strong>{i + 1}. {entry.word}</strong><span className="type-pill">{entry.pos}</span></div><p>{entry.vietnameseMeaning}</p><small>{entry.definition}</small><p><em>{entry.example}</em><br />{entry.translation}</p></article>)}</div>
      <button className="primary-button" type="button" disabled={busy || !selectedWorkspaceId} onClick={() => void preview()}>{busy ? "Preparing preview…" : "Preview add to Workspace"} <span>→</span></button>
    </section>}
    {batch && <section className="content-card section-spacer"><div className="card-title-row"><div><p className="eyebrow">EXPLICIT COMMIT</p><h2>Review import actions</h2></div><span className="type-pill">{batch.status}</span></div>
      <div className="graph-stats"><div className="stat-card"><span className="stat-label">VALID</span><strong>{batch.readyRows}</strong></div><div className="stat-card"><span className="stat-label">INVALID</span><strong>{batch.invalidRows}</strong></div><div className="stat-card"><span className="stat-label">TOTAL</span><strong>{batch.totalRows}</strong></div></div>
      <div className="entry-list">{batch.rows.map(row => <article className="entry-card" key={row.id}><div className="entry-heading"><strong>{String(row.normalizedInput.headword ?? "")} · {String(row.normalizedInput.partOfSpeech ?? "")}</strong><span className="type-pill">{row.status}</span></div><p>{String(row.normalizedInput.vietnameseMeaning ?? "")}</p>{row.outcome && <small>WordProfile: {String(row.outcome.profileAction)} · SenseNode: {String(row.outcome.senseAction)}</small>}{row.error && <p className="form-error">{row.error}</p>}</article>)}</div>
      {batch.status === "PREVIEWED" ? <button className="primary-button" type="button" disabled={busy || batch.readyRows === 0} onClick={() => void commit()}>{busy ? "Adding…" : `Add ${batch.readyRows} valid entries`}</button> : <p className="notice-banner" role="status">This pack version has been committed. The import record preserves its row-level provenance.</p>}
    </section>}
    <section className="content-card section-spacer"><p className="eyebrow">DATA SAFETY</p><ul><li>Preview creates only import provenance; canonical vocabulary is written only after confirmation.</li><li>Exact existing WordProfiles and SenseNodes are reused. Different meanings remain separate.</li><li>Existing definitions, examples, CEFR values, and user corrections are not overwritten.</li><li>New WordProfiles enter the selected Workspace and the Default Workspace through existing membership rules; existing CUSTOM selections are preserved.</li><li>No Gemini request or paid service is used.</li></ul></section>
  </div>;
}
