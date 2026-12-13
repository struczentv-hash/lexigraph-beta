import { useCallback, useEffect, useState } from "react";
import type { ChangeHistory } from "./domain/types";

type ApiRequest = <T,>(path: string, init?: RequestInit) => Promise<T>;
type HistoryItem = ChangeHistory & { user?: { username: string } };
type HistoryPage = { items: HistoryItem[]; nextCursor: string | null };

const ENTITY_LABEL: Record<ChangeHistory["entityType"], string> = {
  WORD_PROFILE: "Vocabulary entry",
  SENSE_NODE: "Meaning",
  SENSE_EXAMPLE: "Example",
  MEANING_BOND: "Meaning Bond",
  WORDFORM_BOND: "Wordform Bond",
  CLUSTER: "Cluster",
  CLUSTER_MEMBERSHIP: "Cluster membership",
};
const ACTION_LABEL: Record<ChangeHistory["action"], string> = {
  CREATED: "Created", UPDATED: "Updated", DELETED: "Deleted",
  MERGED: "Merged", SPLIT: "Split", MOVED: "Moved", ACTIVATED: "Activated",
};

function snapshotLabel(value: unknown): string {
  if (!value || typeof value !== "object" || Array.isArray(value)) return "";
  const record = value as Record<string, unknown>;
  for (const key of ["headword", "name", "vietnameseMeaning", "sentence", "type", "level"]) {
    if (typeof record[key] === "string" || typeof record[key] === "number") return String(record[key]);
  }
  return "";
}

export default function HistoryWorkspace({ apiRequest, isAdmin }: { apiRequest: ApiRequest; isAdmin: boolean }) {
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (cursor?: string) => {
    const params = new URLSearchParams({ limit: "50" });
    if (cursor) params.set("cursor", cursor);
    return apiRequest<HistoryPage>(`/change-history?${params.toString()}`);
  }, [apiRequest]);

  const refresh = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const page = await load();
      setItems(page.items); setNextCursor(page.nextCursor);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load change history.");
    } finally { setLoading(false); }
  }, [load]);

  useEffect(() => { void refresh(); }, [refresh]);

  async function loadMore() {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true); setError("");
    try {
      const page = await load(nextCursor);
      setItems(current => [...current, ...page.items]);
      setNextCursor(page.nextCursor);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load more history.");
    } finally { setLoadingMore(false); }
  }

  return <>
    <div className="page-heading">
      <div>
        <p className="eyebrow">AUDIT TRAIL</p>
        <h1>Change history</h1>
        <p>{isAdmin ? "Review recorded activity across Lexigraph accounts." : "Review changes made to your vocabulary and knowledge graph."}</p>
      </div>
      <button className="quiet-button" type="button" onClick={() => void refresh()} disabled={loading}>↻ Refresh</button>
    </div>
    {error && <p className="form-error" role="alert">{error}</p>}
    {loading ? <section className="content-card"><p className="helper-text">Loading change history…</p></section>
      : items.length === 0 ? <section className="content-card"><h2>No recorded changes yet</h2><p className="helper-text">New vocabulary, meaning, relationship, Cluster, and AI activation changes will appear here.</p></section>
      : <section className="content-card history-list" aria-label="Recorded changes">
        {items.map(item => {
          const before = snapshotLabel(item.beforeData);
          const after = snapshotLabel(item.afterData);
          return <article className="history-entry" key={item.id}>
            <div className="history-entry-heading">
              <div><strong>{ACTION_LABEL[item.action]} · {ENTITY_LABEL[item.entityType]}</strong>
                {isAdmin && item.user?.username && <span className="history-owner">{item.user.username}</span>}
              </div>
              <time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString()}</time>
            </div>
            <p className="history-summary">{after || before || (item.action === "DELETED" ? "Record deleted" : "Record changed")}</p>
            {item.reason && <p className="helper-text">{item.reason}</p>}
            {item.aiProposalId && <p className="history-reference">AI Proposal <code>{item.aiProposalId}</code></p>}
            {(item.beforeData != null || item.afterData != null) && <details className="history-details">
              <summary>View recorded details</summary>
              {item.beforeData != null && <div><strong>Before</strong><pre>{JSON.stringify(item.beforeData, null, 2)}</pre></div>}
              {item.afterData != null && <div><strong>After</strong><pre>{JSON.stringify(item.afterData, null, 2)}</pre></div>}
            </details>}
          </article>;
        })}
        {nextCursor && <button className="quiet-button history-load-more" type="button" onClick={() => void loadMore()} disabled={loadingMore}>{loadingMore ? "Loading…" : "Load older changes"}</button>}
      </section>}
  </>;
}
