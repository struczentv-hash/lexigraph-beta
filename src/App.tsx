import { useCallback, useEffect, useState, type FormEvent } from "react";
import PrototypeWorkspace from "./PrototypeWorkspace";
import VocabularyWorkspace from "./VocabularyWorkspace";
import GraphWorkspace from "./GraphWorkspace";
import ImportWorkspace from "./ImportWorkspace";
import HistoryWorkspace from "./HistoryWorkspace";
import { getApiErrorMessage } from "./api-errors";
import AppearanceSettings from "./AppearanceSettings";
import { contrastingTextColor, DEFAULT_APPEARANCE, type AppearancePreferences } from "./appearance";

type Role = "ADMIN" | "USER";
type Account = { id: string; username: string; role: Role; createdAt: string; updatedAt: string };
type Tokens = { accessToken: string; refreshToken: string; tokenType: "Bearer"; expiresIn: number };
type Page = "overview" | "users" | "account" | "appearance" | "prototype" | "workspace" | "graph" | "import" | "history";
const configuredApiBase = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, "") ?? "";
// Relative /api requests are used only in Vite development, where vite.config.ts
// proxies them to the local NestJS server. Production defaults to the Render API,
// so static-asset deployments do not require a platform-specific build variable.
const productionApiBase = "https://lexigraph-beta.onrender.com";
const API = configuredApiBase
  ? `${configuredApiBase}/api`
  : import.meta.env.DEV
    ? "/api"
    : `${productionApiBase}/api`;

function apiUrl(path: string): string {
  return `${API}${path}`;
}

let refreshInFlight: Promise<Tokens> | null = null;

async function rotateRefreshToken(refreshToken: string): Promise<Tokens> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      const response = await fetch(apiUrl("/auth/refresh"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
      });
      if (!response.ok) throw new Error("Your session expired. Please sign in again.");
      return response.json() as Promise<Tokens>;
    })().finally(() => { refreshInFlight = null; });
  }
  return refreshInFlight;
}

async function errorMessage(response: Response): Promise<string> {
  try {
    const data = await response.json() as { message?: string | string[]; error?: string };
    return Array.isArray(data.message) ? data.message.join(" ") : data.message || data.error || `Request failed (${response.status}).`;
  } catch { return `Request failed (${response.status}).`; }
}

export default function App() {
  const [account, setAccount] = useState<Account | null>(null);
  const [tokens, setTokens] = useState<Tokens | null>(null);
  const [page, setPage] = useState<Page>("overview");
  const [appearance, setAppearance] = useState<AppearancePreferences>(DEFAULT_APPEARANCE);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [setupStatus, setSetupStatus] = useState<boolean | null>(null);
  const [setupCheckError, setSetupCheckError] = useState("");
  const [setupUsername, setSetupUsername] = useState("");
  const [setupPassword, setSetupPassword] = useState("");
  const [setupConfirmPassword, setSetupConfirmPassword] = useState("");
  const [setupError, setSetupError] = useState("");
  const [setupBusy, setSetupBusy] = useState(false);
  const [setupSuccess, setSetupSuccess] = useState("");

  const checkSetupStatus = useCallback(async () => {
    setSetupCheckError("");
    try {
      const response = await fetch(apiUrl("/auth/setup-status"));
      if (!response.ok) throw new Error(await errorMessage(response));
      const data = await response.json() as { adminExists: boolean };
      setSetupStatus(data.adminExists);
    } catch (error) {
      setSetupCheckError(getApiErrorMessage(error, "Unable to check initial setup status."));
    }
  }, []);

  useEffect(() => { void checkSetupStatus(); }, [checkSetupStatus]);

  useEffect(() => {
    document.documentElement.dataset.theme = appearance.mode;
    document.documentElement.style.setProperty("--user-accent", appearance.accentColor);
    document.documentElement.style.setProperty("--user-accent-foreground", contrastingTextColor(appearance.accentColor));
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (meta) meta.content = appearance.mode === "light" ? "#f4f6fb" : "#0b1020";
  }, [appearance]);

  const apiRequest = useCallback(async <T,>(path: string, init: RequestInit = {}, auth = tokens, retry = true): Promise<T> => {
    const headers = new Headers(init.headers);
    if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
    if (auth?.accessToken) headers.set("Authorization", `Bearer ${auth.accessToken}`);
    let response = await fetch(apiUrl(path), { ...init, headers });
    if (response.status === 401 && retry && auth?.refreshToken && path !== "/auth/refresh") {
      let next: Tokens;
      try {
        next = await rotateRefreshToken(auth.refreshToken);
      } catch (error) {
        setTokens(null); setAccount(null); setAppearance(DEFAULT_APPEARANCE);
        throw error;
      }
      setTokens(next);
      const retryHeaders = new Headers(init.headers);
      if (init.body && !retryHeaders.has("Content-Type")) retryHeaders.set("Content-Type", "application/json");
      retryHeaders.set("Authorization", `Bearer ${next.accessToken}`);
      response = await fetch(apiUrl(path), { ...init, headers: retryHeaders });
    }
    if (!response.ok) throw new Error(await errorMessage(response));
    return response.status === 204 ? undefined as T : response.json() as Promise<T>;
  }, [tokens]);

  const loadAccounts = useCallback(async (cursor?: string) => {
    const params = new URLSearchParams({ limit: "50" });
    if (cursor) params.set("cursor", cursor);
    return apiRequest<{ items: Account[]; nextCursor: string | null }>(`/users?${params}`);
  }, [apiRequest]);

  async function createInitialAdmin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSetupError("");
    if (setupPassword !== setupConfirmPassword) {
      setSetupError("The passwords do not match.");
      return;
    }
    setSetupBusy(true);
    try {
      const response = await fetch(apiUrl("/auth/bootstrap-admin"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: setupUsername.trim(), password: setupPassword }),
      });
      if (!response.ok) throw new Error(await errorMessage(response));
      setSetupStatus(true);
      setUsername(setupUsername.trim());
      setSetupPassword("");
      setSetupConfirmPassword("");
      setSetupUsername("");
      setSetupSuccess("Your ADMIN account has been created. Sign in to continue.");
    } catch (error) {
      setSetupError(getApiErrorMessage(error, "Unable to create the initial ADMIN account."));
      void checkSetupStatus();
    } finally { setSetupBusy(false); }
  }

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setLoginError("");
    try {
      const response = await fetch(apiUrl("/auth/login"), {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      if (!response.ok) throw new Error(await errorMessage(response));
      const next = await response.json() as Tokens;
      setTokens(next);
      const me = await apiRequest<Account>("/auth/me", {}, next, false);
      let savedAppearance = DEFAULT_APPEARANCE;
      let appearanceLoadWarning = "";
      try {
        savedAppearance = await apiRequest<AppearancePreferences>("/users/me/appearance", {}, next, false);
      } catch {
        appearanceLoadWarning = "We couldn't load your saved appearance preferences. Your saved settings have not been changed. Please refresh and try signing in again.";
      }
      setAppearance(savedAppearance);
      setAccount(me); setPage(me.role === "ADMIN" ? "overview" : "workspace"); setPassword("");
      setNotice(appearanceLoadWarning);
    } catch (error) {
      setTokens(null); setAccount(null); setAppearance(DEFAULT_APPEARANCE);
      setLoginError(getApiErrorMessage(error, "Unable to sign in."));
    } finally { setBusy(false); }
  }

  async function signOut() {
    const current = tokens; setBusy(true);
    try {
      if (current?.refreshToken) await fetch(apiUrl("/auth/logout"), {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: current.refreshToken }),
      });
    } finally {
      setTokens(null); setAccount(null); setAppearance(DEFAULT_APPEARANCE); setPage("overview"); setNotice(""); setBusy(false);
    }
  }

  async function saveAppearance(next: AppearancePreferences) {
    const saved = await apiRequest<AppearancePreferences>("/users/me/appearance", { method: "PATCH", body: JSON.stringify(next) });
    setAppearance(saved);
  }

  if (!account || !tokens) {
    if (setupStatus === null) return <main className="auth-screen"><section className="login-card">
      <a className="brand login-brand" href="/"><span className="brand-mark">L</span><span>Lexigraph</span></a>
      <p className="eyebrow">SYSTEM INITIALIZATION</p><h1>Checking setup…</h1>
      {setupCheckError ? <><p className="form-error" role="alert">{setupCheckError}</p><button className="primary-button login-submit" onClick={() => void checkSetupStatus()}>Retry setup check</button></> : <p className="login-copy">Checking whether the first administrator account has been created.</p>}
    </section><span className="auth-version">LEXIGRAPH · PRIVATE BETA</span></main>;

    if (!setupStatus) return <main className="auth-screen">
      <section className="login-card">
        <a className="brand login-brand" href="/"><span className="brand-mark">L</span><span>Lexigraph</span></a>
        <p className="eyebrow">FIRST-TIME SETUP</p><h1>Create your ADMIN.</h1>
        <p className="login-copy">This system has no administrator yet. Create the one and only ADMIN account to initialize Lexigraph.</p>
        <form className="login-form" onSubmit={createInitialAdmin}>
          <label className="field"><span>Administrator username</span><input autoComplete="username" value={setupUsername} onChange={e => setSetupUsername(e.target.value)} required maxLength={128} placeholder="Choose a username" /></label>
          <label className="field"><span>Password</span><input type="password" autoComplete="new-password" value={setupPassword} onChange={e => setSetupPassword(e.target.value)} required minLength={8} maxLength={128} placeholder="At least 8 characters" /></label>
          <label className="field"><span>Confirm password</span><input type="password" autoComplete="new-password" value={setupConfirmPassword} onChange={e => setSetupConfirmPassword(e.target.value)} required minLength={8} maxLength={128} placeholder="Enter the password again" /></label>
          {setupError && <p className="form-error" role="alert">{setupError}</p>}
          <button className="primary-button login-submit" type="submit" disabled={setupBusy}>{setupBusy ? "Creating account…" : "Create ADMIN account"} <span>→</span></button>
        </form>
        <p className="login-footnote">Only the first ADMIN can be created here. After setup, this page is replaced by the sign-in screen.</p>
      </section><span className="auth-version">LEXIGRAPH · PRIVATE BETA</span>
    </main>;

    return <main className="auth-screen">
      <section className="login-card">
        <a className="brand login-brand" href="/"><span className="brand-mark">L</span><span>Lexigraph</span></a>
        <p className="eyebrow">PERSONAL KNOWLEDGE GRAPH</p><h1>Welcome back.</h1>
        <p className="login-copy">Sign in to access your Lexigraph account.</p>
        {setupSuccess && <p className="notice-banner" role="status">{setupSuccess}</p>}
        <form className="login-form" onSubmit={signIn}>
          <label className="field"><span>Username</span><input autoComplete="username" value={username} onChange={e => setUsername(e.target.value)} required maxLength={128} placeholder="Enter your username" /></label>
          <label className="field"><span>Password</span><input type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required maxLength={128} placeholder="Enter your password" /></label>
          {loginError && <p className="form-error" role="alert">{loginError}</p>}
          <button className="primary-button login-submit" type="submit" disabled={busy}>{busy ? "Signing in…" : "Sign in"} <span>→</span></button>
        </form>
        <p className="login-footnote">Accounts are created by the Lexigraph administrator. There is no public sign-up.</p>
      </section><span className="auth-version">LEXIGRAPH · PRIVATE BETA</span>
    </main>;
  }

  return <main className="admin-shell">
    <aside className="sidebar">
      <a className="brand sidebar-brand" href="/"><span className="brand-mark">L</span><span>Lexigraph</span></a>
      <div className="sidebar-caption">{account.role === "ADMIN" ? "ADMINISTRATION" : "PERSONAL SPACE"}</div>
      <nav className="side-nav" aria-label="Main navigation">
        {account.role === "ADMIN" ? <>
          <button className={page === "overview" ? "nav-item active" : "nav-item"} onClick={() => { setPage("overview"); setNotice(""); }}><span>◫</span> Overview</button>
          <button className={page === "users" ? "nav-item active" : "nav-item"} onClick={() => { setPage("users"); setNotice(""); }}><span>♙</span> User management</button>
        </> : null}
        <button className={page === "workspace" ? "nav-item active" : "nav-item"} onClick={() => { setPage("workspace"); setNotice(""); }}><span>⌘</span> Vocabulary workspace</button>
        <button className={page === "graph" ? "nav-item active" : "nav-item"} onClick={() => { setPage("graph"); setNotice(""); }}><span>⌘</span> Graph workspace</button>
        <button className={page === "import" ? "nav-item active" : "nav-item"} onClick={() => { setPage("import"); setNotice(""); }}><span>⇧</span> Import & AI review</button>\n        <button className={page === "history" ? "nav-item active" : "nav-item"} onClick={() => { setPage("history"); setNotice(""); }}><span>◷</span> Change history</button>
        <button className={page === "prototype" ? "nav-item active" : "nav-item"} onClick={() => setPage("prototype")}><span>✧</span> Import prototype</button>
      </nav>
      <div className="sidebar-bottom">
        <div className="profile-chip"><span className="avatar">{account.username.slice(0,1).toUpperCase()}</span><span className="profile-text"><strong>{account.username}</strong><small>{account.role}</small></span></div>
        <button className={page === "appearance" ? "nav-item active" : "nav-item"} onClick={() => { setPage("appearance"); setNotice(""); }}><span>◐</span> Appearance</button>
        <button className={page === "account" ? "nav-item active" : "nav-item"} onClick={() => { setPage("account"); setNotice(""); }}><span>⚙</span> Account settings</button>
        <button className="nav-item signout" onClick={signOut} disabled={busy}><span>↪</span> Sign out</button>
      </div>
    </aside>
    <section className="workspace-main">
      <header className="workspace-topbar"><div><span className="topbar-kicker">LEXIGRAPH</span><span className="topbar-divider">/</span>{page === "overview" ? "Overview" : page === "users" ? "User management" : page === "account" ? "Account settings" : page === "appearance" ? "Appearance" : page === "prototype" ? "Import prototype" : page === "graph" ? "Graph workspace" : page === "import" ? "Import & AI review" : page === "history" ? "Change history" : "Workspace"}</div><div className="topbar-user"><span className="status-dot" /> Signed in as <strong>{account.username}</strong></div></header>
      <div className="page-content">
        {notice && <p className="notice-banner" role="status">{notice}</p>}
        {page === "overview" && account.role === "ADMIN" && <AdminOverview onUsers={() => setPage("users")} loadAccounts={loadAccounts} />}
        {page === "users" && account.role === "ADMIN" && <UserManagement apiRequest={apiRequest} loadAccounts={loadAccounts} setNotice={setNotice} />}
        {page === "account" && <AccountSettings apiRequest={apiRequest} onPasswordChanged={signOut} />}
        {page === "appearance" && <AppearanceSettings settings={appearance} onPreview={setAppearance} onSave={saveAppearance} />}
        {page === "prototype" && <PrototypeWorkspace />}
        {page === "workspace" && <VocabularyWorkspace apiRequest={apiRequest} />}
        {page === "graph" && <GraphWorkspace apiRequest={apiRequest} />}
        {page === "import" && <ImportWorkspace apiRequest={apiRequest} />}\n        {page === "history" && <HistoryWorkspace apiRequest={apiRequest} isAdmin={account.role === "ADMIN"} />}
      </div>
    </section>
  </main>;
}

function AdminOverview({ onUsers, loadAccounts }: { onUsers: () => void; loadAccounts: () => Promise<{items: Account[]; nextCursor: string | null}> }) {
  const [count, setCount] = useState<number | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { let active = true; loadAccounts().then(data => { if (active) setCount(data.items.length); }).catch(e => { if (active) setError(e.message); }); return () => { active = false; }; }, [loadAccounts]);
  return <>
    <div className="page-heading"><div><p className="eyebrow">ADMIN CONSOLE</p><h1>Overview</h1><p>Manage Lexigraph accounts and access.</p></div><span className="role-tag">ADMINISTRATOR</span></div>
    <div className="stat-grid">
      <article className="stat-card"><span className="stat-label">ACCOUNTS IN FIRST PAGE</span><strong>{count ?? "—"}</strong><small>Up to 50 accounts shown</small></article>
      <article className="stat-card"><span className="stat-label">ADMIN ACCOUNTS</span><strong>1</strong><small>Single-ADMIN invariant enforced</small></article>
      <article className="stat-card"><span className="stat-label">ACCOUNT CREATION</span><strong>USER</strong><small>Only regular accounts can be created</small></article>
    </div>
    <section className="content-card quick-card"><div><p className="eyebrow">ACCOUNT OPERATIONS</p><h2>User management</h2><p>Create accounts, review details, and reset USER passwords.</p>{error && <p className="form-error">{error}</p>}</div><button className="primary-button" onClick={onUsers}>Open user management <span>→</span></button></section>
  </>;
}

function UserManagement({ apiRequest, loadAccounts, setNotice }: {
  apiRequest: <T,>(path: string, init?: RequestInit) => Promise<T>;
  loadAccounts: (cursor?: string) => Promise<{items: Account[]; nextCursor: string | null}>;
  setNotice: (message: string) => void;
}) {
  const [users, setUsers] = useState<Account[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [creating, setCreating] = useState(false);
  const [resetId, setResetId] = useState("");
  const [resetPassword, setResetPassword] = useState("");
  const [detail, setDetail] = useState<Account | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true); setError("");
    try { const data = await loadAccounts(); setUsers(data.items); setNextCursor(data.nextCursor); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to load accounts."); }
    finally { setLoading(false); }
  }, [loadAccounts]);
  useEffect(() => { void refresh(); }, [refresh]);

  async function createUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setCreating(true); setError("");
    try {
      await apiRequest<Account>("/users", { method: "POST", body: JSON.stringify({ username: username.trim(), password }) });
      setUsername(""); setPassword(""); setNotice("USER account created successfully."); await refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to create account."); }
    finally { setCreating(false); }
  }
  async function loadMore() {
    if (!nextCursor) return;
    try { const data = await loadAccounts(nextCursor); setUsers(current => [...current, ...data.items]); setNextCursor(data.nextCursor); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to load more accounts."); }
  }
  async function showDetails(id: string) {
    try { setDetail(await apiRequest<Account>(`/users/${id}`)); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to load account."); }
  }
  async function resetUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await apiRequest<{success: true}>(`/users/${resetId}/password`, { method: "PATCH", body: JSON.stringify({ newPassword: resetPassword }) });
      setResetId(""); setResetPassword(""); setNotice("Password reset. All active sessions for that USER have been revoked.");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to reset password."); }
  }

  return <>
    <div className="page-heading"><div><p className="eyebrow">ADMIN CONSOLE</p><h1>User management</h1><p>Create and manage regular USER accounts. ADMIN privileges cannot be assigned here.</p></div><span className="role-tag">ADMIN ONLY</span></div>
    <div className="management-grid">
      <section className="content-card create-card"><p className="eyebrow">NEW ACCOUNT</p><h2>Create a USER</h2><form className="stack-form" onSubmit={createUser}>
        <label className="field"><span>Username</span><input value={username} onChange={e => setUsername(e.target.value)} required maxLength={128} placeholder="Choose a username" /></label>
        <label className="field"><span>Initial password</span><input type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={8} maxLength={128} placeholder="8–128 characters" /></label>
        <p className="helper-text">Usernames are case-sensitive. Passwords may contain spaces.</p>
        <button className="primary-button" type="submit" disabled={creating}>{creating ? "Creating…" : "Create USER account"} <span>→</span></button>
      </form></section>
      <section className="content-card account-list-card"><div className="card-title-row"><div><p className="eyebrow">DIRECTORY</p><h2>Accounts</h2></div><button className="quiet-button" onClick={() => void refresh()}>Refresh</button></div>
        {error && <p className="form-error" role="alert">{error}</p>}
        {loading ? <p className="helper-text">Loading accounts…</p> : users.length === 0 ? <p className="helper-text">No accounts found.</p> : <div className="table-wrap"><table className="account-table"><thead><tr><th>Username</th><th>Role</th><th>Created</th><th>Actions</th></tr></thead><tbody>{users.map(user => <tr key={user.id}><td><strong>{user.username}</strong></td><td><span className={user.role === "ADMIN" ? "role-pill admin-pill" : "role-pill"}>{user.role}</span></td><td>{new Date(user.createdAt).toLocaleDateString()}</td><td><div className="table-actions"><button onClick={() => void showDetails(user.id)}>Details</button>{user.role === "USER" && <button onClick={() => { setResetId(user.id); setResetPassword(""); }}>Reset password</button>}</div></td></tr>)}</tbody></table></div>}
        {nextCursor && <button className="quiet-button load-more" onClick={() => void loadMore()}>Load more accounts</button>}
      </section>
    </div>
    {detail && <section className="content-card detail-card"><div className="card-title-row"><div><p className="eyebrow">ACCOUNT DETAILS</p><h2>{detail.username}</h2></div><button className="quiet-button" onClick={() => setDetail(null)}>Close</button></div><div className="detail-grid"><span>Role<strong>{detail.role}</strong></span><span>Created<strong>{new Date(detail.createdAt).toLocaleString()}</strong></span><span>Last updated<strong>{new Date(detail.updatedAt).toLocaleString()}</strong></span><span>Account ID<strong className="mono">{detail.id}</strong></span></div></section>}
    {resetId && <section className="content-card reset-card"><div className="card-title-row"><div><p className="eyebrow">SECURITY</p><h2>Reset USER password</h2></div><button className="quiet-button" onClick={() => setResetId("")}>Cancel</button></div><form className="reset-form" onSubmit={resetUser}><label className="field"><span>New password</span><input type="password" value={resetPassword} onChange={e => setResetPassword(e.target.value)} required minLength={8} maxLength={128} /></label><button className="primary-button" type="submit">Confirm reset</button></form><p className="helper-text">This immediately revokes all active sessions for the selected account.</p></section>}
  </>;
}

function AccountSettings({ apiRequest, onPasswordChanged }: { apiRequest: <T,>(path: string, init?: RequestInit) => Promise<T>; onPasswordChanged: () => Promise<void> }) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    if (newPassword !== confirmPassword) { setError("The new passwords do not match."); return; }
    setSaving(true);
    try {
      await apiRequest<{success: true}>("/auth/me/password", { method: "PATCH", body: JSON.stringify({ currentPassword, newPassword }) });
      await onPasswordChanged();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to change password."); }
    finally { setSaving(false); }
  }
  return <><div className="page-heading"><div><p className="eyebrow">SECURITY</p><h1>Account settings</h1><p>Update your password and protect your account.</p></div></div><section className="content-card password-card"><p className="eyebrow">PASSWORD</p><h2>Change password</h2><form className="stack-form" onSubmit={submit}><label className="field"><span>Current password</span><input type="password" autoComplete="current-password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} required maxLength={128} /></label><label className="field"><span>New password</span><input type="password" autoComplete="new-password" value={newPassword} onChange={e => setNewPassword(e.target.value)} required minLength={8} maxLength={128} /></label><label className="field"><span>Confirm new password</span><input type="password" autoComplete="new-password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required minLength={8} maxLength={128} /></label>{error && <p className="form-error">{error}</p>}<button className="primary-button" type="submit" disabled={saving}>{saving ? "Updating…" : "Update password"}</button></form><p className="helper-text">Passwords must contain 8–128 characters. Spaces are allowed. Changing your password signs out all active sessions.</p></section></>;
}

