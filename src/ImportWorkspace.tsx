import { useCallback, useEffect, useState, type FormEvent } from "react";
import { extractMeaningRelationshipReviews } from "./domain/antonym-review";

type LexicalType = "WORD" | "PHRASE" | "IDIOM";
type PartOfSpeech = "NOUN" | "VERB" | "ADJECTIVE" | "ADVERB" | "PRONOUN" | "DETERMINER" | "PREPOSITION" | "CONJUNCTION" | "INTERJECTION";
type AIJob = { id: string; jobType: string; status: string; attemptCount: number; lastError: string | null; createdAt: string; completedAt: string | null };
type AIProposal = { id: string; sourceJobId: string | null; type: string; status: string; payload: unknown; validationErrors: unknown; createdAt: string };
type ApiRequest = <T,>(path: string, init?: RequestInit) => Promise<T>;
const POS: PartOfSpeech[] = ["NOUN","VERB","ADJECTIVE","ADVERB","PRONOUN","DETERMINER","PREPOSITION","CONJUNCTION","INTERJECTION"];

export default function ImportWorkspace({ apiRequest }: { apiRequest: ApiRequest }) {
  const [headword,setHeadword]=useState("");
  const [lexicalType,setLexicalType]=useState<LexicalType>("WORD");
  const [pronunciation,setPronunciation]=useState("");
  const [partOfSpeech,setPartOfSpeech]=useState<PartOfSpeech>("NOUN");
  const [definition,setDefinition]=useState("");
  const [vietnameseMeaning,setVietnameseMeaning]=useState("");
  const [context,setContext]=useState("");
  const [register,setRegister]=useState("");
  const [examples,setExamples]=useState("");
  const [jobs,setJobs]=useState<AIJob[]>([]);
  const [proposals,setProposals]=useState<AIProposal[]>([]);
  const [loading,setLoading]=useState(false);
  const [submitting,setSubmitting]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");

  const refresh=useCallback(async()=>{
    setLoading(true);setError("");
    try{
      const [jobRows,proposalRows]=await Promise.all([
        apiRequest<AIJob[]>("/ai-jobs"),
        apiRequest<AIProposal[]>("/ai-proposals"),
      ]);
      setJobs(jobRows);setProposals(proposalRows);
    }catch(e){setError(e instanceof Error?e.message:"Unable to load import history.");}
    finally{setLoading(false);}
  },[apiRequest]);
  useEffect(()=>{void refresh();},[refresh]);

  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setSubmitting(true);setError("");setNotice("");
    const clean=headword.trim();
    if(lexicalType==="WORD" && /\\s/.test(clean)){setError("WORD must be a single word. Choose PHRASE or IDIOM for multi-word items.");setSubmitting(false);return;}
    try{
      const incomingItems=[{
        itemKey:"item-1",headword:clean,lexicalType,
        ...(pronunciation.trim()?{pronunciation:pronunciation.trim()}:{}),
        senses:[{
          partOfSpeech,vietnameseMeaning:vietnameseMeaning.trim(),
          ...(definition.trim()?{definition:definition.trim()}:{}),
          ...(context.trim()?{context:context.trim()}:{}),
          ...(register.trim()?{register:register.trim()}:{}),
          examples:examples.split("\\n").map(x=>x.trim()).filter(Boolean).map(sentence=>({sentence})),
        }],
      }];
      const job=await apiRequest<AIJob>("/ai-jobs",{method:"POST",body:JSON.stringify({
        jobType:"ANALYZE_IMPORT",idempotencyKey:crypto.randomUUID(),payload:{incomingItems},
      })});
      setNotice(`Import job created: ${job.id}. It will remain queued until an eligible AI worker is enabled.`);
      setHeadword("");setPronunciation("");setDefinition("");setVietnameseMeaning("");setContext("");setRegister("");setExamples("");
      await refresh();
    }catch(e){setError(e instanceof Error?e.message:"Unable to enqueue import.");}
    finally{setSubmitting(false);}
  }

  return <div className="import-workspace">
    <div className="page-heading"><div><p className="eyebrow">VOCABULARY PIPELINE</p><h1>Import & AI review</h1><p>Submit vocabulary for analysis, then inspect job and proposal outcomes.</p></div><button className="secondary-button" type="button" onClick={()=>void refresh()} disabled={loading}>{loading?"Refreshing…":"Refresh status"}</button></div>
    <div className="workspace-grid">
      <section className="content-card">
        <p className="eyebrow">NEW IMPORT</p><h2>Add a lexical item</h2>
        <p className="muted-copy">This creates an authenticated ANALYZE_IMPORT job. No AI provider is called by the browser.</p>
        <form onSubmit={submit} className="login-form">
          <label className="field"><span>Word / phrase / idiom *</span><input value={headword} onChange={e=>setHeadword(e.target.value)} required maxLength={200}/></label>
          <label className="field"><span>Lexical type</span><select value={lexicalType} onChange={e=>setLexicalType(e.target.value as LexicalType)}><option value="WORD">WORD</option><option value="PHRASE">PHRASE</option><option value="IDIOM">IDIOM</option></select></label>
          <label className="field"><span>AmE IPA <small>optional</small></span><input value={pronunciation} onChange={e=>setPronunciation(e.target.value)} maxLength={500}/></label>
          <label className="field"><span>Part of speech *</span><select value={partOfSpeech} onChange={e=>setPartOfSpeech(e.target.value as PartOfSpeech)}>{POS.map(p=><option key={p}>{p}</option>)}</select></label>
          <label className="field"><span>English definition <small>optional</small></span><textarea rows={2} value={definition} onChange={e=>setDefinition(e.target.value)} maxLength={5000}/></label>
          <label className="field"><span>Vietnamese meaning *</span><input value={vietnameseMeaning} onChange={e=>setVietnameseMeaning(e.target.value)} required maxLength={2000}/></label>
          <label className="field"><span>Context <small>optional</small></span><input value={context} onChange={e=>setContext(e.target.value)} maxLength={2000}/></label>
          <label className="field"><span>Register <small>optional</small></span><input value={register} onChange={e=>setRegister(e.target.value)} maxLength={200}/></label>
          <label className="field"><span>Example sentences <small>one per line</small></span><textarea rows={3} value={examples} onChange={e=>setExamples(e.target.value)}/></label>
          {error&&<p className="form-error" role="alert">{error}</p>}
          {notice&&<p className="notice-banner" role="status">{notice}</p>}
          <button className="primary-button" type="submit" disabled={submitting}>{submitting?"Enqueuing…":"Create analysis job"} <span>→</span></button>
        </form>
      </section>
      <section className="content-card">
        <p className="eyebrow">PROCESSING QUEUE</p><h2>My AIJobs</h2>
        {jobs.length===0?<p className="muted-copy">No import jobs yet.</p>:<div className="entry-list">{jobs.map(job=><article className="entry-card" key={job.id}>
          <div className="entry-heading"><strong>{job.jobType}</strong><span className="type-pill">{job.status}</span></div>
          <small>{new Date(job.createdAt).toLocaleString()} · attempts {job.attemptCount}</small>
          <small>Job {job.id}</small>
          {job.lastError&&<p className="form-error">{job.lastError}</p>}
        </article>)}</div>}
        <p className="eyebrow section-spacer">PROPOSAL RESULTS</p><h2>AIProposals</h2>
        {proposals.length===0?<p className="muted-copy">No proposals available. A proposal appears after the worker processes a job.</p>:<div className="entry-list">{proposals.map(proposal=><article className="entry-card" key={proposal.id}>
          <div className="entry-heading"><strong>{proposal.type}</strong><span className="type-pill">{proposal.status}</span></div>
          <small>{new Date(proposal.createdAt).toLocaleString()} · {proposal.id}</small>
          {Array.isArray(proposal.validationErrors)&&proposal.validationErrors.length>0&&<p className="form-error">{proposal.validationErrors.map(String).join("; ")}</p>}
          <MeaningRelationshipReview payload={proposal.payload}/>
          <details><summary>View proposal payload</summary><pre className="proposal-json">{JSON.stringify(proposal.payload,null,2)}</pre></details>
        </article>)}</div>}
      </section>
    </div>
    <p className="muted-copy">AI processing remains gated by backend Gemini/free-tier configuration. Jobs may stay PENDING while the worker is disabled; no paid provider fallback is used.</p>
  </div>;
}

function MeaningRelationshipReview({ payload }: { payload: unknown }) {
  const relationships = extractMeaningRelationshipReviews(payload);
  if (relationships.length === 0) return null;

  return <section className="proposal-relationship-review" aria-label="Meaning relationship review">
    <h3>Meaning relationships</h3>
    <div className="entry-list">
      {relationships.map(item => <article className="entry-card" key={item.index}>
        <div className="entry-heading">
          <strong>{item.relationship === "ANTONYM" ? "Antonym" : "Similarity"}</strong>
          {item.relationship === "ANTONYM" && item.antonymMode && <span className="type-pill">AI classification: {item.antonymMode.toLowerCase()}</span>}
        </div>
        <p>{item.left} ↔ {item.right}</p>
        {item.relationship === "SIMILARITY" && item.strength !== null && <small>Similarity Strength: {item.strength}/100</small>}
        {item.relationship === "ANTONYM" && !item.antonymMode && <p className="form-error">Internal classification unavailable. This relationship should fail validation.</p>}
        {item.confidence !== null && <small>AI confidence: {Math.round(item.confidence * 100)}%</small>}
        {item.validationIssue && item.relationship !== "ANTONYM" && <p className="form-error">{item.validationIssue}</p>}
        {item.rationale && <p className="muted-copy">{item.rationale}</p>}
      </article>)}
    </div>
  </section>;
}
