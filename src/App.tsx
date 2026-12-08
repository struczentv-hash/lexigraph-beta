const systemAreas = [
  {
    title: "Lexical data",
    description: "Word Profiles and individual Sense Nodes",
    status: "Foundation",
  },
  {
    title: "Relationships",
    description: "Wordform, Similarity, and Antonym Bonds",
    status: "Foundation",
  },
  {
    title: "Semantic organization",
    description: "Hierarchical Clusters and membership",
    status: "Foundation",
  },
  {
    title: "AI workflow",
    description: "Analysis, proposals, validation, and history",
    status: "Planned",
  },
];

export default function App() {
  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Lexigraph home">
          <span className="brand-mark">L</span>
          <span>Lexigraph</span>
        </a>
        <span className="environment-label">Development preview</span>
      </header>

      <section className="welcome">
        <p className="eyebrow">ENGLISH VOCABULARY KNOWLEDGE GRAPH</p>
        <h1>Understand words through their meanings.</h1>
        <p className="intro">
          Lexigraph connects lexical items, individual senses, and meaningful
          semantic relationships in one structured knowledge graph.
        </p>
      </section>

      <section className="workspace" aria-labelledby="workspace-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">PROJECT FOUNDATION</p>
            <h2 id="workspace-title">System overview</h2>
          </div>
          <span className="version">v0.1.0</span>
        </div>

        <div className="system-grid">
          {systemAreas.map((area) => (
            <article className="system-card" key={area.title}>
              <div className="card-topline">
                <span className="status-dot" />
                <span className="card-status">{area.status}</span>
              </div>
              <h3>{area.title}</h3>
              <p>{area.description}</p>
            </article>
          ))}
        </div>

        <div className="graph-preview">
          <div className="graph-preview-copy">
            <span className="eyebrow">KNOWLEDGE GRAPH</span>
            <h2>Your vocabulary graph starts here.</h2>
            <p>
              The graph workspace will appear here after the core data model
              and graph interactions are implemented.
            </p>
          </div>
          <div className="graph-placeholder" aria-hidden="true">
            <span className="graph-node node-a">Word</span>
            <span className="graph-node node-b">Sense</span>
            <span className="graph-node node-c">Cluster</span>
            <span className="graph-line line-a" />
            <span className="graph-line line-b" />
          </div>
        </div>
      </section>

      <footer className="footer">
        <span>Lexigraph</span>
        <span>Built from the approved Project Guide</span>
      </footer>
    </main>
  );
}
