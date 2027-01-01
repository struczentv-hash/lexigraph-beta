import { createContext, useCallback, useContext, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import type { CEFRBand, LexicalType, PartOfSpeech, SenseNode, WordProfile } from "./domain/types";

type ApiRequest = <T,>(path: string, init?: RequestInit) => Promise<T>;
type Profile = WordProfile & { senses: SenseNode[] };
type Block = "VocabularyPageTitle" | "VocabularyWordList" | "VocabularyAddEditForm" | "VocabularySelectedWord" | "VocabularySenseList";
type Runtime = {
  profiles: Profile[];
  filtered: Profile[];
  selected: Profile | null;
  loading: boolean;
  saving: boolean;
  error: string;
  search: string;
  setSearch: (value: string) => void;
  select: (id: string) => void;
  formOpen: boolean;
  editing: boolean;
  headword: string;
  setHeadword: (value: string) => void;
  lexicalType: LexicalType;
  setLexicalType: (value: LexicalType) => void;
  pronunciation: string;
  setPronunciation: (value: string) => void;
  cefrBand: CEFRBand | "";
  setCefrBand: (value: CEFRBand | "") => void;
  startCreate: () => void;
  startEdit: () => void;
  cancelForm: () => void;
  saveWord: (event: FormEvent<HTMLFormElement>) => Promise<void>;
  senseMeaning: string;
  setSenseMeaning: (value: string) => void;
  sensePos: PartOfSpeech;
  setSensePos: (value: PartOfSpeech) => void;
  saveSense: (event: FormEvent<HTMLFormElement>) => Promise<void>;
};
const RuntimeContext = createContext<Runtime | null>(null);
const bands: CEFRBand[] = ["A1", "A2", "B1", "B2", "C1", "C2"];
const parts: PartOfSpeech[] = ["NOUN", "VERB", "ADJECTIVE", "ADVERB", "PRONOUN", "DETERMINER", "PREPOSITION", "CONJUNCTION", "INTERJECTION"];

export function VocabularyFunctionalProvider({ apiRequest, workspaceId, children }: { apiRequest: ApiRequest; workspaceId: string; children: ReactNode }) {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [headword, setHeadword] = useState("");
  const [lexicalType, setLexicalType] = useState<LexicalType>("WORD");
  const [pronunciation, setPronunciation] = useState("");
  const [cefrBand, setCefrBand] = useState<CEFRBand | "">("");
  const [senseMeaning, setSenseMeaning] = useState("");
  const [sensePos, setSensePos] = useState<PartOfSpeech>("NOUN");
  const [saving, setSaving] = useState(false);

  const refresh = useCallback(async (preferredId?: string) => {
    setLoading(true); setError("");
    try {
      const rows = await apiRequest<Profile[]>(`/workspaces/${workspaceId}/word-profiles`);
      setProfiles(rows);
      const nextId = preferredId && rows.some(item => item.id === preferredId) ? preferredId : rows[0]?.id ?? "";
      setSelectedId(nextId);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load vocabulary."); }
    finally { setLoading(false); }
  }, [apiRequest, workspaceId]);
  useEffect(() => { void refresh(); }, [refresh]);

  const selectedSummary = profiles.find(item => item.id === selectedId) ?? null;
  const select = useCallback((id: string) => setSelectedId(id), []);
  const filtered = useMemo(() => {
    const q = search.trim().toLocaleLowerCase();
    if (!q) return profiles;
    return profiles.filter(item => item.headword.toLocaleLowerCase().includes(q) ||
      item.senses.some(sense => [sense.vietnameseMeaning, sense.definition ?? ""].some(value => value.toLocaleLowerCase().includes(q))));
  }, [profiles, search]);

  const startCreate = () => { setEditing(false); setHeadword(""); setLexicalType("WORD"); setPronunciation(""); setCefrBand(""); setFormOpen(true); };
  const startEdit = () => {
    if (!selectedSummary) return;
    setEditing(true); setHeadword(selectedSummary.headword); setLexicalType(selectedSummary.lexicalType);
    setPronunciation(selectedSummary.pronunciation ?? ""); setCefrBand(selectedSummary.cefrBand ?? ""); setFormOpen(true);
  };
  const cancelForm = () => setFormOpen(false);
  const saveWord = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setSaving(true); setError("");
    try {
      if (!headword.trim()) throw new Error("Enter a word, phrase or idiom.");
      if (lexicalType === "WORD" && /\\s/.test(headword.trim())) throw new Error("A WORD must be a single word. Choose PHRASE or IDIOM for multi-word items.");
      if (editing && selectedSummary) {
        await apiRequest(`/word-profiles/${selectedSummary.id}`, { method: "PATCH", body: JSON.stringify({
          headword: headword.trim(), lexicalType, pronunciation: pronunciation.trim() || null, cefrBand: cefrBand || null,
        }) });
        await refresh(selectedSummary.id);
      } else {
        const created = await apiRequest<WordProfile>("/word-profiles", { method: "POST", body: JSON.stringify({
          headword: headword.trim(), lexicalType, pronunciation: pronunciation.trim() || null, cefrBand: cefrBand || null,
        }) });
        const memberships = await apiRequest<Array<{ id: string }>>(`/workspaces/${workspaceId}/word-profiles`);
        if (!memberships.some(item => item.id === created.id)) {
          await apiRequest(`/workspaces/${workspaceId}/word-profiles`, { method: "POST", body: JSON.stringify({ wordProfileId: created.id }) });
        }
        await refresh(created.id);
      }
      setFormOpen(false);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to save vocabulary."); }
    finally { setSaving(false); }
  };
  const saveSense = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); if (!selectedSummary || !senseMeaning.trim()) return;
    setSaving(true); setError("");
    try {
      await apiRequest("/sense-nodes", { method: "POST", body: JSON.stringify({
        wordProfileId: selectedSummary.id, partOfSpeech: sensePos, vietnameseMeaning: senseMeaning.trim(),
      }) });
      setSenseMeaning(""); await refresh(selectedSummary.id);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to add this sense."); }
    finally { setSaving(false); }
  };
  const value: Runtime = {
    profiles, filtered, selected: selectedSummary, loading, saving, error, search, setSearch, select,
    formOpen, editing, headword, setHeadword, lexicalType, setLexicalType, pronunciation, setPronunciation,
    cefrBand, setCefrBand, startCreate, startEdit, cancelForm, saveWord,
    senseMeaning, setSenseMeaning, sensePos, setSensePos, saveSense,
  };
  return <RuntimeContext.Provider value={value}>{children}</RuntimeContext.Provider>;
}

function useRuntime(): Runtime {
  const value = useContext(RuntimeContext);
  if (!value) throw new Error("Vocabulary functional blocks require VocabularyFunctionalProvider.");
  return value;
}

export function VocabularyFunctionalBlock({ block, readOnly = false }: { block: Block; readOnly?: boolean }) {
  const r = useRuntime();
  const domainDisabled = readOnly;
  if (block === "VocabularyPageTitle") return <header className="page-heading" data-vocabulary-functional-block={block}>
    <div><p className="eyebrow">PERSONAL KNOWLEDGE GRAPH</p><h1>Vocabulary workspace</h1><p>Your canonical Word Profiles and their individual meanings.</p></div>
    {!domainDisabled && <button className="primary-button" type="button" onClick={r.startCreate}>＋ Add entry</button>}
  </header>;
  if (block === "VocabularyWordList") return <section className="content-card vocab-library" data-vocabulary-functional-block={block}>
    <label className="field"><span>Search vocabulary</span><input aria-label="Search vocabulary" value={r.search} onChange={event => r.setSearch(event.target.value)} disabled={domainDisabled} placeholder="Search words and meanings…" /></label>
    <div className="card-title-row"><h2>Word List <span className="count-badge">{r.profiles.length}</span></h2></div>
    {r.loading ? <p className="helper-text">Loading your library…</p> : r.filtered.length === 0 ? <p className="helper-text">No matching entries.</p> :
      <div className="vocab-list">{r.filtered.map(item => <button type="button" key={item.id} className={r.selected?.id === item.id ? "vocab-list-item selected" : "vocab-list-item"} aria-current={r.selected?.id === item.id ? "true" : undefined} disabled={domainDisabled} onClick={() => r.select(item.id)}><span><strong>{item.headword}</strong><small>{item.senses?.length ?? 0} meanings</small></span><span className="vocab-chevron">›</span></button>)}</div>}
  </section>;
  if (block === "VocabularyAddEditForm") return <section className="content-card vocab-editor" data-vocabulary-functional-block={block}>
    {r.formOpen && !domainDisabled ? <><div className="card-title-row"><h2>{r.editing ? "Edit vocabulary" : "Add vocabulary"}</h2><button type="button" className="quiet-button" onClick={r.cancelForm}>Cancel</button></div>
      <form className="vocab-form-grid" onSubmit={event => void r.saveWord(event)}>
        <label className="field"><span>Word / phrase / idiom</span><input value={r.headword} onChange={event => r.setHeadword(event.target.value)} required maxLength={256}/></label>
        <label className="field"><span>Lexical type</span><select value={r.lexicalType} onChange={event => r.setLexicalType(event.target.value as LexicalType)}><option value="WORD">Word</option><option value="PHRASE">Phrase</option><option value="IDIOM">Idiom</option></select></label>
        <label className="field"><span>CEFR band</span><select value={r.cefrBand} onChange={event => r.setCefrBand(event.target.value as CEFRBand | "")}><option value="">Not assigned</option>{bands.map(band => <option key={band}>{band}</option>)}</select></label>
        <label className="field vocab-wide"><span>AmE pronunciation (IPA)</span><input value={r.pronunciation} onChange={event => r.setPronunciation(event.target.value)} maxLength={256}/></label>
        <div className="vocab-wide vocab-actions"><button className="primary-button" disabled={r.saving}>{r.saving ? "Saving…" : r.editing ? "Save changes" : "Create entry"}</button></div>
      </form></> : <><h2>{r.editing ? "Edit WordProfile" : "Add/Edit Word"}</h2><p className="helper-text">Use the Page title block to start a new entry or the selected-word block to edit it.</p></>}
  </section>;
  if (block === "VocabularySelectedWord") return <section className="content-card vocab-profile-shell" data-vocabulary-functional-block={block}>
    {!r.selected ? <p className="helper-text">Select a WordProfile to view its details.</p> : <><header className="vocab-profile-heading"><div><p className="eyebrow">WORD PROFILE</p><h2>{r.selected.headword}</h2><div className="vocab-profile-header-meta">{r.selected.pronunciation && <span><small>PRONUNCIATION</small><strong>{r.selected.pronunciation}</strong></span>}{r.selected.cefrBand && <span><small>CEFR BAND</small><strong>{r.selected.cefrBand}</strong></span>}</div></div>{!domainDisabled && <button type="button" className="quiet-button" onClick={r.startEdit}>Edit WordProfile</button>}</header></>}
  </section>;
  return <section className="content-card vocab-profile-shell" data-vocabulary-functional-block={block}>
    <div className="vocab-section-heading"><div><p className="eyebrow">MEANING LAYER</p><h2>Senses <span className="count-badge">{r.selected?.senses?.length ?? 0}</span></h2></div></div>
    {!r.selected ? <p className="helper-text">Select a WordProfile to view its senses.</p> : <>
      {r.selected.senses?.length ? <div className="sense-node-list">{r.selected.senses.map((sense, index) => <article className="workspace-sense" key={sense.id}><div className="sense-accordion-trigger"><span className="sense-accordion-index">{String(index + 1).padStart(2, "0")}</span><span className="sense-accordion-copy"><span className="sense-accordion-meaning">{sense.vietnameseMeaning}</span>{sense.definition && <span className="sense-accordion-definition">{sense.definition}</span>}</span><span className="pos-tag">{sense.partOfSpeech}</span></div></article>)}</div> : <p className="helper-text">No senses yet.</p>}
      {!domainDisabled && <form className="vocab-form-grid" onSubmit={event => void r.saveSense(event)}><label className="field"><span>Part of speech</span><select value={r.sensePos} onChange={event => r.setSensePos(event.target.value as PartOfSpeech)}>{parts.map(pos => <option key={pos}>{pos}</option>)}</select></label><label className="field"><span>Vietnamese meaning</span><input value={r.senseMeaning} onChange={event => r.setSenseMeaning(event.target.value)} required maxLength={10000}/></label><div className="vocab-wide vocab-actions"><button className="primary-button" disabled={r.saving || !r.senseMeaning.trim()}>Add sense</button></div></form>}
    </>}
  </section>;
}
