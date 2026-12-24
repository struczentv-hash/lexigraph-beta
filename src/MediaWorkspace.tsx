import { useCallback, useEffect, useMemo, useState } from "react";
import { getMediaObjectUrl } from "./media-image-cache";
import type { FormEvent, ReactNode } from "react";

type Role = "ADMIN" | "USER";
type ApiRequest = <T,>(path: string, init?: RequestInit) => Promise<T>;
type Account = { id: string; username: string; role: Role };
type MediaAsset = {
  id: string;
  ownerUserId: string | null;
  category: "AVATAR" | "BACKGROUND";
  source: "USER_UPLOAD" | "SYSTEM";
  status: string;
  visibility: string;
  contentType: string | null;
  byteSize: number | null;
  width: number | null;
  height: number | null;
  version: number;
  publishedAt: string | null;
  createdAt: string;
};
type BackgroundScope = "APPLICATION" | "WORKSPACE" | "PANEL";
type BackgroundSettings = {
  fit: "cover" | "contain";
  position: "center" | "top" | "bottom" | "left" | "right";
  opacity: number;
  blur: number;
  overlayColor: string | null;
};
type Preference = {
  scope: BackgroundScope;
  scopeKey: string;
  mediaAsset: MediaAsset;
  settings: BackgroundSettings | null;
};
type MediaSnapshot = {
  username: string;
  avatar: MediaAsset | null;
  avatarInitial: string;
  assets: MediaAsset[];
  preferences: Preference[];
  quota: {
    usedBytes: number;
    reservedBytes: number;
    projectedBytes: number;
    limitBytes: number;
    remainingBytes: number;
    backgroundsUsed: number;
    backgroundsReserved: number;
    backgroundLimit: number;
  };
};
type UploadIntent = {
  assetId: string;
  url: string;
  method: "PUT";
  headers: Record<string, string>;
  expiresInSeconds: number;
  budgetWarning: boolean;
};
type Props = {
  apiRequest: ApiRequest;
  account: Account;
  onMediaUpdated: () => void;
};

const DEFAULT_SETTINGS: BackgroundSettings = {
  fit: "cover",
  position: "center",
  opacity: 1,
  blur: 0,
  overlayColor: null,
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function scopeLabel(scope: BackgroundScope, key: string): string {
  if (scope === "APPLICATION") return "Application";
  if (scope === "WORKSPACE") return `Workspace · ${key}`;
  return `Panel · ${key}`;
}

function LazyMediaImage({
  asset,
  apiRequest,
  accountId,
  onBudgetWarning,
  alt,
  containerClass,
  imageClass,
  placeholder,
  failedFallback,
}: {
  asset: MediaAsset;
  apiRequest: ApiRequest;
  accountId: string;
  onBudgetWarning: () => void;
  alt: string;
  containerClass: string;
  imageClass?: string;
  placeholder: ReactNode;
  failedFallback: ReactNode;
}) {
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const [url, setUrl] = useState("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!container) return;
    let active = true;
    setUrl("");
    setFailed(false);
    const load = () => {
      void getMediaObjectUrl(apiRequest, asset, onBudgetWarning)
        .then((nextUrl) => {
          if (active) setUrl(nextUrl);
        })
        .catch(() => {
          if (active) setFailed(true);
        });
    };

    if (typeof IntersectionObserver === "undefined") {
      load();
      return () => { active = false; };
    }

    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect();
        load();
      }
    }, { rootMargin: "200px" });
    observer.observe(container);
    return () => {
      active = false;
      observer.disconnect();
    };
  }, [apiRequest, asset.id, asset.version, accountId, onBudgetWarning, container]);

  return <div ref={setContainer} className={containerClass}>
    {url
      ? <img src={url} alt={alt} className={imageClass} />
      : failed
        ? failedFallback
        : placeholder}
  </div>;
}

function MediaAssetCard({
  asset,
  apiRequest,
  accountId,
  onBudgetWarning,
  action,
}: {
  asset: MediaAsset;
  apiRequest: ApiRequest;
  accountId: string;
  onBudgetWarning: () => void;
  action?: ReactNode;
}) {
  return <article className="media-asset-card" key={asset.id}>
    <LazyMediaImage
      asset={asset}
      apiRequest={apiRequest}
      accountId={accountId}
      onBudgetWarning={onBudgetWarning}
      alt={asset.category === "AVATAR" ? "Avatar preview" : "Background preview"}
      containerClass="media-asset-preview"
      placeholder={<span className="media-image-placeholder">Image loads when visible</span>}
      failedFallback={<span className="media-image-placeholder">Image unavailable</span>}
    />
    <div className="media-asset-details">
      <strong>{asset.source === "SYSTEM" ? "System library" : "Your upload"}</strong>
      <small>{asset.width && asset.height ? `${asset.width} × ${asset.height} · ` : ""}{asset.byteSize ? formatBytes(asset.byteSize) : "—"}</small>
    </div>
    <div className="media-asset-actions">{action}</div>
  </article>;
}

export default function MediaWorkspace({ apiRequest, account, onMediaUpdated }: Props) {
  const isAdmin = account.role === "ADMIN";
  const [snapshot, setSnapshot] = useState<MediaSnapshot | null>(null);
  const [systemAvatars, setSystemAvatars] = useState<MediaAsset[]>([]);
  const [systemBackgrounds, setSystemBackgrounds] = useState<MediaAsset[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [targetUserId, setTargetUserId] = useState("");
  const [targetSnapshot, setTargetSnapshot] = useState<MediaSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [category, setCategory] = useState<"AVATAR" | "BACKGROUND">("AVATAR");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [replaceAssetId, setReplaceAssetId] = useState("");
  const [publishAfterUpload, setPublishAfterUpload] = useState(false);
  const [pendingSystemAssetId, setPendingSystemAssetId] = useState("");
  const [scope, setScope] = useState<BackgroundScope>("APPLICATION");
  const [scopeKey, setScopeKey] = useState("VOCABULARY");
  const [settings, setSettings] = useState<BackgroundSettings>(DEFAULT_SETTINGS);
  const [selectedBackgroundId, setSelectedBackgroundId] = useState("");

  const activeSnapshot = targetUserId && isAdmin ? targetSnapshot : snapshot;
  const allBackgrounds = useMemo(
    () => [
      ...(activeSnapshot?.assets.filter((asset) => asset.category === "BACKGROUND") ?? []),
      ...systemBackgrounds,
    ],
    [activeSnapshot, systemBackgrounds],
  );
  const avatarChoices = useMemo(
    () => [
      ...(activeSnapshot?.assets.filter((asset) => asset.category === "AVATAR") ?? []),
      ...systemAvatars,
    ],
    [activeSnapshot, systemAvatars],
  );
  const preferences = activeSnapshot?.preferences ?? [];
  const selectedPreference = preferences.find(
    (item) => item.scope === scope && item.scopeKey === (scope === "APPLICATION" ? "" : scopeKey),
  );

  const handleMediaBudgetWarning = useCallback(() => {
    setNotice("Media activity has reached the internal 80% transfer-budget warning threshold. New operations will pause at the safety limit.");
  }, []);

  const refresh = useCallback(async () =>  const refresh = useCallback(async () => {
    setError("");
    const [mine, avatars, backgrounds] = await Promise.all([
      apiRequest<MediaSnapshot>("/media/me"),
      apiRequest<MediaAsset[]>("/media/system?category=AVATAR"),
      apiRequest<MediaAsset[]>("/media/system?category=BACKGROUND"),
    ]);
    setSnapshot(mine);
    setSystemAvatars(avatars);
    setSystemBackgrounds(backgrounds);

    if (isAdmin) {
      const directory = await apiRequest<{ items: Account[] }>("/users?limit=100");
      const regularUsers = directory.items.filter((item) => item.role === "USER");
      setAccounts(regularUsers);
      if (targetUserId) {
        const selected = regularUsers.find((item) => item.id === targetUserId);
        if (selected) {
          const userMedia = await apiRequest<{
            user: Account & { avatarMediaAsset?: MediaAsset | null };
            assets: MediaAsset[];
            preferences: Preference[];
            quota: MediaSnapshot["quota"];
          }>(`/media/admin/users/${targetUserId}`);
          setTargetSnapshot({
            username: userMedia.user.username,
            avatar: userMedia.user.avatarMediaAsset ?? null,
            avatarInitial: userMedia.user.username.slice(0, 1).toUpperCase(),
            assets: userMedia.assets,
            preferences: userMedia.preferences,
            quota: userMedia.quota,
          });
        } else {
          setTargetSnapshot(null);
          setTargetUserId("");
        }
      }
    }

    setLoading(false);
  }, [apiRequest, isAdmin, targetUserId]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    refresh().catch((reason) => {
      if (active) {
        setError(reason instanceof Error ? reason.message : "Unable to load media settings.");
        setLoading(false);
      }
    });
    return () => { active = false; };
  }, [refresh]);

  useEffect(() => {
    if (!file) {
      setPreviewUrl("");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);




  useEffect(() => {
    if (!selectedPreference?.settings) {
      setSettings(DEFAULT_SETTINGS);
      setSelectedBackgroundId(selectedPreference?.mediaAsset.id ?? "");
      return;
    }
    setSettings({ ...DEFAULT_SETTINGS, ...selectedPreference.settings });
    setSelectedBackgroundId(selectedPreference.mediaAsset.id);
  }, [selectedPreference?.mediaAsset.id, selectedPreference?.settings]);

  const targetPath = targetUserId && isAdmin ? `/admin/users/${targetUserId}` : "/me";
  const targetUser = accounts.find((item) => item.id === targetUserId);
  const currentAvatar = activeSnapshot?.avatar ?? null;
  const ownUserMedia = activeSnapshot?.assets ?? [];

  async function uploadSelectedFile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) return;
    setBusy(true);
    setError("");
    setNotice("");
    setPendingSystemAssetId("");
    try {
      if (file.size > 4 * 1024 * 1024) {
        throw new Error("Each image must be 4 MB or smaller.");
      }
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        throw new Error("Choose a JPEG, PNG, or WebP image.");
      }
      if (publishAfterUpload && !isAdmin) {
        throw new Error("Only ADMIN can upload a system default.");
      }
      const intent = await apiRequest<UploadIntent>("/media/uploads", {
        method: "POST",
        body: JSON.stringify({
          category,
          contentType: file.type,
          byteSize: file.size,
          ...(targetUserId && isAdmin && !publishAfterUpload ? { targetUserId } : {}),
          ...(!publishAfterUpload && replaceAssetId ? { replacesAssetId: replaceAssetId } : {}),
          ...(publishAfterUpload && isAdmin ? { systemDefault: true } : {}),
        }),
      });
      const response = await fetch(intent.url, {
        method: intent.method,
        headers: intent.headers,
        body: file,
      });
      if (!response.ok) {
        await apiRequest(`/media/uploads/${intent.assetId}/cancel`, { method: "POST" }).catch(() => undefined);
        throw new Error(`Object storage rejected the upload (HTTP ${response.status}).`);
      }
      await apiRequest(`/media/uploads/${intent.assetId}/complete`, { method: "POST" });
      if (publishAfterUpload && isAdmin) {
        setPublishAfterUpload(false);
        setPendingSystemAssetId(intent.assetId);
        setNotice("The image has been verified as a system draft. Publish it explicitly when you are ready.");
      } else if (category === "BACKGROUND") {
        await apiRequest(`/media${targetPath}/background-preferences`, {
          method: "PUT",
          body: JSON.stringify({
            scope,
            ...(scope !== "APPLICATION" ? { scopeKey } : {}),
            mediaAssetId: intent.assetId,
            settings,
          }),
        });
        setNotice("Background uploaded, verified, and applied to the selected scope.");
      } else {
        setNotice(targetUser ? `Avatar updated for ${targetUser.username}.` : "Avatar uploaded and verified.");
      }
      setFile(null);
      setReplaceAssetId("");
      await refresh();
      onMediaUpdated();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The image could not be uploaded.");
    } finally {
      setBusy(false);
    }
  }

  async function chooseAvatar(assetId: string | null) {
    setBusy(true);
    setError("");
    try {
      await apiRequest(`/media${targetPath}/avatar`, {
        method: "PATCH",
        body: JSON.stringify({ mediaAssetId: assetId }),
      });
      setNotice(assetId ? "Avatar selection updated." : "Avatar removed. Username initials will be shown.");
      await refresh();
      onMediaUpdated();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to update the avatar.");
    } finally {
      setBusy(false);
    }
  }

  async function chooseBackground(assetId: string) {
    setSelectedBackgroundId(assetId);
    setBusy(true);
    setError("");
    try {
      await apiRequest(`/media${targetPath}/background-preferences`, {
        method: "PUT",
        body: JSON.stringify({
          scope,
          ...(scope !== "APPLICATION" ? { scopeKey } : {}),
          mediaAssetId: assetId,
          settings,
        }),
      });
      setNotice(`Background applied to ${scopeLabel(scope, scopeKey)}.`);
      await refresh();
      onMediaUpdated();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to apply this background.");
    } finally {
      setBusy(false);
    }
  }

  async function resetBackground() {
    setBusy(true);
    setError("");
    try {
      const params = new URLSearchParams({ scope });
      if (scope !== "APPLICATION") params.set("scopeKey", scopeKey);
      await apiRequest(`/media${targetPath}/background-preferences?${params}`, { method: "DELETE" });
      setNotice("The override was removed. This area now inherits its background from the next broader scope.");
      await refresh();
      onMediaUpdated();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to reset this background.");
    } finally {
      setBusy(false);
    }
  }

  async function shuffleBackground() {
    setBusy(true);
    setError("");
    try {
      await apiRequest(`/media${targetPath}/background-preferences/shuffle`, {
        method: "POST",
        body: JSON.stringify({ scope, ...(scope !== "APPLICATION" ? { scopeKey } : {}) }),
      });
      setNotice("A background was selected at random.");
      await refresh();
      onMediaUpdated();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to shuffle backgrounds.");
    } finally {
      setBusy(false);
    }
  }

  async function saveBackgroundSettings() {
    if (!selectedBackgroundId) return;
    setBusy(true);
    setError("");
    try {
      await apiRequest(`/media${targetPath}/background-preferences`, {
        method: "PUT",
        body: JSON.stringify({
          scope,
          ...(scope !== "APPLICATION" ? { scopeKey } : {}),
          mediaAssetId: selectedBackgroundId,
          settings,
        }),
      });
      setNotice("Background presentation settings saved.");
      await refresh();
      onMediaUpdated();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save background settings.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteAsset(asset: MediaAsset) {
    if (!window.confirm("Delete this uploaded image? It will remain recoverable during the 72-hour deletion grace period.")) return;
    setBusy(true);
    setError("");
    try {
      await apiRequest(`/media/assets/${asset.id}`, { method: "DELETE" });
      setNotice("The image was removed from active use and queued for delayed deletion.");
      await refresh();
      onMediaUpdated();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to delete this image.");
    } finally {
      setBusy(false);
    }
  }

  async function promoteAsset(asset: MediaAsset) {
    if (!isAdmin || targetUserId || asset.source !== "USER_UPLOAD") return;
    setBusy(true);
    setError("");
    try {
      const promoted = await apiRequest<MediaAsset>(`/media/assets/${asset.id}/promote-to-system`, { method: "POST" });
      setPendingSystemAssetId(promoted.id);
      setNotice("A verified copy has been prepared as a system draft. Publishing remains a separate ADMIN action.");
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to prepare this image for the system library.");
    } finally {
      setBusy(false);
    }
  }

  async function publishSystemAsset() {
    if (!pendingSystemAssetId) return;
    setBusy(true);
    setError("");
    try {
      await apiRequest(`/media/system/${pendingSystemAssetId}/publish`, { method: "POST" });
      setNotice("The verified image is now available in the shared system library.");
      setPendingSystemAssetId("");
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to publish system media.");
    } finally {
      setBusy(false);
    }
  }

  function assetCard(asset: MediaAsset, action?: ReactNode) {
    return <MediaAssetCard
      key={asset.id}
      asset={asset}
      apiRequest={apiRequest}
      accountId={account.id}
      onBudgetWarning={handleMediaBudgetWarning}
      action={action}
    />;
  }

  if (loading) return <section className="media-workspace"><div className="page-heading"><div><p className="eyebrow">PROFILE & PERSONALIZATION</p><h1>Media library</h1><p>Loading your secure media library…</p></div></div></section>;

  return <section className="media-workspace">
    <div className="page-heading">
      <div>
        <p className="eyebrow">{isAdmin ? "ADMIN CONSOLE / MEDIA" : "PROFILE / MEDIA"}</p>
        <h1>Media library</h1>
        <p>Manage avatars and backgrounds. Images stay private until an ADMIN deliberately publishes a system default.</p>
      </div>
      <button className="quiet-button" type="button" onClick={() => { setLoading(true); void refresh().catch((reason) => { setError(reason.message); setLoading(false); }); }}>Refresh library</button>
    </div>
    {error && <p className="form-error" role="alert">{error}</p>}
    {notice && <p className="notice-banner" role="status">{notice}</p>}

    {isAdmin && <section className="content-card media-admin-target">
      <div><p className="eyebrow">ADMIN MEDIA OVERRIDE</p><h2>Inspect a USER account</h2><p>ADMIN can inspect and manage any regular USER's uploaded avatars and backgrounds.</p></div>
      <label className="field"><span>Target account</span>
        <select value={targetUserId} onChange={(event) => { setTargetUserId(event.target.value); setTargetSnapshot(null); }} >
          <option value="">Your own ADMIN account</option>
          {accounts.map((item) => <option key={item.id} value={item.id}>{item.username}</option>)}
        </select>
      </label>
      {targetUser && <span className="role-tag">MANAGING {targetUser.username}</span>}
    </section>}

    <div className="media-summary-grid">
      <article className="content-card media-quota-card">
        <p className="eyebrow">PERSONAL STORAGE</p>
        <strong>{formatBytes(activeSnapshot?.quota.projectedBytes ?? 0)} / 150 MB</strong>
        <div className="media-quota-track"><span style={{ width: `${Math.min(100, (activeSnapshot?.quota.projectedBytes ?? 0) / (150 * 1024 * 1024) * 100)}%` }} /></div>
        <small>{formatBytes(activeSnapshot?.quota.remainingBytes ?? 0)} available · pending uploads are reserved</small>
      </article>
      <article className="content-card media-quota-card">
        <p className="eyebrow">PERSONAL BACKGROUNDS</p>
        <strong>{activeSnapshot?.quota.backgroundsUsed ?? 0} / 5</strong>
        <small>{activeSnapshot?.quota.backgroundsReserved ?? 0} upload reservation(s) in progress</small>
      </article>
    </div>

    <div className="media-section-grid">
      <section className="content-card media-avatar-section">
        <div className="media-section-heading"><div><p className="eyebrow">PROFILE IMAGE</p><h2>Avatar</h2><p>Shown as a circle. Without a selected image, the first letter of the username is used.</p></div></div>
        <div className="media-current-avatar">
          {currentAvatar
            ? <LazyMediaImage
                asset={currentAvatar}
                apiRequest={apiRequest}
                accountId={account.id}
                onBudgetWarning={handleMediaBudgetWarning}
                alt="Current avatar"
                containerClass="media-avatar-circle"
                placeholder={<span>{activeSnapshot?.avatarInitial ?? account.username.slice(0, 1).toUpperCase()}</span>}
                failedFallback={<span>{activeSnapshot?.avatarInitial ?? account.username.slice(0, 1).toUpperCase()}</span>}
              />
            : <div className="media-avatar-circle"><span>{activeSnapshot?.avatarInitial ?? account.username.slice(0, 1).toUpperCase()}</span></div>}
          <div><strong>{activeSnapshot?.username ?? account.username}</strong><small>{currentAvatar ? "Custom avatar selected" : "Using username initials"}</small></div>
          {currentAvatar && <button className="quiet-button" type="button" disabled={busy} onClick={() => void chooseAvatar(null)}>Remove avatar</button>}
        </div>
        <div className="media-asset-grid">
          {avatarChoices.map((asset) => assetCard(asset,
            <div className="media-asset-action-stack">
              <button className="quiet-button" type="button" disabled={busy || currentAvatar?.id === asset.id} onClick={() => void chooseAvatar(asset.id)}>{currentAvatar?.id === asset.id ? "Selected" : "Use avatar"}</button>
              {asset.source === "USER_UPLOAD" && <button className="danger-button" type="button" disabled={busy} onClick={() => void deleteAsset(asset)}>Delete</button>}
              {isAdmin && !targetUserId && asset.source === "USER_UPLOAD" && <button className="quiet-button" type="button" disabled={busy} onClick={() => void promoteAsset(asset)}>Promote to system</button>}
            </div>
          ))}
        </div>
      </section>

      <section className="content-card media-upload-section">
        <p className="eyebrow">SECURE UPLOAD</p><h2>Add or replace an image</h2>
        <p>Allowed formats: JPEG, PNG, WebP. Maximum 4 MB per file. The previous image remains active until verification succeeds.</p>
        <form className="media-upload-form" onSubmit={(event) => void uploadSelectedFile(event)}>
          <label className="field"><span>Image type</span>
            <select value={category} onChange={(event) => { setCategory(event.target.value as "AVATAR" | "BACKGROUND"); setReplaceAssetId(""); }}>
              <option value="AVATAR">Avatar</option>
              <option value="BACKGROUND">Background</option>
            </select>
          </label>
          <label className="field"><span>Choose image</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setFile(event.target.files?.[0] ?? null)} /></label>
          {file && <div className="media-upload-preview"><img src={previewUrl} alt="Selected image preview" /><span>{file.name} · {formatBytes(file.size)}</span></div>}
          {(category === "AVATAR" || category === "BACKGROUND") && ownUserMedia.some((asset) => asset.category === category) && <label className="field"><span>Replace existing image (optional)</span>
            <select value={replaceAssetId} onChange={(event) => setReplaceAssetId(event.target.value)}>
              <option value="">Add as a new image</option>
              {ownUserMedia.filter((asset) => asset.category === category).map((asset) => <option key={asset.id} value={asset.id}>{asset.id.slice(0, 8)}… · {formatBytes(asset.byteSize ?? 0)}</option>)}
            </select>
          </label>}
          {category === "BACKGROUND" && <>
            <label className="field"><span>Apply at scope</span>
              <select value={scope} onChange={(event) => {
              const nextScope = event.target.value as BackgroundScope;
              setScope(nextScope);
              if (nextScope === "PANEL") setScopeKey("page-content");
              else if (nextScope === "WORKSPACE") setScopeKey("VOCABULARY");
            }}>
                <option value="APPLICATION">Application</option><option value="WORKSPACE">Workspace</option><option value="PANEL">Panel / card</option>
              </select>
            </label>
            {scope === "WORKSPACE" && <label className="field"><span>Workspace</span><select value={scopeKey} onChange={(event) => setScopeKey(event.target.value)}><option value="VOCABULARY">Vocabulary</option><option value="GRAPH">Graph</option><option value="IMPORT">Import</option></select></label>}
            {scope === "PANEL" && <label className="field"><span>Panel / card</span><select value={scopeKey} onChange={(event) => setScopeKey(event.target.value)}><option value="page-content">Workspace content area</option><option value="content-card">All content cards</option></select></label>}
          </>}
          {isAdmin && <label className="media-checkbox"><input type="checkbox" checked={publishAfterUpload} onChange={(event) => setPublishAfterUpload(event.target.checked)} /><span>Upload as a system default draft (publish in a separate step)</span></label>}
          <button className="primary-button" type="submit" disabled={busy || !file}>{busy ? "Uploading and verifying…" : "Upload and verify image"}</button>
        </form>
        {pendingSystemAssetId && <div className="media-publish-prompt"><p>The system image is verified but not public yet.</p><button className="primary-button" type="button" disabled={busy} onClick={() => void publishSystemAsset()}>Publish to system library</button></div>}
      </section>
    </div>

    <section className="content-card media-background-section">
      <div className="media-section-heading"><div><p className="eyebrow">PERSONALIZATION</p><h2>Background library</h2><p>Choose where the background applies. More specific scopes override broader ones.</p></div></div>
      <div className="media-background-controls">
        <label className="field"><span>Scope</span><select value={scope} onChange={(event) => {
              const nextScope = event.target.value as BackgroundScope;
              setScope(nextScope);
              if (nextScope === "PANEL") setScopeKey("page-content");
              else if (nextScope === "WORKSPACE") setScopeKey("VOCABULARY");
            }}><option value="APPLICATION">Application</option><option value="WORKSPACE">Workspace</option><option value="PANEL">Panel / card</option></select></label>
        {scope === "WORKSPACE" ? <label className="field"><span>Workspace</span><select value={scopeKey} onChange={(event) => setScopeKey(event.target.value)}><option value="VOCABULARY">Vocabulary</option><option value="GRAPH">Graph</option><option value="IMPORT">Import</option></select></label> : scope === "PANEL" ? <label className="field"><span>Panel / card</span><select value={scopeKey} onChange={(event) => setScopeKey(event.target.value)}><option value="page-content">Workspace content area</option><option value="content-card">All content cards</option></select></label> : null}
        <div className="media-background-buttons">
          <button className="quiet-button" type="button" disabled={busy || allBackgrounds.length === 0} onClick={() => void shuffleBackground()}>Shuffle</button>
          <button className="quiet-button" type="button" disabled={busy || !selectedPreference} onClick={() => void resetBackground()}>Reset / inherit</button>
          <button className="quiet-button" type="button" disabled={busy || !selectedBackgroundId || !selectedPreference} onClick={() => void saveBackgroundSettings()}>Save presentation settings</button>
        </div>
      </div>
      <div className="media-background-settings">
        <label className="field"><span>Fit</span><select value={settings.fit} onChange={(event) => setSettings((value) => ({ ...value, fit: event.target.value as BackgroundSettings["fit"] }))}><option value="cover">Cover</option><option value="contain">Contain</option></select></label>
        <label className="field"><span>Position</span><select value={settings.position} onChange={(event) => setSettings((value) => ({ ...value, position: event.target.value as BackgroundSettings["position"] }))}><option value="center">Center</option><option value="top">Top</option><option value="bottom">Bottom</option><option value="left">Left</option><option value="right">Right</option></select></label>
        <label className="field"><span>Opacity · {Math.round(settings.opacity * 100)}%</span><input type="range" min="0" max="1" step="0.05" value={settings.opacity} onChange={(event) => setSettings((value) => ({ ...value, opacity: Number(event.target.value) }))} /></label>
        <label className="field"><span>Blur · {settings.blur}px</span><input type="range" min="0" max="20" step="1" value={settings.blur} onChange={(event) => setSettings((value) => ({ ...value, blur: Number(event.target.value) }))} /></label>
        <label className="field"><span>Overlay color</span><input type="color" value={settings.overlayColor ?? "#000000"} onChange={(event) => setSettings((value) => ({ ...value, overlayColor: event.target.value }))} /></label>
      </div>
      {selectedPreference && <div className="media-active-preference"><strong>Active at this scope:</strong> {scopeLabel(scope, scopeKey)} <span>· {selectedPreference.mediaAsset.id.slice(0, 8)}…</span></div>}
      <div className="media-asset-grid media-background-grid">
        {allBackgrounds.map((asset) => assetCard(asset,
          <div className="media-asset-action-stack">
            <button className={selectedPreference?.mediaAsset.id === asset.id ? "primary-button" : "quiet-button"} type="button" disabled={busy || selectedPreference?.mediaAsset.id === asset.id} onClick={() => void chooseBackground(asset.id)}>{selectedPreference?.mediaAsset.id === asset.id ? "Applied" : "Apply"}</button>
            {asset.source === "USER_UPLOAD" && <button className="danger-button" type="button" disabled={busy} onClick={() => void deleteAsset(asset)}>Delete</button>}
            {isAdmin && !targetUserId && asset.source === "USER_UPLOAD" && <button className="quiet-button" type="button" disabled={busy} onClick={() => void promoteAsset(asset)}>Promote to system</button>}
          </div>
        ))}
        {allBackgrounds.length === 0 && <p className="helper-text">No backgrounds are available yet. Upload one above or wait until an ADMIN publishes a system background.</p>}
      </div>
      <p className="helper-text">Inheritance order: panel/card → workspace → application → default theme. Reset removes only the selected scope's override.</p>
    </section>

    {isAdmin && targetUserId && targetSnapshot && <section className="content-card media-admin-assets">
      <p className="eyebrow">ADMIN OVERRIDE</p><h2>{targetUser?.username}'s uploaded media</h2>
      <div className="media-asset-grid">
        {targetSnapshot.assets.map((asset) => assetCard(asset,
          <button className="danger-button" type="button" disabled={busy} onClick={() => void deleteAsset(asset)}>Remove from account</button>
        ))}
        {targetSnapshot.assets.length === 0 && <p className="helper-text">This account has no uploaded media.</p>}
      </div>
      <p className="helper-text">ADMIN can upload a replacement by selecting this account above, choosing the matching image type, and selecting the existing asset in the replacement field.</p>
    </section>}
  </section>;
}
