import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";

type ApiRequest = <T,>(path: string, init?: RequestInit) => Promise<T>;
type Settings = {
  pinConfigured: boolean;
  pinAvailable: boolean;
  icon: { id: string; version: number } | null;
};
type UploadIntent = { assetId: string; url: string; method: "PUT"; headers: Record<string, string> };
let configuredApiBase = import.meta.env.VITE_API_BASE_URL?.trim() ?? "";
while (configuredApiBase.endsWith("/")) configuredApiBase = configuredApiBase.slice(0, -1);
const apiBase = configuredApiBase ? configuredApiBase + "/api" : import.meta.env.DEV ? "/api" : "https://lexigraph-beta.onrender.com/api";

export default function AdminDiagnosticSettings({ apiRequest }: { apiRequest: ApiRequest }) {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [pin, setPin] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [savingPin, setSavingPin] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadStage, setUploadStage] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function refresh() {
    setSettings(await apiRequest<Settings>("/admin-diagnostic/admin/settings"));
  }

  useEffect(() => {
    let active = true;
    void apiRequest<Settings>("/admin-diagnostic/admin/settings")
      .then(value => { if (active) setSettings(value); })
      .catch(reason => { if (active) setError(reason instanceof Error ? reason.message : "Unable to load diagnostic settings."); });
    return () => { active = false; };
  }, [apiRequest]);

  async function savePin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!settings?.pinAvailable) {
      setError("PIN setup is unavailable because the backend secret is not configured.");
      return;
    }
    setSavingPin(true);
    setError("");
    setNotice("");
    try {
      await apiRequest("/admin-diagnostic/admin/pin", { method: "PUT", body: JSON.stringify({ pin }) });
      setPin("");
      setNotice("Admin diagnostic PIN saved.");
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save PIN.");
    } finally {
      setSavingPin(false);
    }
  }

  async function uploadIcon(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) return;
    setUploading(true);
    setUploadStage("Validating image");
    setError("");
    setNotice("");
    let assetId = "";
    let uploadCompleted = false;
    try {
      if (file.size < 1 || file.size > 4 * 1024 * 1024) throw new Error("Choose an image up to 4 MB.");
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Choose a JPEG, PNG, or WebP image.");

      setUploadStage("Creating secure upload request");
      const intent = await apiRequest<UploadIntent>("/media/uploads", {
        method: "POST",
        body: JSON.stringify({ category: "AVATAR", contentType: file.type, byteSize: file.size, systemDefault: true }),
      });
      assetId = intent.assetId;

      setUploadStage("Uploading image to storage");
      const response = await fetch(intent.url, { method: intent.method, headers: intent.headers, body: file });
      if (!response.ok) {
        await apiRequest(`/media/uploads/${intent.assetId}/cancel`, { method: "POST" }).catch(() => undefined);
        throw new Error(`Storage rejected the upload (HTTP ${response.status}).`);
      }

      setUploadStage("Verifying uploaded image");
      await apiRequest(`/media/uploads/${intent.assetId}/complete`, { method: "POST" });
      uploadCompleted = true;

      setUploadStage("Publishing shared image");
      await apiRequest(`/media/system/${intent.assetId}/publish`, { method: "POST" });

      setUploadStage("Applying image to Preview Button");
      await apiRequest("/admin-diagnostic/admin/icon", {
        method: "PUT",
        body: JSON.stringify({ assetId: intent.assetId }),
      });

      setFile(null);
      setNotice("The shared Preview Button and PIN image was updated.");
      setUploadStage("Refreshing preview");
      await refresh();
    } catch (reason) {
      const detail = reason instanceof Error ? reason.message : "Unexpected upload error.";
      setError(`${uploadStage || "Image upload"}: ${detail}`);
      if (assetId && !uploadCompleted) {
        await apiRequest(`/media/uploads/${assetId}/cancel`, { method: "POST" }).catch(() => undefined);
      }
    } finally {
      setUploading(false);
      setUploadStage("");
    }
  }

  const iconUrl = settings?.icon ? `${apiBase}/media/system/${settings.icon.id}/v${settings.icon.version}` : "";

  return (
    <section className="content-card admin-diagnostic-settings" aria-labelledby="admin-diagnostic-heading">
      <p className="section-description">These settings are independent. You can upload the shared image before creating a PIN, or configure the PIN without uploading an image.</p>

      <div className="admin-config-setting-group">
        <h2 id="admin-diagnostic-heading">Custom PIN</h2>
        <p className="helper-text">The four-digit PIN only opens the isolated preview. It does not grant account or administrator access.</p>
        {settings && !settings.pinAvailable && (
          <p className="form-error" role="status">
            PIN setup is currently unavailable. The backend must be configured with the server secret ADMIN_DIAGNOSTIC_PIN_PEPPER (at least 32 characters). No PIN has been saved.
          </p>
        )}
        <form className="stack-form" onSubmit={savePin}>
          <label className="field">
            <span>{settings?.pinConfigured ? "Change Custom PIN" : "Create Custom PIN"}</span>
            <input
              type="password"
              inputMode="numeric"
              autoComplete="off"
              value={pin}
              onChange={event => setPin(event.target.value)}
              minLength={4}
              maxLength={4}
              pattern="[0-9]{4}"
              required
              disabled={!settings?.pinAvailable || savingPin}
              placeholder="4 digits"
            />
          </label>
          <button className="primary-button" type="submit" disabled={savingPin || !settings?.pinAvailable || !/^[0-9]{4}$/.test(pin)}>
            {savingPin ? "Saving…" : settings?.pinConfigured ? "Update PIN" : "Save PIN"}
          </button>
        </form>
      </div>

      <div className="admin-diagnostic-divider" />

      <div className="admin-config-setting-group">
        <h2>Custom Preview Image</h2>
        <div className="admin-diagnostic-current">
          {iconUrl ? <img src={iconUrl} alt="Current Preview Button image" /> : <span aria-hidden="true">⚠</span>}
          <div>
            <strong>Shared Preview Button image</strong>
            <small>The same image appears on the hidden entry and above the PIN-screen title.</small>
          </div>
        </div>
        <form className="stack-form" onSubmit={uploadIcon}>
          <label className="field">
            <span>Choose custom image</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event: ChangeEvent<HTMLInputElement>) => setFile(event.target.files?.[0] ?? null)}
              disabled={uploading}
            />
          </label>
          <button className="quiet-button" type="submit" disabled={uploading || !file}>
            {uploading ? "Uploading…" : "Upload and apply image"}
          </button>
          {uploading && <p className="helper-text" role="status">{uploadStage}…</p>}
          <p className="helper-text">JPEG, PNG or WebP · Maximum 4 MB. The image is published to the public system-media library so it can appear before sign-in.</p>
        </form>
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}
      {notice && <p className="notice-banner" role="status">{notice}</p>}
    </section>
  );
}
