import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
  buildIncomingItems,
  createDraftItem,
  getPendingImportSubmission,
  validateDraftItems,
  type DraftItem,
  type DraftSense,
  type ImportValidationIssue,
} from "./domain/import-batch.js";
import { extractProposalReview } from "./domain/proposal-review.js";
import { describeAIJobStatus, describeAIProposalStatus, formatValidationErrors } from "./domain/import-status.js";

type AIJob = {
  id: string;
  jobType: string;
  status: string;
  attemptCount: number;
  lastError: string | null;
  createdAt: string;
  availableAt: string;
  startedAt: string | null;
  completedAt: string | null;
};
type AIProposal = {
  id: string;
  sourceJobId: string | null;
  type: string;
  status: string;
  payload: unknown;
  validationErrors: unknown;
  createdAt: string;
};
type ApiRequest = <T,>(path: string, init?: RequestInit) => Promise<T>;

function newDraftItem(): DraftItem {
  return createDraftItem(`item-${crypto.randomUUID()}`, `sense-${crypto.randomUUID()}`);
}

function dateLabel(value: string | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toLocaleString();
}

function FieldErrors({ issues }: { issues: ImportValidationIssue[] }) {
  if (issues.length === 0) return null;
  return <span className="form-error field-error-list" role="alert">{issues.map((issue, index) => <span key={`${issue.field}-${index}`}>{issue.message}</span>)}</span>;
}

export default function ImportWorkspace({ apiRequest, isAdmin = false }: { apiRequest: ApiRequest; isAdmin?: boolean }) {
  const [items, setItems] = useState<DraftItem[]>(() => [newDraftItem()]);
  const [jobs, setJobs] = useState<AIJob[]>([]);
  const [proposals, setProposals] = useState<AIProposal[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showValidation, setShowValidation] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const pendingSubmission = useRef<{ key: string; payload: string } | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [jobRows, proposalRows] = await Promise.all([
        apiRequest<AIJob[]>("/ai-jobs"),
        apiRequest<AIProposal[]>("/ai-proposals"),
      ]);
      setJobs(jobRows);
      setProposals(proposalRows);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load import history.");
    } finally {
      setLoading(false);
    }
  }, [apiRequest]);

  useEffect(() => { void refresh(); }, [refresh]);

  const validationIssues = showValidation ? validateDraftItems(items) : [];
  const issuesFor = (itemKey: string, senseId: string | null, field: string) =>
    validationIssues.filter((issue) => issue.itemKey === itemKey && issue.senseId === senseId && issue.field === field);
  const globalIssues = validationIssues.filter((issue) => issue.itemKey === null);

  function updateItem(itemKey: string, patch: Partial<DraftItem>) {
    setItems((current) => current.map((item) => item.itemKey === itemKey ? { ...item, ...patch } : item));
    setError("");
  }

  function updateSense(itemKey: string, senseId: string, patch: Partial<DraftSense>) {
    setItems((current) => current.map((item) => item.itemKey === itemKey
      ? { ...item, senses: item.senses.map((sense) => sense.id === senseId ? { ...sense, ...patch } : sense) }
      : item));
    setError("");
  }

  function addItem() {
    if (items.length >= 100) return;
    setItems((current) => [...current, newDraftItem()]);
  }

  function removeItem(itemKey: string) {
    setItems((current) => current.filter((item) => item.itemKey !== itemKey));
  }

  function addSense(itemKey: string) {
    setItems((current) => current.map((item) => item.itemKey === itemKey && item.senses.length < 50
      ? { ...item, senses: [...item.senses, {
        id: `sense-${crypto.randomUUID()}`, partOfSpeech: "NOUN" as DraftSense["partOfSpeech"], definition: "",
        vietnameseMeaning: "", context: "", register: "", connotation: "", intensity: "", examplesText: "",
      }] }
      : item));
  }

  function removeSense(itemKey: string, senseId: string) {
    setItems((current) => current.map((item) => item.itemKey === itemKey
      ? { ...item, senses: item.senses.filter((sense) => sense.id !== senseId) }
      : item));
  }

  async function cancelJob(jobId: string) {
    setError("");
    try {
      await apiRequest(`/ai-jobs/${jobId}`, { method: "DELETE" });
      setNotice("Queued import job cancelled by ADMIN.");
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to cancel this import job.");
    }
  }

  async function resumeQueue() {
    setError("");
    try {
      await apiRequest("/ai-jobs/resume", { method: "POST" });
      setNotice("AI queue resumed by ADMIN. Pending jobs are eligible for processing.");
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to resume the AI queue.");
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setNotice("");
    setShowValidation(true);

    const issues = validateDraftItems(items);
    if (issues.length > 0) {
      setError("Please correct the highlighted fields. Valid neighboring items remain in your draft.");
      setSubmitting(false);
      return;
    }

    try {
      const incomingItems = buildIncomingItems(items);
      const payload = JSON.stringify({ incomingItems });
      pendingSubmission.current = getPendingImportSubmission(
        pendingSubmission.current, payload, () => crypto.randomUUID(),
      );
      const job = await apiRequest<AIJob>("/ai-jobs", {
        method: "POST",
        body: JSON.stringify({
          jobType: "ANALYZE_IMPORT",
          idempotencyKey: pendingSubmission.current.key,
          payload: { incomingItems },
        }),
      });
      pendingSubmission.current = null;
      setNotice(`Batch import job created: ${job.id}. All ${incomingItems.length} item(s) and ${incomingItems.reduce((count, item) => count + item.senses.length, 0)} sense(s) were submitted together.`);
      setItems([newDraftItem()]);
      setShowValidation(false);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to enqueue import. The same submission key will be reused if you retry without changing the batch.");
    } finally {
      setSubmitting(false);
    }
  }

  return <div className="import-workspace">
    <div className="page-heading">
      <div>
        <p className="eyebrow">VOCABULARY PIPELINE</p>
        <h1>Import & AI review</h1>
        <p>Submit multiple lexical items and senses in one batch, then inspect job and proposal outcomes.</p>
      </div>
      <div className="entry-actions">
        {isAdmin && jobs.some((job) => job.status === "PENDING" && job.lastError?.includes("Gemini queue is paused")) && (
          <button className="secondary-button" type="button" onClick={() => void resumeQueue()}>Resume AI queue</button>
        )}
        <button className="secondary-button" type="button" onClick={() => void refresh()} disabled={loading}>
          {loading ? "Refreshing…" : "Refresh status"}
        </button>
      </div>
    </div>

    <div className="workspace-grid">
      <section className="content-card">
        <p className="eyebrow">NEW BATCH IMPORT</p>
        <h2>Build an import batch</h2>
        <p className="muted-copy">Up to 100 lexical items per batch and up to 50 senses per item. No AI provider is called by the browser. All rows are submitted together after local validation.</p>
        <form onSubmit={submit} className="login-form">
          {globalIssues.length > 0 && <FieldErrors issues={globalIssues} />}
          {items.map((item, itemIndex) => (
            <section className="batch-item-card" key={item.itemKey}>
              <div className="batch-item-header">
                <div><p className="eyebrow">ITEM {itemIndex + 1}</p><h3>{item.headword.trim() || "Untitled item"}</h3></div>
                <button className="quiet-button" type="button" onClick={() => removeItem(item.itemKey)} disabled={items.length === 1}>Remove item</button>
              </div>
              <label className="field">
                <span>Word / phrase / idiom *</span>
                <input value={item.headword} onChange={(event) => updateItem(item.itemKey, { headword: event.target.value })} aria-required="true" maxLength={200} />
                <FieldErrors issues={issuesFor(item.itemKey, null, "headword")} />
              </label>
              <div className="field-row">
                <label className="field"><span>Lexical type</span>
                  <select value={item.lexicalType} onChange={(event) => updateItem(item.itemKey, { lexicalType: event.target.value as DraftItem["lexicalType"] })}>
                    <option value="WORD">WORD</option><option value="PHRASE">PHRASE</option><option value="IDIOM">IDIOM</option>
                  </select>
                </label>
                <label className="field"><span>AmE IPA <small>optional</small></span>
                  <input value={item.pronunciation} onChange={(event) => updateItem(item.itemKey, { pronunciation: event.target.value })} maxLength={500} />
                  <FieldErrors issues={issuesFor(item.itemKey, null, "pronunciation")} />
                </label>
              </div>
              {item.senses.map((sense, senseIndex) => (
                <section className="sense-card" key={sense.id}>
                  <div className="batch-item-header">
                    <div><p className="eyebrow">SENSE {senseIndex + 1}</p><h4>{sense.vietnameseMeaning.trim() || "Meaning not entered"}</h4></div>
                    <button className="quiet-button" type="button" onClick={() => removeSense(item.itemKey, sense.id)} disabled={item.senses.length === 1}>Remove sense</button>
                  </div>
                  <label className="field"><span>Part of speech *</span>
                    <select value={sense.partOfSpeech} onChange={(event) => updateSense(item.itemKey, sense.id, { partOfSpeech: event.target.value as DraftSense["partOfSpeech"] })}>
                      <option value="NOUN">NOUN</option><option value="VERB">VERB</option><option value="ADJECTIVE">ADJECTIVE</option><option value="ADVERB">ADVERB</option><option value="PRONOUN">PRONOUN</option><option value="DETERMINER">DETERMINER</option><option value="PREPOSITION">PREPOSITION</option><option value="CONJUNCTION">CONJUNCTION</option><option value="INTERJECTION">INTERJECTION</option>
                    </select>
                    <FieldErrors issues={issuesFor(item.itemKey, sense.id, "partOfSpeech")} />
                  </label>
                  <label className="field"><span>Vietnamese meaning *</span>
                    <input value={sense.vietnameseMeaning} onChange={(event) => updateSense(item.itemKey, sense.id, { vietnameseMeaning: event.target.value })} aria-required="true" maxLength={2000} />
                    <FieldErrors issues={issuesFor(item.itemKey, sense.id, "vietnameseMeaning")} />
                  </label>
                  <label className="field"><span>English definition <small>optional</small></span>
                    <textarea rows={2} value={sense.definition} onChange={(event) => updateSense(item.itemKey, sense.id, { definition: event.target.value })} maxLength={5000} />
                    <FieldErrors issues={issuesFor(item.itemKey, sense.id, "definition")} />
                  </label>
                  <div className="field-row">
                    <label className="field"><span>Context <small>optional</small></span><input value={sense.context} onChange={(event) => updateSense(item.itemKey, sense.id, { context: event.target.value })} maxLength={2000} /><FieldErrors issues={issuesFor(item.itemKey, sense.id, "context")} /></label>
                    <label className="field"><span>Register <small>optional</small></span><input value={sense.register} onChange={(event) => updateSense(item.itemKey, sense.id, { register: event.target.value })} maxLength={200} /><FieldErrors issues={issuesFor(item.itemKey, sense.id, "register")} /></label>
                  </div>
                  <div className="field-row">
                    <label className="field"><span>Connotation <small>optional</small></span><input value={sense.connotation} onChange={(event) => updateSense(item.itemKey, sense.id, { connotation: event.target.value })} maxLength={500} /><FieldErrors issues={issuesFor(item.itemKey, sense.id, "connotation")} /></label>
                    <label className="field"><span>Intensity <small>optional</small></span><input value={sense.intensity} onChange={(event) => updateSense(item.itemKey, sense.id, { intensity: event.target.value })} maxLength={200} /><FieldErrors issues={issuesFor(item.itemKey, sense.id, "intensity")} /></label>
                  </div>
                  <label className="field"><span>Example sentences <small>one per line, up to 30</small></span>
                    <textarea rows={3} value={sense.examplesText} onChange={(event) => updateSense(item.itemKey, sense.id, { examplesText: event.target.value })} />
                    <FieldErrors issues={issuesFor(item.itemKey, sense.id, "examplesText")} />
                  </label>
                </section>
              ))}
              <button className="quiet-button" type="button" onClick={() => addSense(item.itemKey)} disabled={item.senses.length >= 50}>+ Add another sense</button>
            </section>
          ))}
          <button className="secondary-button" type="button" onClick={addItem} disabled={items.length >= 100}>+ Add lexical item ({items.length}/100)</button>
          {error && <p className="form-error" role="alert">{error}</p>}
          {notice && <p className="notice-banner" role="status">{notice}</p>}
          <button className="primary-button" type="submit" disabled={submitting}>{submitting ? "Enqueuing batch…" : "Create batch analysis job"} <span>→</span></button>
        </form>
      </section>

      <section className="content-card">
        <p className="eyebrow">PROCESSING QUEUE</p><h2>My AIJobs</h2>
        {jobs.length === 0 ? <p className="muted-copy">No import jobs yet.</p> : <div className="entry-list">
          {jobs.map((job) => (
            <article className="entry-card" key={job.id}>
              <div className="entry-heading"><strong>{job.jobType}</strong><span className="type-pill">{job.status === "PENDING" && job.lastError?.toLowerCase().includes("quota") ? "Đang chờ quota" : job.status}</span></div>
              <p className="muted-copy">{job.status === "PENDING" && job.lastError?.toLowerCase().includes("quota") ? "Đang chờ quota dùng chung của Gemini. Các job khác cũng tạm dừng trong thời gian này." : describeAIJobStatus(job.status, job.attemptCount)}</p>
              <small>Created {dateLabel(job.createdAt) ?? "—"} · attempts {job.attemptCount}/5</small>
              {job.startedAt && <small>Last started {dateLabel(job.startedAt)}</small>}
              {job.availableAt && job.status === "PENDING" && <small>{job.attemptCount > 0 ? "Next eligible retry" : "Available from"}: {dateLabel(job.availableAt) ?? "—"}</small>}
              {job.completedAt && <small>Completed {dateLabel(job.completedAt)}</small>}
              <small>Job {job.id}</small>
              {job.lastError && <p className="form-error">{job.lastError}</p>}
              {isAdmin && job.status === "PENDING" && <button className="quiet-button" type="button" onClick={() => void cancelJob(job.id)}>Cancel pending job</button>}
              {proposals.filter((proposal) => proposal.sourceJobId === job.id).map((proposal) => (
                <p className="helper-text" key={proposal.id}>Proposal: {proposal.status} · {proposal.id}</p>
              ))}
            </article>
          ))}
        </div>}

        <p className="eyebrow section-spacer">PROPOSAL OUTCOMES</p><h2>AIProposals</h2>
        {proposals.length === 0 ? <p className="muted-copy">No proposals available. A proposal appears after a worker processes an import job.</p> : <div className="entry-list">
          {proposals.map((proposal) => (
            <article className="entry-card" key={proposal.id}>
              <div className="entry-heading"><strong>{proposal.type}</strong><span className="type-pill">{proposal.status}</span></div>
              <p className="muted-copy">{describeAIProposalStatus(proposal.status)}</p>
              <small>{dateLabel(proposal.createdAt) ?? "—"} · {proposal.id}</small>
              {proposal.sourceJobId && <small>Source job {proposal.sourceJobId}</small>}
              {formatValidationErrors(proposal.validationErrors).length > 0 && (
                <ul className="form-error field-error-list">
                  {formatValidationErrors(proposal.validationErrors).map((message, index) => <li key={index}>{message}</li>)}
                </ul>
              )}
              <ProposalReview payload={proposal.payload} />
              <details><summary>View raw proposal payload</summary><pre className="proposal-json">{JSON.stringify(proposal.payload, null, 2)}</pre></details>
            </article>
          ))}
        </div>}
      </section>
    </div>
    <p className="muted-copy">AI processing remains gated by backend Gemini/free-tier configuration. Jobs may remain PENDING while the worker is disabled or while the project-wide queue is paused. Quota deferrals do not consume attempts. ADMIN can resume a configuration-paused queue after correcting the provider setup, or cancel a queued job. Valid proposals are activated automatically by the backend after validation—this screen reports outcomes and does not approve or activate proposals.</p>
  </div>;
}

function ProposalReview({ payload }: { payload: unknown }) {
  const review = extractProposalReview(payload);
  if (!review) return <p className="muted-copy">This proposal does not contain a readable structured payload.</p>;
  return <div className="proposal-review">
    <section className="review-section">
      <h3>Batch input</h3>
      {review.inputItems.length === 0
        ? <p className="muted-copy">Input item details are unavailable in this proposal payload.</p>
        : <div className="entry-list">{review.inputItems.map((item) => (
          <article className="review-row" key={item.itemKey}>
            <strong>{item.headword || item.itemKey} <span className="type-pill">{item.lexicalType}</span></strong>
            <small>{item.senses.length} sense(s)</small>
            {item.senses.map((sense) => <small key={sense.index}>Sense {sense.index + 1}: {sense.partOfSpeech} · {sense.vietnameseMeaning}</small>)}
          </article>
        ))}</div>}
      <small>Existing graph context: {review.existingProfileCount} profile(s), {review.existingSenseCount} sense(s), {review.existingMeaningBondCount} MeaningBond(s), {review.existingWordformBondCount} WordformBond(s), {review.existingClusterCount} Cluster(s).</small>
    </section>

    {review.summary && <section className="review-section"><h3>Analysis summary</h3><p>{review.summary}</p></section>}

    <section className="review-section">
      <h3>Sense resolution ({review.senseCandidates.length})</h3>
      {review.senseCandidates.length === 0 ? <p className="muted-copy">No sense candidates were stored.</p> : review.senseCandidates.map((candidate) => (
        <article className="review-row" key={candidate.index}>
          <div className="entry-heading"><strong>{candidate.sourceLabel}</strong><span className="type-pill">{candidate.resolution}</span></div>
          <p>{candidate.partOfSpeech} · {candidate.vietnameseMeaning}</p>
          {candidate.canonicalSenseId && <small>Canonical SenseNode: {candidate.canonicalSenseId}</small>}
          {candidate.confidence !== null && <small>AI confidence: {Math.round(candidate.confidence * 100)}%</small>}
          {candidate.rationale && <p className="muted-copy">{candidate.rationale}</p>}
        </article>
      ))}
    </section>

    <section className="review-section">
      <h3>Meaning relationships ({review.meaningRelationships.length})</h3>
      {review.meaningRelationships.map((item) => (
        <article className="review-row" key={item.index}>
          <strong>{item.relationship === "ANTONYM" ? "Antonym" : "Similarity"}</strong>
          <p>{item.left} ↔ {item.right}</p>
          {item.relationship === "SIMILARITY" && item.strength !== null && <small>Similarity Strength: {item.strength}/100</small>}
          {item.antonymMode && <small>Antonym subtype: {item.antonymMode}</small>}
          {item.confidence !== null && <small>AI confidence: {Math.round(item.confidence * 100)}%</small>}
          {item.rationale && <p className="muted-copy">{item.rationale}</p>}
        </article>
      ))}
      {review.meaningRelationships.length === 0 && <p className="muted-copy">No MeaningBond candidates.</p>}
    </section>

    <section className="review-section">
      <h3>Wordform relationships ({review.wordformRelationships.length})</h3>
      {review.wordformRelationships.map((item) => (
        <article className="review-row" key={item.index}>
          <strong>{item.left} ↔ {item.right}</strong>
          {item.decision && <small>Verifier decision: {item.decision}{item.level !== null ? ` · Level ${item.level}` : ""}</small>}
          {item.evidence && <p className="muted-copy">{item.evidence}</p>}
          {item.reason && <p className="muted-copy">{item.reason}</p>}
          {item.confidence !== null && <small>AI confidence: {Math.round(item.confidence * 100)}%</small>}
        </article>
      ))}
      {review.wordformRelationships.length === 0 && <p className="muted-copy">No WordformBond candidates.</p>}
    </section>

    <section className="review-section">
      <h3>Cluster operations ({review.clusterOperations.length})</h3>
      {review.clusterOperations.map((operation) => (
        <article className="review-row" key={operation.index}>
          <strong>{operation.title}</strong>
          <small>{operation.detail}</small>
          {operation.rationale && <p className="muted-copy">{operation.rationale}</p>}
        </article>
      ))}
      {review.clusterOperations.length === 0 && <p className="muted-copy">No Cluster operations.</p>}
    </section>
    {!review.hasStructuredResult && <p className="muted-copy">This is an older proposal payload without a structured analysis result.</p>}
  </div>;
}
