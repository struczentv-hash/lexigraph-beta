import { useEffect, useState } from "react";
import VocabularyWorkspace from "./VocabularyWorkspace";
import ImportWorkspace from "./ImportWorkspace";

type ApiRequest = <T,>(path: string, init?: RequestInit) => Promise<T>;
type Mode = "manual" | "ai";

export default function AddVocabularyWorkspace({
  apiRequest,
  isAdmin = false,
  workspaceId,
  onModeChange,
}: {
  apiRequest: ApiRequest;
  isAdmin?: boolean;
  workspaceId?: string;
  onModeChange?: (mode: Mode) => void;
}) {
  const [mode, setMode] = useState<Mode>("manual");

  useEffect(() => { onModeChange?.(mode); }, [mode, onModeChange]);

  return <div className="add-vocabulary-workspace">
    <div className="page-heading">
      <div>
        <p className="eyebrow">GROW YOUR PERSONAL KNOWLEDGE GRAPH</p>
        <h1>Add vocabulary</h1>
        <p>Create entries yourself or submit a batch for AI-assisted analysis. Both workflows save to your personal vocabulary.</p>
      </div>
    </div>
    <div className="add-vocabulary-tabs" role="tablist" aria-label="Vocabulary creation method">
      <button type="button" role="tab" id="manual-entry-tab" aria-selected={mode === "manual"} aria-controls="manual-entry-panel"
        className={mode === "manual" ? "add-vocabulary-tab active" : "add-vocabulary-tab"} onClick={() => setMode("manual")}>
        <span className="add-vocabulary-tab-title">Manual entry</span>
        <span className="add-vocabulary-tab-description">Create a word, phrase, or idiom and add its meanings yourself.</span>
      </button>
      <button type="button" role="tab" id="ai-batch-tab" aria-selected={mode === "ai"} aria-controls="ai-batch-panel"
        className={mode === "ai" ? "add-vocabulary-tab active" : "add-vocabulary-tab"} onClick={() => setMode("ai")}>
        <span className="add-vocabulary-tab-title">AI batch import</span>
        <span className="add-vocabulary-tab-description">Prepare multiple entries and review their analysis jobs and proposals.</span>
      </button>
    </div>
    {mode === "manual"
      ? <section id="manual-entry-panel" role="tabpanel" aria-labelledby="manual-entry-tab"><VocabularyWorkspace apiRequest={apiRequest} workspaceId={workspaceId} /></section>
      : <section id="ai-batch-panel" role="tabpanel" aria-labelledby="ai-batch-tab"><ImportWorkspace apiRequest={apiRequest} isAdmin={isAdmin} /></section>}
  </div>;
}
