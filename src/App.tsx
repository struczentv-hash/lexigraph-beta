import { useState, type FormEvent } from "react";
import type {
  LexicalType,
  PartOfSpeech,
  SenseExample,
  SenseNode,
  WordProfile,
} from "./domain/types";

type ImportedEntry = {
  profile: WordProfile;
  senses: Array<{ sense: SenseNode; examples: SenseExample[] }>;
};

const DEMO_USER_ID = "local-demo-user";
const POS_OPTIONS: PartOfSpeech[] = [
  "NOUN", "VERB", "ADJECTIVE", "ADVERB", "PRONOUN",
  "DETERMINER", "PREPOSITION", "CONJUNCTION", "INTERJECTION",
];

const now = () => new Date().toISOString();
const newId = () => crypto.randomUUID();

export default function App() {
  const [entries, setEntries] = useState<ImportedEntry[]>([]);
  const [headword, setHeadword] = useState("");
  const [lexicalType, setLexicalType] = useState<LexicalType>("WORD");
  const [pronunciation, setPronunciation] = useState("");
  const [partOfSpeech, setPartOfSpeech] = useState<PartOfSpeech>("VERB");
  const [definition, setDefinition] = useState("");
  const [vietnameseMeaning, setVietnameseMeaning] = useState("");
  const [context, setContext] = useState("");
  const [register, setRegister] = useState("");
  const [connotation, setConnotation] = useState("");
  const [intensity, setIntensity] = useState("");
  const [exampleLines, setExampleLines] = useState("");
  const [error, setError] = useState("");

  function handleImport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanHeadword = headword.trim();
    if (!cleanHeadword || !vietnameseMeaning.trim()) {
      setError("Please enter the lexical item and Vietnamese meaning.");
      return;
    }
    if (lexicalType === "WORD" && /\s/.test(cleanHeadword)) {
      setError("A WORD must be a single word. Choose PHRASE or IDIOM for a multi-word item.");
      return;
    }

    const timestamp = now();
    const existingIndex = entries.findIndex(
      (entry) =>
        entry.profile.headword.toLocaleLowerCase() === cleanHeadword.toLocaleLowerCase() &&
        entry.profile.lexicalType === lexicalType,
    );
    const profile: WordProfile =
      existingIndex >= 0
        ? entries[existingIndex].profile
        : {
            id: newId(),
            userId: DEMO_USER_ID,
            headword: cleanHeadword,
            lexicalType,
            ...(pronunciation.trim() ? { pronunciation: pronunciation.trim() } : {}),
            createdAt: timestamp,
            updatedAt: timestamp,
          };

    const sense: SenseNode = {
      id: newId(),
      wordProfileId: profile.id,
      userId: DEMO_USER_ID,
      partOfSpeech,
      ...(definition.trim() ? { definition: definition.trim() } : {}),
      vietnameseMeaning: vietnameseMeaning.trim(),
      ...(context.trim() ? { context: context.trim() } : {}),
      ...(register.trim() ? { register: register.trim() } : {}),
      ...(connotation.trim() ? { connotation: connotation.trim() } : {}),
      ...(intensity.trim() ? { intensity: intensity.trim() } : {}),
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    const examples = exampleLines
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((sentence): SenseExample => ({
        id: newId(),
        senseNodeId: sense.id,
        sentence,
        createdAt: timestamp,
      }));

    setEntries((current) => {
      if (existingIndex >= 0) {
        return current.map((entry, index) =>
          index === existingIndex
            ? {
                ...entry,
                profile: { ...entry.profile, updatedAt: timestamp },
                senses: [...entry.senses, { sense, examples }],
              }
            : entry,
        );
      }
      return [...current, { profile, senses: [{ sense, examples }] }];
    });

    setHeadword("");
    setPronunciation("");
    setDefinition("");
    setVietnameseMeaning("");
    setContext("");
    setRegister("");
    setConnotation("");
    setIntensity("");
    setExampleLines("");
    setError("");
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Lexigraph home">
          <span className="brand-mark">L</span>
          <span>Lexigraph</span>
        </a>
        <span className="environment-label">Prototype · local session only</span>
      </header>

      <section className="welcome">
        <p className="eyebrow">BASIC VOCABULARY IMPORT</p>
        <h1>Build your vocabulary graph, one meaning at a time.</h1>
        <p className="intro">
          Add a word, phrase, or idiom and describe one of its meanings.
          Re-importing the same item adds another Sense Node to its existing Word Profile.
        </p>
      </section>

      <section className="prototype-layout">
        <section className="panel import-panel" aria-labelledby="import-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">NEW ENTRY</p>
              <h2 id="import-title">Import vocabulary</h2>
            </div>
            <span className="version">MVP prototype</span>
          </div>

          <form onSubmit={handleImport}>
            <div className="form-grid">
              <label className="field field-wide">
                <span>Word / phrase / idiom <b>*</b></span>
                <input value={headword} onChange={(e) => setHeadword(e.target.value)} placeholder="e.g. abandon" />
              </label>
              <label className="field">
                <span>Lexical type</span>
                <select value={lexicalType} onChange={(e) => setLexicalType(e.target.value as LexicalType)}>
                  <option value="WORD">Word</option>
                  <option value="PHRASE">Phrase</option>
                  <option value="IDIOM">Idiom</option>
                </select>
              </label>
              <label className="field">
                <span>AmE pronunciation (IPA)</span>
                <input value={pronunciation} onChange={(e) => setPronunciation(e.target.value)} placeholder="/əˈbæn.dən/" />
              </label>
              <div className="field-divider" />
              <p className="subsection-label field-wide">MEANING · SENSE NODE</p>
              <label className="field">
                <span>Part of speech <b>*</b></span>
                <select value={partOfSpeech} onChange={(e) => setPartOfSpeech(e.target.value as PartOfSpeech)}>
                  {POS_OPTIONS.map((pos) => <option key={pos} value={pos}>{pos.replaceAll("_", " ")}</option>)}
                </select>
              </label>
              <label className="field field-wide">
                <span>English definition <small>optional</small></span>
                <textarea value={definition} onChange={(e) => setDefinition(e.target.value)} rows={2} placeholder="To leave someone or something behind..." />
              </label>
              <label className="field field-wide">
                <span>Vietnamese meaning <b>*</b></span>
                <input value={vietnameseMeaning} onChange={(e) => setVietnameseMeaning(e.target.value)} placeholder="từ bỏ; bỏ rơi..." />
              </label>
              <label className="field">
                <span>Context <small>optional</small></span>
                <input value={context} onChange={(e) => setContext(e.target.value)} placeholder="e.g. relationships" />
              </label>
              <label className="field">
                <span>Register <small>optional</small></span>
                <input value={register} onChange={(e) => setRegister(e.target.value)} placeholder="e.g. formal, informal" />
              </label>
              <label className="field">
                <span>Connotation <small>optional</small></span>
                <input value={connotation} onChange={(e) => setConnotation(e.target.value)} placeholder="e.g. negative" />
              </label>
              <label className="field">
                <span>Intensity <small>optional</small></span>
                <input value={intensity} onChange={(e) => setIntensity(e.target.value)} placeholder="Free-form description" />
              </label>
              <label className="field field-wide">
                <span>Example sentences <small>optional · one per line</small></span>
                <textarea value={exampleLines} onChange={(e) => setExampleLines(e.target.value)} rows={3} placeholder={"He abandoned the old house.\nShe refused to abandon her principles."} />
              </label>
            </div>

            {error && <p className="form-error" role="alert">{error}</p>}
            <div className="form-actions">
              <p className="required-note"><b>*</b> Required fields</p>
              <button className="primary-button" type="submit">Add to prototype <span>→</span></button>
            </div>
          </form>
        </section>

        <aside className="panel data-panel" aria-labelledby="data-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">CURRENT SESSION</p>
              <h2 id="data-title">Imported entries</h2>
            </div>
            <span className="count-badge">{entries.length}</span>
          </div>
          {entries.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">＋</div>
              <h3>No entries yet</h3>
              <p>Your imported Word Profiles and Sense Nodes will appear here.</p>
            </div>
          ) : (
            <>
              <div className="entry-list">
                {entries.map(({ profile, senses }) => (
                  <article className="entry-card" key={profile.id}>
                    <div className="entry-heading">
                      <div>
                        <h3>{profile.headword}</h3>
                        <p>{profile.pronunciation || "Pronunciation not provided"}</p>
                      </div>
                      <span className="type-pill">{profile.lexicalType}</span>
                    </div>
                    {senses.map(({ sense, examples }, index) => (
                      <div className="sense-card" key={sense.id}>
                        <div className="sense-meta">
                          <span>Sense {index + 1}</span>
                          <span>{sense.partOfSpeech}</span>
                        </div>
                        {sense.definition && <p className="sense-definition">{sense.definition}</p>}
                        <p className="sense-translation">{sense.vietnameseMeaning}</p>
                        {examples.length > 0 && (
                          <ul className="example-list">
                            {examples.map((example) => <li key={example.id}>{example.sentence}</li>)}
                          </ul>
                        )}
                      </div>
                    ))}
                  </article>
                ))}
              </div>
              <button className="clear-button" type="button" onClick={() => setEntries([])}>Clear session data</button>
            </>
          )}
          <p className="storage-note">
            <span className="note-dot" /> Data is held in React memory only. Refreshing this page clears the session.
          </p>
        </aside>
      </section>

      <footer className="footer">
        <span>Lexigraph · Basic Import Prototype</span>
        <span>No backend or database connected</span>
      </footer>
    </main>
  );
}
