import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";

type ApiRequest = <T,>(path: string, init?: RequestInit) => Promise<T>;
type Settings = { pinConfigured: boolean; icon: { id: string; version: number } | null };
type UploadIntent = { assetId: string; url: string; method: "PUT"; headers: Record<string, string> };
const configuredApiBase = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, "") ?? "";
const apiBase = configuredApiBase ? configuredApiBase + "/api" : import.meta.env.DEV ? "/api" : "https://lexigraph-beta.onrender.com/api";

export default function AdminDiagnosticSettings({ apiRequest }: { apiRequest: ApiRequest }) {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [pin, setPin] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [savingPin, setSavingPin] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function refresh() {
    setSettings(await apiRequest<Settings>("/admin-diagnostic/admin/settings"));
  }
  useEffect(() => { let active = true; void apiRequest<Settings>("/admin-diagnostic/admin/settings").then(value => { if (active) setSettings(value); }).catch(reason => { if (active) setError(reason instanceof Error ? reason.message : "Unable to load diagnostic settings."); }); return () => { active = false; }; }, [apiRequest]);

  async function savePin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingPin(true); setError(""); setNotice("");
    try {
      await apiRequest("/admin-diagnostic/admin/pin", { method: "PUT", body: JSON.stringify({ pin }) });
      setPin(""); setNotice("Admin diagnostic PIN saved."); await refresh();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to save PIN."); }
    finally { setSavingPin(false); }
  }

  async function uploadIcon(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) return;
    setUploading(true); setError(""); setNotice("");
    try {
      if (file.size < 1 || file.size > 4 * 1024 * 1024) throw new Error("Choose an image up to 4 MB.");
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Choose a JPEG, PNG, or WebP image.");
      const intent = await apiRequest<UploadIntent>("/media/uploads", { method: "POST", body: JSON.stringify({ category: "AVATAR", contentType: file.type, byteSize: file.size, systemDefault: true }) });
      const response = await fetch(intent.url, { method: intent.method, headers: intent.headers, body: file });
      if (!response.ok) {
        await apiRequest(`/media/uploads/${intent.assetId}/cancel`, { method: "POST" }).catch(() => undefined);
        throw new Error(`Object storage rejected the upload (HTTP ${response.status}).`);
      }
      await apiRequest(`/media/uploads/${intent.assetId}/complete`, { method: "POST" });
      await apiRequest(`/media/system/${intent.assetId}/publish`, { method: "POST" });
      await apiRequest("/admin-diagnostic/admin/icon", { method: "PUT", body: JSON.stringify({ assetId: intent.assetId }) });
      setFile(null); setNotice("The shared Review Mode image was updated."); await refresh();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to update the Review Mode image."); }
    finally { setUploading(false); }
  }

  const iconUrl = settings?.icon ? `${apiBase}/media/system/${settings.icon.id}/v${settings.icon.version}` : "";
  return <section className="content-card admin-diagnostic-settings" aria-labelledby="admin-diagnostic-heading">
    <p className="eyebrow">ADMIN / DIAGNOSTICS</p>
    <h2 id="admin-diagnostic-heading">Availability Review Mode</h2>
    <p className="section-description">Configure the PIN used only to open the isolated availability preview. It does not grant account or administrator access.</p>
    <div className="admin-diagnostic-current">
      {iconUrl ? <img src={iconUrl} alt="Current Review Mode entry icon" /> : <span aria-hidden="true">⚠</span>}
      <div><strong>Shared entry image</strong><small>The same image appears on the hidden entry and above the PIN-screen title.</small></div>
    </div>
    <form className="stack-form" onSubmit={savePin}>
      <label className="field"><span>{settings?.pinConfigured ? "Change or reset diagnostic PIN" : "Create diagnostic PIN"}</span><input type="password" inputMode="numeric" autoComplete="off" value={pin} onChange={event => setPin(event.target.value)} minLength={4} maxLength={4} pattern="[0-9]{4}" required placeholder="4 digits" /></label>
      <button className="primary-button" type="submit" disabled={savingPin || !/^[0-9]{4}$/.test(pin)}>{savingPin ? "Saving…" : settings?.pinConfigured ? "Update PIN" : "Save PIN"}</button>
    </form>
    <div className="admin-diagnostic-divider" />
    <form className="stack-form" onSubmit={uploadIcon}>
      <label className="field"><span>Upload shared entry image</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event: ChangeEvent<HTMLInputElement>) => setFile(event.target.files?.[0] ?? null)} /></label>
      <button className="quiet-button" type="submit" disabled={uploading || !file || !settings?.pinConfigured}>{uploading ? "Uploading…" : "Upload and apply image"}</button>
      <p className="helper-text">JPEG, PNG or WebP · Maximum 4 MB. Configure the PIN first. The image is published to the public system-media library so it can appear before sign-in.</p>
    </form>
    {error && <p className="form-error" role="alert">{error}</p>}
    {notice && <p className="notice-banner" role="status">{notice}</p>}
  </section>;
}
