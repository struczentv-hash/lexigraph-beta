import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";

type ApiRequest = <T,>(path: string, init?: RequestInit) => Promise<T>;
type Field = "word" | "pos" | "vietnameseMeaning" | "definition" | "example" | "translation" | "context" | "register" | "connotation" | "intensity" | "cefrBand" | "lexicalType" | "pronunciation";
type Mapping = Partial<Record<Field, string>>;
type ImportRow = { id: string; rowNumber: number; status: "READY" | "INVALID" | "CREATED" | "REUSED"; error: string | null; normalizedInput: Record<string, unknown>; outcome: Record<string, unknown> | null };
type ImportBatch = {
  id: string; workspaceId: string; status: "PREVIEWED" | "COMMITTED"; totalRows: number; readyRows: number; invalidRows: number;
  createdProfiles: number; reusedProfiles: number; createdSenses: number; reusedSenses: number;
  unknownHeaders?: string[]; headers?: string[]; rows: ImportRow[];
};
const FIELDS: Array<{ key: Field; label: string; required?: boolean }> = [
  { key: "word", label: "Word", required: true }, { key: "pos", label: "Part of speech", required: true },
  { key: "vietnameseMeaning", label: "Vietnamese meaning", required: true },
  { key: "definition", label: "English definition" }, { key: "example", label: "Example sentence" },
  { key: "translation", label: "Example translation" }, { key: "context", label: "Context" },
  { key: "register", label: "Register" }, { key: "connotation", label: "Connotation" },
  { key: "intensity", label: "Intensity" }, { key: "cefrBand", label: "CEFR band" },
  { key: "lexicalType", label: "Lexical type" }, { key: "pronunciation", label: "Pronunciation / IPA" },
];
function headerKey(value: string) { return value.replace(/^\uFEFF/, "").trim().toLowerCase().replace(/[\s_-]+/g, ""); }
const ALIASES: Record<Field, string[]> = {
  word: ["word","headword"], pos: ["pos","partofspeech"],
  vietnameseMeaning: ["vietnamesemeaning","vietnamese","vietnamesegloss"],
  definition: ["definition","englishdefinition"], example: ["example","examplesentence"],
  translation: ["translation","exampletranslation"], context: ["context"], register: ["register"],
  connotation: ["connotation"], intensity: ["intensity"], cefrBand: ["cefr","cefrband"],
  lexicalType: ["lexicaltype"], pronunciation: ["pronunciation","ipa","phonetic"],
};
function suggestedMapping(headers: string[]): Mapping {
  const result: Mapping = {};
  for (const field of FIELDS) {
    const matches = headers.filter(header => ALIASES[field.key].includes(headerKey(header)));
    if (matches.length === 1) result[field.key] = matches[0];
  }
  return result;
}
function extractHeaders(source: string): string[] {
  const text = source.replace(/^\uFEFF/, "");
  const headers: string[] = [];
  let field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else if (ch === "\r" || ch === "\n") {
        if (ch === "\r" && text[i + 1] === "\n") i++;
        field += "\n";
      } else field += ch;
      continue;
    }
    if (ch === '"' && field.length === 0) { quoted = true; continue; }
    if (ch === "\t") { headers.push(field.trim()); field = ""; continue; }
    if (ch === "\r" || ch === "\n") break;
    field += ch;
  }
  headers.push(field.trim());
  return headers.map(value => value.replace(/^"|"$/g, ""));
}
function statusLabel(status: ImportRow["status"]) {
  return status === "READY" ? "Ready to create" : status === "INVALID" ? "Needs correction" : status === "CREATED" ? "Created" : "Reused";
}

export default function TsvImportWorkspace({ apiRequest, workspaceId, workspaceName }: {
  apiRequest: ApiRequest; workspaceId: string; workspaceName: string;
}) {
  const [filename, setFilename] = useState("");
  const [source, setSource] = useState("");
  const [headers, setHeaders] = useState<string[]>([]);
  const [mapping, setMapping] = useState<Mapping>({});
  const [batch, setBatch] = useState<ImportBatch | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const workspaceRef = useRef(workspaceId);
  workspaceRef.current = workspaceId;
  useEffect(() => {
    setFilename(""); setSource(""); setHeaders([]); setMapping({});
    setBatch(null); setIdempotencyKey(""); setNotice("");
  }, [workspaceId]);

  const unknownHeaders = useMemo(() => headers.filter(header => !Object.values(mapping).includes(header)), [headers, mapping]);

  async function selectFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError(""); setNotice(""); setBatch(null); setIdempotencyKey("");
    if (file.size > 1_000_000) { setSource(""); setHeaders([]); setError("The TSV file must be 1 MB or smaller."); return; }
    try {
      const content = await file.text();
      const nextHeaders = extractHeaders(content);
      setFilename(file.name); setSource(content); setHeaders(nextHeaders); setMapping(suggestedMapping(nextHeaders));
    } catch { setError("Unable to read this file as text. Please choose a UTF-8 TSV file."); }
  }

  function updateMapping(field: Field, value: string) {
    setMapping(current => ({ ...current, [field]: value || undefined }));
    setBatch(null); setIdempotencyKey("");
  }

  async function preview() {
    if (!workspaceId) { setError("Choose a Workspace before importing."); return; }
    if (!source) { setError("Choose a TSV file first."); return; }
    for (const field of ["word", "pos", "vietnameseMeaning"] as const) {
      if (!mapping[field]) { setError(`Map a TSV column to ${field} before preview.`); return; }
    }
    const targetWorkspaceId = workspaceId;
    const key = idempotencyKey || crypto.randomUUID();
    setIdempotencyKey(key); setBusy(true); setError(""); setNotice(""); setBatch(null);
    try {
      const result = await apiRequest<ImportBatch & { unknownHeaders?: string[]; headers?: string[] }>(
        `/workspaces/${targetWorkspaceId}/imports/preview`,
        { method: "POST", body: JSON.stringify({ filename, tsv: source, mapping, idempotencyKey: key }) },
      );
      if (workspaceRef.current !== targetWorkspaceId) return;
      setBatch(result); setSource("");
      setNotice("Preview saved. No canonical vocabulary records have been created yet.");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to preview this TSV."); }
    finally { setBusy(false); }
  }

  async function commit() {
    if (!batch || batch.status === "COMMITTED" || batch.readyRows === 0) return;
    const targetWorkspaceId = workspaceId;
    if (batch.workspaceId !== targetWorkspaceId) { setError("The active Workspace changed. Create a new preview for this Workspace."); return; }
    if (!window.confirm(`Commit ${batch.readyRows} valid row(s) to “${workspaceName}”? ${batch.invalidRows} invalid row(s) will remain skipped. Existing canonical records will not be overwritten.`)) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const result = await apiRequest<ImportBatch>(`/imports/${batch.id}/commit`, { method: "POST" });
      if (workspaceRef.current !== targetWorkspaceId) return;
      setBatch(result);
      setNotice(`Import committed: ${result.createdSenses} new sense(s), ${result.reusedSenses} reused sense(s), ${result.invalidRows} invalid row(s) skipped.`);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to commit this import. The preview remains available for a safe retry."); }
    finally { setBusy(false); }
  }

  return <div className="tsv-import-workspace">
    <div className="page-heading"><div><p className="eyebrow">STRICT BULK IMPORT · 2.0-E</p><h1>Import vocabulary from TSV</h1>
      <p>Target Workspace: <strong>{workspaceName || "Not selected"}</strong>. One row represents one SenseNode. Preview and validate before anything is saved.</p></div>
    </div>
    {error && <p className="form-error" role="alert">{error}</p>}
    {notice && <p className="notice-banner" role="status">{notice}</p>}
    <section className="content-card">
      <p className="eyebrow">STEP 1 · SELECT FILE</p><h2>Choose a UTF-8 TSV file</h2>
      <p className="muted-copy">Maximum 1 MB and 500 data rows. The original file is processed for preview; only normalized row data and outcomes are retained as import provenance.</p>
      <label className="field"><span>TSV file</span><input type="file" accept=".tsv,.txt,text/tab-separated-values,text/plain" onChange={event => void selectFile(event)} /></label>
      {filename && <p className="helper-text">Selected: {filename} · {headers.length} column(s)</p>}
    </section>
    {headers.length > 0 && !batch && <section className="content-card section-spacer">
      <p className="eyebrow">STEP 2 · MAP COLUMNS</p><h2>Confirm column mapping</h2>
      <p className="muted-copy">The importer recognizes explicit Vietnamese-meaning headers. A generic “meaning” header is intentionally not assumed to be Vietnamese; map it yourself if that is what the column contains.</p>
      <div className="workspace-grid">
        {FIELDS.map(field => <label className="field" key={field.key}><span>{field.label}{field.required ? " *" : " (optional)"}</span>
          <select value={mapping[field.key] ?? ""} onChange={event => updateMapping(field.key, event.target.value)}>
            <option value="">Not mapped</option>{headers.map((header, index) => <option key={index} value={header} disabled={Object.entries(mapping).some(([mappedField, mappedHeader]) => mappedField !== field.key && mappedHeader === header)}>{header}</option>)}
          </select>
        </label>)}
      </div>
      {unknownHeaders.length > 0 && <p className="helper-text">Unmapped / unrecognized columns: {unknownHeaders.join(", ")}. They will not be imported.</p>}
      <button className="primary-button" type="button" onClick={() => void preview()} disabled={busy || !source || !mapping.word || !mapping.pos || !mapping.vietnameseMeaning}>{busy ? "Validating…" : "Preview and validate rows"} <span>→</span></button>
    </section>}
    {batch && <section className="content-card section-spacer">
      <div className="card-title-row"><div><p className="eyebrow">STEP 3 · REVIEW</p><h2>Import preview</h2></div><span className="type-pill">{batch.status}</span></div>
      <div className="graph-stats">
        <div className="stat-card"><span className="stat-label">TOTAL ROWS</span><strong>{batch.totalRows}</strong></div>
        <div className="stat-card"><span className="stat-label">VALID ROWS</span><strong>{batch.readyRows}</strong></div>
        <div className="stat-card"><span className="stat-label">INVALID ROWS</span><strong>{batch.invalidRows}</strong></div>
      </div>
      {batch.unknownHeaders && batch.unknownHeaders.length > 0 && <p className="helper-text">Ignored columns: {batch.unknownHeaders.join(", ")}</p>}
      <div className="entry-list">
        {batch.rows.map(row => <article className="entry-card" key={row.id}>
          <div className="entry-heading"><strong>Row {row.rowNumber} · {String(row.normalizedInput.headword ?? "")}</strong><span className="type-pill">{statusLabel(row.status)}</span></div>
          <p>{String(row.normalizedInput.partOfSpeech ?? "")} · {String(row.normalizedInput.vietnameseMeaning ?? "")}</p>
          {row.outcome && <small>WordProfile: {String(row.outcome.profileAction)} · SenseNode: {String(row.outcome.senseAction)}</small>}
          {row.error && <p className="form-error">{row.error}</p>}
        </article>)}
      </div>
      {batch.status === "PREVIEWED"
        ? <button className="primary-button" type="button" onClick={() => void commit()} disabled={busy || batch.readyRows === 0}>{busy ? "Committing…" : `Commit ${batch.readyRows} valid row(s)`} <span>→</span></button>
        : <p className="notice-banner" role="status">This batch is committed. Repeating the request will return the same result without creating duplicates.</p>}
    </section>}
    <section className="content-card section-spacer">
      <p className="eyebrow">IMPORT RULES</p><h2>What happens to your vocabulary?</h2>
      <ul>
        <li>WordProfile identity is resolved by headword and lexical type. POS does not create a separate WordProfile.</li>
        <li>An exact same-POS and same-Vietnamese-meaning match is reused. Different meanings remain distinct senses.</li>
        <li>Missing Vietnamese meaning is an error; no meaning is invented.</li>
        <li>Existing user-authored data is never overwritten. Existing CUSTOM Workspace selections are preserved.</li>
        <li>Preview performs no canonical writes. Only the explicit commit action creates or reuses records.</li>
        <li>Import does not generate semantic Bonds and does not call Gemini.</li>
      </ul>
    </section>
  </div>;
}
