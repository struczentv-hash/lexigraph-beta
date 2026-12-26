import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import type { CEFRBand, LexicalType, PartOfSpeech, SenseExample, SenseNode, WordProfile } from "./domain/types";

type ProfileSummary = WordProfile & { senses: SenseNode[]; inclusionMode?: "ALL" | "CUSTOM"; includedSenseIds?: string[] };
type ProfileDetail = WordProfile & { senses: Array<SenseNode & { examples: SenseExample[] }> };
type ApiRequest = <T,>(path: string, init?: RequestInit) => Promise<T>;

const CEFR_BANDS: CEFRBand[] = ["A1", "A2", "B1", "B2", "C1", "C2"];
const POS_OPTIONS: PartOfSpeech[] = ["NOUN", "VERB", "ADJECTIVE", "ADVERB", "PRONOUN", "DETERMINER", "PREPOSITION", "CONJUNCTION", "INTERJECTION"];
const POS_LABEL: Record<PartOfSpeech, string> = {
  NOUN: "Noun", VERB: "Verb", ADJECTIVE: "Adjective", ADVERB: "Adverb", PRONOUN: "Pronoun",
  DETERMINER: "Determiner", PREPOSITION: "Preposition", CONJUNCTION: "Conjunction", INTERJECTION: "Interjection",
};

export default function VocabularyWorkspace({ apiRequest, workspaceId }: { apiRequest: ApiRequest; workspaceId?: string }) {
  const [profiles, setProfiles] = useState<ProfileSummary[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const selectionRequestRef = useRef(0);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detail, setDetail] = useState<ProfileDetail | null>(null);
  const [expandedSenseId, setExpandedSenseId] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [headword, setHeadword] = useState("");
  const [lexicalType, setLexicalType] = useState<LexicalType>("WORD");
  const [pronunciation, setPronunciation] = useState("");
  const [cefrBand, setCefrBand] = useState<CEFRBand | "">("");
  const [senseForm, setSenseForm] = useState(false);
  const [editingSenseId, setEditingSenseId] = useState("");
  const [pos, setPos] = useState<PartOfSpeech>("NOUN");
  const [meaning, setMeaning] = useState("");
  const [definition, setDefinition] = useState("");
  const [context, setContext] = useState("");
  const [registerValue, setRegisterValue] = useState("");
  const [connotation, setConnotation] = useState("");
  const [intensity, setIntensity] = useState("");
  const [exampleSentence, setExampleSentence] = useState("");
  const [exampleTranslation, setExampleTranslation] = useState("");

  const refreshProfiles = useCallback(async (preferredId?: string) => {
    setLoading(true);
    setError("");
    const requestId = ++selectionRequestRef.current;
    try {
      const data = await apiRequest<ProfileSummary[]>(workspaceId ? `/workspaces/${workspaceId}/word-profiles` : "/word-profiles");
      if (requestId !== selectionRequestRef.current) return;
      setProfiles(data);
      const nextId = preferredId && data.some(item => item.id === preferredId) ? preferredId : data[0]?.id ?? "";
      setSelectedId(nextId);
      if (nextId) {
        setDetailLoading(true);
        const selected = await apiRequest<ProfileDetail>(`/word-profiles/${nextId}`);
        if (requestId !== selectionRequestRef.current) return;
        const summary = data.find(item => item.id === nextId);
        setDetail(summary?.inclusionMode === "CUSTOM"
          ? { ...selected, senses: selected.senses.filter(sense => summary.includedSenseIds?.includes(sense.id)) }
          : selected);
      } else { setDetail(null); setDetailLoading(false); }
    } catch (e) {
      if (requestId === selectionRequestRef.current) setError(e instanceof Error ? e.message : "Unable to load your vocabulary.");
    } finally {
      if (requestId === selectionRequestRef.current) { setLoading(false); setDetailLoading(false); }
    }
  }, [apiRequest, workspaceId]);

  useEffect(() => { void refreshProfiles(); }, [refreshProfiles]);
  useEffect(() => { setExpandedSenseId(detail?.senses[0]?.id ?? ""); }, [detail?.id, detail?.senses]);

  const filteredProfiles = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return profiles;
    return profiles.filter(item => item.headword.toLocaleLowerCase().includes(query) || item.senses.some(sense => [sense.vietnameseMeaning, sense.definition ?? ""].some(value => value.toLocaleLowerCase().includes(query))));
  }, [profiles, search]);

  async function selectProfile(id: string) {
    const requestId = ++selectionRequestRef.current;
    setSelectedId(id);
    setDetailLoading(true);
    setError("");
    try {
      const selected = await apiRequest<ProfileDetail>(`/word-profiles/${id}`);
      if (requestId !== selectionRequestRef.current) return;
      const summary = profiles.find(item => item.id === id);
      setDetail(summary?.inclusionMode === "CUSTOM"
        ? { ...selected, senses: selected.senses.filter(sense => summary.includedSenseIds?.includes(sense.id)) }
        : selected);
    } catch (e) {
      if (requestId === selectionRequestRef.current) setError(e instanceof Error ? e.message : "Unable to open this entry.");
    } finally {
      if (requestId === selectionRequestRef.current) setDetailLoading(false);
    }
  }

  function resetSenseForm() {
    setSenseForm(false); setEditingSenseId(""); setPos("NOUN"); setMeaning(""); setDefinition("");
    setContext(""); setRegisterValue(""); setConnotation(""); setIntensity("");
    setExampleSentence(""); setExampleTranslation("");
  }

  function beginEditSense(sense: SenseNode & { examples?: SenseExample[] }) {
    setEditingSenseId(sense.id); setPos(sense.partOfSpeech); setMeaning(sense.vietnameseMeaning);
    setDefinition(sense.definition ?? ""); setContext(sense.context ?? ""); setRegisterValue(sense.register ?? "");
    setConnotation(sense.connotation ?? ""); setIntensity(sense.intensity ?? "");
    setExampleSentence(""); setExampleTranslation(""); setSenseForm(true);
  }

  async function submitProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    try {
      if (editingProfile && detail) {
        await apiRequest(`/word-profiles/${detail.id}`, { method: "PATCH", body: JSON.stringify({
          headword: headword.trim(), lexicalType, pronunciation: pronunciation.trim() || null, cefrBand: cefrBand || null,
        }) });
        setNotice("Vocabulary entry updated.");
        setEditingProfile(false);
        await refreshProfiles(detail.id);
      } else {
        if (lexicalType === "WORD" && /\\s/.test(headword.trim())) throw new Error("A WORD must be a single word. Choose PHRASE or IDIOM for multi-word items.");
        const created = await apiRequest<WordProfile>("/word-profiles", { method: "POST", body: JSON.stringify({
          headword: headword.trim(), lexicalType, pronunciation: pronunciation.trim() || null, cefrBand: cefrBand || null,
        }) });
        if (workspaceId) {
          const memberships = await apiRequest<Array<{ id: string }>>(`/workspaces/${workspaceId}/word-profiles`);
          if (!memberships.some(item => item.id === created.id)) {
            await apiRequest(`/workspaces/${workspaceId}/word-profiles`, { method: "POST", body: JSON.stringify({ wordProfileId: created.id }) });
          }
        }
        setHeadword(""); setPronunciation(""); setCefrBand(""); setLexicalType("WORD"); setShowCreate(false);
        setNotice("Entry created. Add one or more meanings to complete it.");
        await refreshProfiles(created.id);
      }
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to save this entry."); }
    finally { setSaving(false); }
  }

  function startCreate() {
    setEditingProfile(false); setHeadword(""); setPronunciation(""); setCefrBand(""); setLexicalType("WORD"); setShowCreate(true);
  }
  function startEditProfile() {
    if (!detail) return;
    setHeadword(detail.headword); setLexicalType(detail.lexicalType); setPronunciation(detail.pronunciation ?? ""); setCefrBand(detail.cefrBand ?? "");
    setEditingProfile(true); setShowCreate(true);
  }

  async function deleteProfile() {
    if (!detail || !window.confirm(`Delete “${detail.headword}” and all its meanings and relationships?`)) return;
    setSaving(true); setError("");
    try {
      await apiRequest(`/word-profiles/${detail.id}`, { method: "DELETE" });
      setNotice("Entry deleted."); setShowCreate(false); setEditingProfile(false);
      await refreshProfiles();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to delete this entry."); }
    finally { setSaving(false); }
  }

  async function submitSense(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!detail) return;
    setSaving(true); setError(""); setNotice("");
    try {
      const body = {
        partOfSpeech: pos, vietnameseMeaning: meaning.trim(), definition: definition.trim() || null,
        context: context.trim() || null, register: registerValue.trim() || null,
        connotation: connotation.trim() || null, intensity: intensity.trim() || null,
      };
      let senseId = editingSenseId;
      if (editingSenseId) {
        await apiRequest(`/sense-nodes/${editingSenseId}`, { method: "PATCH", body: JSON.stringify(body) });
      } else {
        const created = await apiRequest<SenseNode>("/sense-nodes", {
          method: "POST", body: JSON.stringify({ ...body, wordProfileId: detail.id }),
        });
        senseId = created.id;
      }
      if (!editingSenseId && exampleSentence.trim()) {
        await apiRequest(`/sense-nodes/${senseId}/examples`, {
          method: "POST", body: JSON.stringify({ sentence: exampleSentence.trim(), translation: exampleTranslation.trim() || null }),
        });
      }
      resetSenseForm();
      const customMembership = profiles.find(profile => profile.id === detail.id)?.inclusionMode === "CUSTOM";
      setNotice(editingSenseId
        ? "Meaning updated in the canonical Word Database."
        : customMembership
          ? "Meaning added to the canonical Word Database. This Workspace is CUSTOM, so the new meaning is not included automatically; add it from Workspace management."
          : "Meaning added.");
      await refreshProfiles(detail.id);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to save this meaning."); }
    finally { setSaving(false); }
  }

  async function deleteSense(sense: SenseNode) {
    if (!window.confirm("Delete this meaning and its examples and connected relationships?")) return;
    setSaving(true); setError("");
    try {
      await apiRequest(`/sense-nodes/${sense.id}`, { method: "DELETE" });
      setNotice("Meaning deleted."); await refreshProfiles(detail?.id);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to delete this meaning."); }
    finally { setSaving(false); }
  }

  return <div className="vocab-workspace">
    <div className="vocab-global-search">
      <label className="field">
        <span>Search vocabulary</span>
        <div className="vocab-global-search-control">
          <span aria-hidden="true">⌕</span>
          <input aria-label="Search headwords, Vietnamese meanings, and English definitions" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search words, meanings, and definitions..." />
        </div>
      </label>
    </div>
    <div className="vocab-layout">
      <aside className="content-card vocab-library">
        <div className="card-title-row"><div><p className="eyebrow">YOUR VOCABULARY</p><h2>Word List <span className="count-badge">{profiles.length}</span></h2></div><button className="quiet-button" onClick={() => void refreshProfiles()}>Refresh</button></div>
        {loading ? <p className="helper-text">Loading your library…</p> : filteredProfiles.length === 0 ? <div className="empty-state"><div className="empty-icon">＋</div><h3>{profiles.length ? "No matches" : "Your library is empty"}</h3><p>{profiles.length ? "Try another search term." : "Add your first word, phrase, or idiom to begin."}</p></div> :
          <div className="vocab-list">{filteredProfiles.map(profile => <button key={profile.id} className={selectedId === profile.id ? "vocab-list-item selected" : "vocab-list-item"} aria-current={selectedId === profile.id ? "true" : undefined} onClick={() => void selectProfile(profile.id)}>
            <span><strong>{profile.headword}</strong><small>{profile.senses?.length ?? 0} {(profile.senses?.length ?? 0) === 1 ? "meaning" : "meanings"}</small></span><span className="vocab-chevron">›</span>
          </button>)}</div>}
      </aside>

      <section className="vocab-detail">
    <div className="page-heading">
      <div><p className="eyebrow">PERSONAL KNOWLEDGE GRAPH</p><h1>Vocabulary workspace</h1><p>Your saved words, phrases, idioms, and their individual meanings. Changes apply to canonical records shared by every Workspace that includes them.</p></div>
      <button className="primary-button" onClick={startCreate}>＋ Add entry</button>
    </div>
    {notice && <p className="notice-banner" role="status">{notice}</p>}
    {error && <p className="form-error" role="alert">{error}</p>}
    {showCreate && <section className="content-card vocab-editor">
      <div className="card-title-row"><div><p className="eyebrow">{editingProfile ? "EDIT ENTRY" : "NEW ENTRY"}</p><h2>{editingProfile ? "Edit vocabulary" : "Add vocabulary"}</h2></div><button className="quiet-button" onClick={() => { setShowCreate(false); setEditingProfile(false); }}>Cancel</button></div>
      <form className="vocab-form-grid" onSubmit={submitProfile}>
        <label className="field"><span>Word / phrase / idiom</span><input value={headword} onChange={e => setHeadword(e.target.value)} required maxLength={256} placeholder="e.g. resilient" /></label>
        <label className="field"><span>Lexical type</span><select value={lexicalType} onChange={e => setLexicalType(e.target.value as LexicalType)}><option value="WORD">Word</option><option value="PHRASE">Phrase</option><option value="IDIOM">Idiom</option></select></label>
        <label className="field"><span>CEFR band <small>optional</small></span><select value={cefrBand} onChange={e => setCefrBand(e.target.value as CEFRBand | "")}><option value="">Not assigned</option>{CEFR_BANDS.map(band => <option key={band} value={band}>{band}</option>)}</select></label>
        <label className="field vocab-wide"><span>AmE pronunciation (IPA) <small>optional</small></span><input value={pronunciation} onChange={e => setPronunciation(e.target.value)} maxLength={256} placeholder="Optional" /></label>
        <div className="vocab-wide vocab-actions"><button className="primary-button" disabled={saving}>{saving ? "Saving…" : editingProfile ? "Save changes" : "Create entry"}</button></div>
      </form>
    </section>}

        {detailLoading && !detail ? <div className="content-card empty-state vocab-empty" role="status"><span className="loading-indicator" /><p>Loading selected entry…</p></div> : !detail ? <div className="content-card empty-state vocab-empty"><div className="empty-icon">⌘</div><h3>Select an entry</h3><p>Choose a saved item or create a new one.</p></div> : <>
          <section className="content-card vocab-profile-shell" aria-labelledby="vocab-profile-heading">
            <header className="vocab-profile-heading">
              <div className="vocab-profile-heading-main">
                <p className="eyebrow">WORD PROFILE</p>
                <h2 id="vocab-profile-heading">{detail.headword}</h2>
                {(detail.pronunciation || detail.cefrBand) && <div className="vocab-profile-header-meta" aria-label="Word profile details">
                  {detail.pronunciation && <span><small>PRONUNCIATION</small><strong>{detail.pronunciation}</strong></span>}
                  {detail.cefrBand && <span><small>CEFR BAND</small><strong>{detail.cefrBand}</strong></span>}
                </div>}
              </div>
              <div className="vocab-profile-header-actions">
                <button className="quiet-button" onClick={startEditProfile}>Edit WordProfile</button>
                <button className="quiet-button danger-text" onClick={() => void deleteProfile()} disabled={saving}>Delete WordProfile</button>
              </div>
            </header>
            <div className="vocab-section-heading">
              <div><p className="eyebrow">MEANING LAYER</p><h2>Senses <span className="count-badge">{detail.senses.length}</span></h2></div>
              <button className="primary-button" onClick={() => { resetSenseForm(); setSenseForm(true); }}>＋ Add sense</button>
            </div>
            {senseForm && <section className="content-card vocab-editor">
              <div className="card-title-row"><div><p className="eyebrow">{editingSenseId ? "EDIT SENSE" : "NEW SENSE"}</p><h2>{editingSenseId ? "Edit sense" : "Add a sense"}</h2></div><button className="quiet-button" onClick={resetSenseForm}>Cancel</button></div>
              <form className="vocab-form-grid" onSubmit={submitSense}>
                <label className="field"><span>Part of speech</span><select value={pos} onChange={e => setPos(e.target.value as PartOfSpeech)}>{POS_OPTIONS.map(value => <option key={value} value={value}>{POS_LABEL[value]}</option>)}</select></label>
                <label className="field"><span>Vietnamese meaning</span><input value={meaning} onChange={e => setMeaning(e.target.value)} required maxLength={10000} placeholder="nghĩa tiếng Việt" /></label>
                <label className="field vocab-wide"><span>English definition <small>optional</small></span><textarea rows={2} value={definition} onChange={e => setDefinition(e.target.value)} placeholder="A concise explanation in English" /></label>
                <label className="field"><span>Context <small>optional</small></span><input value={context} onChange={e => setContext(e.target.value)} /></label>
                <label className="field"><span>Register <small>optional</small></span><input value={registerValue} onChange={e => setRegisterValue(e.target.value)} /></label>
                <label className="field"><span>Connotation <small>optional</small></span><input value={connotation} onChange={e => setConnotation(e.target.value)} /></label>
                <label className="field"><span>Intensity <small>optional</small></span><input value={intensity} onChange={e => setIntensity(e.target.value)} /></label>
                {!editingSenseId && <><label className="field vocab-wide"><span>Example sentence <small>optional</small></span><textarea rows={2} value={exampleSentence} onChange={e => setExampleSentence(e.target.value)} /></label><label className="field vocab-wide"><span>Example translation <small>optional</small></span><input value={exampleTranslation} onChange={e => setExampleTranslation(e.target.value)} /></label></>}
                <div className="vocab-wide vocab-actions"><button className="primary-button" disabled={saving}>{saving ? "Saving…" : editingSenseId ? "Save sense" : "Add sense"}</button></div>
              </form>
            </section>}
            {detail.senses.length === 0 ? <div className="content-card empty-state"><div className="empty-icon">＋</div><h3>No senses yet</h3><p>Add a Sense Node to record one specific meaning of this item.</p></div> :
              <div className="sense-node-list">
                {detail.senses.map((sense, index) => {
                  const isExpanded = expandedSenseId === sense.id;
                  const panelId = `sense-panel-${sense.id}`;
                  return <article className={isExpanded ? "workspace-sense is-expanded" : "workspace-sense"} key={sense.id}>
                    <button type="button" className="sense-accordion-trigger" aria-expanded={isExpanded} aria-controls={panelId} onClick={() => setExpandedSenseId(current => current === sense.id ? "" : sense.id)}>
                      <span className="sense-accordion-index">{String(index + 1).padStart(2, "0")}</span>
                      <span className="sense-accordion-copy">
                        <span className="sense-accordion-meaning">{sense.vietnameseMeaning}</span>
                        {sense.definition && <span className="sense-accordion-definition">{sense.definition}</span>}
                      </span>
                      <span className="sense-accordion-meta" aria-label="Sense metadata">
                        <span className="pos-tag">{POS_LABEL[sense.partOfSpeech]}</span>
                        {detail.pronunciation && <span className="sense-meta-value"><small>PRONUNCIATION</small><strong>{detail.pronunciation}</strong></span>}
                        {detail.cefrBand && <span className="sense-meta-value"><small>CEFR</small><strong>{detail.cefrBand}</strong></span>}
                      </span>
                      <span className="sense-accordion-indicator" aria-hidden="true">{isExpanded ? "−" : "+"}</span>
                    </button>
                    <div className="sense-accordion-panel" id={panelId} hidden={!isExpanded}>
                      {(sense.context || sense.register || sense.connotation || sense.intensity) && <div className="sense-attributes">{sense.context && <span>Context: {sense.context}</span>}{sense.register && <span>Register: {sense.register}</span>}{sense.connotation && <span>Connotation: {sense.connotation}</span>}{sense.intensity && <span>Intensity: {sense.intensity}</span>}</div>}
                      {sense.examples?.length ? <ul className="workspace-examples">{sense.examples.map(example => <li key={example.id}><span>{example.sentence}</span>{example.translation && <small>{example.translation}</small>}</li>)}</ul> : <p className="sense-no-examples">No examples added yet</p>}
                      <div className="vocab-profile-actions"><button className="quiet-button" onClick={() => beginEditSense(sense)}>Edit sense</button><button className="quiet-button danger-text" onClick={() => void deleteSense(sense)} disabled={saving}>Delete sense</button></div>
                    </div>
                  </article>;
                })}
              </div>}
          </section>
        </>}
      </section>
    </div>
  </div>;
}
