import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";

type ApiRequest = <T,>(path: string, init?: RequestInit) => Promise<T>;
type Workspace = { id: string; name: string; isDefault: boolean; _count?: { wordProfiles: number } };
type Sense = { id: string; partOfSpeech: string; vietnameseMeaning: string };
type Profile = { id: string; headword: string; lexicalType: string; senses: Sense[] };
type Membership = Profile & { allSenses: Sense[]; inclusionMode: "ALL" | "CUSTOM"; includedSenseIds: string[] };

export default function WorkspaceManager({ apiRequest, ownerUserId, workspaceId, onWorkspaceChange, onWorkspacesChanged }: {
  apiRequest: ApiRequest; ownerUserId: string; workspaceId: string;
  onWorkspaceChange: (id: string) => void; onWorkspacesChanged: (preferredId?: string) => Promise<void>;
}) {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [newName, setNewName] = useState("");
  const [renameValue, setRenameValue] = useState("");
  const [addProfileId, setAddProfileId] = useState("");
  const [selectionDraft, setSelectionDraft] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const requestSequence = useRef(0);
  const currentWorkspaceRef = useRef(workspaceId);
  if (currentWorkspaceRef.current !== workspaceId) {
    currentWorkspaceRef.current = workspaceId;
    requestSequence.current += 1;
  }

  const refresh = useCallback(async () => {
    if (!workspaceId) return;
    const requestId = ++requestSequence.current;
    setLoading(true); setError("");
    try {
      const [workspaceRows, profileRows, memberRows] = await Promise.all([
        apiRequest<Workspace[]>("/workspaces"),
        apiRequest<Profile[]>(`/word-profiles?userId=${encodeURIComponent(ownerUserId)}`),
        apiRequest<Membership[]>(`/workspaces/${workspaceId}/word-profiles`),
      ]);
      if (requestId !== requestSequence.current) return;
      setWorkspaces(workspaceRows); setProfiles(profileRows); setMemberships(memberRows);
      setRenameValue(workspaceRows.find(item => item.id === workspaceId)?.name ?? "");
      setSelectionDraft({});
    } catch (e) {
      if (requestId === requestSequence.current) setError(e instanceof Error ? e.message : "Unable to load Workspace settings.");
    }
    finally { if (requestId === requestSequence.current) setLoading(false); }
  }, [apiRequest, ownerUserId, workspaceId]);

  useEffect(() => { void refresh(); }, [refresh]);

  const availableProfiles = useMemo(
    () => profiles.filter(profile => !memberships.some(member => member.id === profile.id)),
    [profiles, memberships],
  );
  const currentWorkspace = workspaces.find(item => item.id === workspaceId);

  async function createWorkspace(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    try {
      const created = await apiRequest<Workspace>("/workspaces", { method: "POST", body: JSON.stringify({ name: newName.trim() }) });
      setNewName(""); await onWorkspacesChanged(created.id); onWorkspaceChange(created.id);
      setNotice("Workspace created. Canonical vocabulary remains in your personal Word Database.");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to create Workspace."); }
    finally { setSaving(false); }
  }

  async function renameWorkspace(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!currentWorkspace) return;
    setSaving(true); setError(""); setNotice("");
    try {
      await apiRequest(`/workspaces/${workspaceId}`, { method: "PATCH", body: JSON.stringify({ name: renameValue.trim() }) });
      await onWorkspacesChanged(workspaceId); await refresh(); setNotice("Workspace renamed.");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to rename Workspace."); }
    finally { setSaving(false); }
  }

  async function deleteWorkspace() {
    if (!currentWorkspace || currentWorkspace.isDefault) return;
    if (!window.confirm(`Delete Workspace “${currentWorkspace.name}”? Its memberships will be removed, but canonical vocabulary will remain.`)) return;
    setSaving(true); setError(""); setNotice("");
    try {
      await apiRequest(`/workspaces/${workspaceId}`, { method: "DELETE" });
      await onWorkspacesChanged(); setNotice("Workspace deleted. Canonical vocabulary was preserved.");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to delete Workspace."); }
    finally { setSaving(false); }
  }

  async function addProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!addProfileId) return;
    setSaving(true); setError(""); setNotice("");
    try {
      await apiRequest(`/workspaces/${workspaceId}/word-profiles`, { method: "POST", body: JSON.stringify({ wordProfileId: addProfileId }) });
      setAddProfileId(""); await refresh(); await onWorkspacesChanged(); setNotice("WordProfile added in ALL mode.");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to add WordProfile."); }
    finally { setSaving(false); }
  }

  async function removeProfile(profile: Membership) {
    if (!window.confirm(`Remove “${profile.headword}” from this Workspace? The canonical WordProfile and all senses will remain in your Word Database.`)) return;
    setSaving(true); setError(""); setNotice("");
    try {
      await apiRequest(`/workspaces/${workspaceId}/word-profiles/${profile.id}`, { method: "DELETE" });
      await refresh(); await onWorkspacesChanged(); setNotice("Workspace membership removed; canonical vocabulary was preserved.");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to remove membership."); }
    finally { setSaving(false); }
  }

  async function saveCustom(profile: Membership) {
    const senseNodeIds = selectionDraft[profile.id] ?? (profile.inclusionMode === "ALL" ? profile.allSenses.map(sense => sense.id) : profile.includedSenseIds);
    setSaving(true); setError(""); setNotice("");
    try {
      await apiRequest(`/workspaces/${workspaceId}/word-profiles/${profile.id}/senses`, {
        method: "PUT", body: JSON.stringify({ senseNodeIds }),
      });
      await refresh(); setNotice(`Saved ${senseNodeIds.length} selected sense(s) for “${profile.headword}”.`);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to save SenseNode selection."); }
    finally { setSaving(false); }
  }

  async function restoreAll(profile: Membership) {
    setSaving(true); setError(""); setNotice("");
    try {
      await apiRequest(`/workspaces/${workspaceId}/word-profiles/${profile.id}/all`, { method: "POST" });
      await refresh(); setNotice(`All current and future senses of “${profile.headword}” are included again.`);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to restore ALL mode."); }
    finally { setSaving(false); }
  }

  return <div className="workspace-manager">
    <div className="page-heading"><div><p className="eyebrow">PERSONAL WORD DATABASE</p><h1>Workspace management</h1><p>Organize canonical vocabulary into separate views. Workspaces never duplicate or delete your underlying records.</p></div>
      <button className="quiet-button" type="button" onClick={() => void refresh()} disabled={loading || saving}>↻ Refresh</button>
    </div>
    {error && <p className="form-error" role="alert">{error}</p>}
    {notice && <p className="notice-banner" role="status">{notice}</p>}
    <div className="workspace-grid">
      <section className="content-card">
        <p className="eyebrow">YOUR WORKSPACES</p><h2>Switch Workspace</h2>
        {loading ? <p className="muted-copy">Loading Workspaces…</p> : <div className="entry-list">
          {workspaces.map(item => <button type="button" key={item.id} className={item.id === workspaceId ? "cluster-list-item active" : "cluster-list-item"} onClick={() => onWorkspaceChange(item.id)}>
            <strong>{item.name}{item.isDefault ? " · Default" : ""}</strong><small>{item._count?.wordProfiles ?? 0} WordProfiles</small>
          </button>)}
        </div>}
        <form className="login-form section-spacer" onSubmit={createWorkspace}>
          <label className="field"><span>Create another Workspace</span><input value={newName} onChange={event => setNewName(event.target.value)} required maxLength={80} placeholder="e.g. Academic Vocabulary" /></label>
          <button className="primary-button" type="submit" disabled={saving || !newName.trim()}>Create Workspace</button>
        </form>
      </section>
      <section className="content-card">
        <p className="eyebrow">WORKSPACE SETTINGS</p><h2>{currentWorkspace?.name ?? "Selected Workspace"}</h2>
        <form className="login-form" onSubmit={renameWorkspace}>
          <label className="field"><span>Rename Workspace</span><input value={renameValue} onChange={event => setRenameValue(event.target.value)} required maxLength={80} /></label>
          <button className="secondary-button" type="submit" disabled={saving || !renameValue.trim() || renameValue.trim() === currentWorkspace?.name}>Save name</button>
        </form>
        {currentWorkspace?.isDefault
          ? <p className="helper-text">This is your Default Workspace. It can be renamed, but it cannot be deleted.</p>
          : <button className="quiet-button danger-text section-spacer" type="button" onClick={() => void deleteWorkspace()} disabled={saving}>Delete this Workspace</button>}
      </section>
    </div>
    <section className="content-card section-spacer">
      <div className="card-title-row"><div><p className="eyebrow">WORKSPACE MEMBERSHIP</p><h2>Included vocabulary</h2></div><span className="type-pill">{memberships.length} entries</span></div>
      <p className="muted-copy">ALL includes every current and future sense. CUSTOM includes only the senses you explicitly select. Removing an entry here never deletes it from your canonical Word Database.</p>
      <form className="field-row" onSubmit={addProfile}>
        <label className="field"><span>Add a canonical WordProfile</span><select value={addProfileId} onChange={event => setAddProfileId(event.target.value)}><option value="">Choose a WordProfile</option>{availableProfiles.map(profile => <option key={profile.id} value={profile.id}>{profile.headword} · {profile.lexicalType}</option>)}</select></label>
        <button className="secondary-button" type="submit" disabled={saving || !addProfileId}>Add to Workspace</button>
      </form>
      {memberships.length === 0 ? <p className="helper-text">This Workspace has no vocabulary yet.</p> : <div className="entry-list">
        {memberships.map(profile => {
          const selected = selectionDraft[profile.id] ?? (profile.inclusionMode === "ALL" ? profile.senses.map(sense => sense.id) : profile.includedSenseIds);
          return <article className="entry-card" key={profile.id}>
            <div className="entry-heading"><strong>{profile.headword}</strong><span className="type-pill">{profile.inclusionMode}</span></div>
            <small>{profile.lexicalType} · {profile.allSenses.length} canonical sense(s) · {profile.includedSenseIds.length} included</small>
            <details className="section-spacer"><summary>Customize included senses</summary>
              {profile.allSenses.length === 0 ? <p className="helper-text">No senses exist for this WordProfile yet.</p> : <div className="entry-list">{profile.allSenses.map(sense => <label className="field-row" key={sense.id}>
                <input type="checkbox" checked={selected.includes(sense.id)} onChange={event => setSelectionDraft(current => ({ ...current, [profile.id]: event.target.checked ? [...selected, sense.id] : selected.filter(id => id !== sense.id) }))} />
                <span>{sense.partOfSpeech} · {sense.vietnameseMeaning}</span>
              </label>)}</div>}
              <div className="entry-actions"><button className="primary-button" type="button" onClick={() => void saveCustom(profile)} disabled={saving}>Save as CUSTOM</button>
                {profile.inclusionMode === "CUSTOM" && <button className="secondary-button" type="button" onClick={() => void restoreAll(profile)} disabled={saving}>Restore ALL senses</button>}
              </div>
            </details>
            <div className="entry-actions"><button className="quiet-button danger-text" type="button" onClick={() => void removeProfile(profile)} disabled={saving}>Remove from Workspace</button></div>
          </article>;
        })}
      </div>}
    </section>
  </div>;
}
