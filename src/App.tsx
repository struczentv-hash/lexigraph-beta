import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import GraphWorkspace from "./GraphWorkspace";
import HistoryWorkspace from "./HistoryWorkspace";
import AddVocabularyWorkspace from "./AddVocabularyWorkspace";
import { getApiErrorMessage } from "./api-errors";
import AppearanceSettings from "./AppearanceSettings";
import MediaWorkspace from "./MediaWorkspace";
import WorkspaceManager from "./WorkspaceManager";
import VocabularyWorkspace from "./VocabularyWorkspace";
import { getPrimaryNavigation, isPrimaryNavigationActive, type NavigationPage } from "./navigation";
import TsvImportWorkspace from "./TsvImportWorkspace";
import VocabularyPackWorkspace from "./VocabularyPackWorkspace";
import { clearMediaObjectUrlCache, getMediaObjectUrl, getMediaObjectUrls } from "./media-image-cache";
import { contrastingTextColor, DEFAULT_APPEARANCE, type AppearancePreferences } from "./appearance";
import AdminDiagnosticEntry from "./AdminDiagnosticEntry";
import AdminCustomConfiguration from "./AdminCustomConfiguration";
import BuildingModeWorkspace from "./BuildingModeWorkspaceV2";
import PublishedPage, { type PublishedContent, type PublishedPageContext } from "./PublishedPage";
import { createApplicationPageAdapter, createPublishedBuildingPageAdapter, type ApplicationPageKey } from "./application-page-adapters";

type Role = "ADMIN" | "USER";
type Account = { id: string; username: string; role: Role; createdAt: string; updatedAt: string; avatarMediaAsset?: { id: string; version: number } | null };
type RecoveryRequest = { id: string; userId: string; username: string; reason: string; createdAt: string; expiresAt: string };
type Tokens = { accessToken: string; refreshToken: string; tokenType: "Bearer"; expiresIn: number };
type Page = NavigationPage;
type WorkspaceOption = { id: string; name: string; isDefault: boolean; _count?: { wordProfiles: number } };
type NavigationTrigger = { id: string; label: string; pageId: string; position: number; page: { title: string; slug: string; activeVersionNumber: number } };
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
    const data = await response.json() as { message?: string | string[]; error?: string; componentId?: string; property?: string };
    const message = Array.isArray(data.message) ? data.message.join(" ") : data.message || data.error || `Request failed (${response.status}).`;
    const location = data.componentId ? ` Component ${data.componentId}${data.property ? ` · Property ${data.property}` : ""}.` : "";
    return message + location;
  } catch { return `Request failed (${response.status}).`; }
}

export default function App() {
  const [account, setAccount] = useState<Account | null>(null);
  const [showHiddenUi, setShowHiddenUi] = useState(false);
  const [pageEditDiagnostic, setPageEditDiagnostic] = useState("");
  const [publishedContent, setPublishedContent] = useState<{ content: PublishedContent; page: PublishedPageContext } | null>(null);
  const [publishedRouteState, setPublishedRouteState] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [navigationTriggers, setNavigationTriggers] = useState<NavigationTrigger[]>([]);
  const [customPage, setCustomPage] = useState<{ pageId: string; title: string; slug: string; content: PublishedContent; editEligible: boolean; editDiagnostic: string } | null>(null);
  const [applicationPage, setApplicationPage] = useState<{ key: ApplicationPageKey; pageId: string; accountId: string; content: PublishedContent; page: PublishedPageContext } | null>(null);
  const [applicationPageState, setApplicationPageState] = useState<"idle" | "loading" | "ready" | "unbound" | "error">("idle");
  const [applicationPageError, setApplicationPageError] = useState("");
  const [customPageLoading, setCustomPageLoading] = useState(false);
  const [customPageError, setCustomPageError] = useState("");
  const [tokens, setTokens] = useState<Tokens | null>(null);
  const [page, setPage] = useState<Page>(window.location.pathname.startsWith("/admin/custom-configuration/building-mode") ? "building-mode" : window.location.pathname.startsWith("/admin/custom-configuration/edit-mode") ? "custom-configuration-edit-mode" : "vocabulary");
  const [workspaces, setWorkspaces] = useState<WorkspaceOption[]>([]);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState("");
  const [appearance, setAppearance] = useState<AppearancePreferences>(DEFAULT_APPEARANCE);
  const [avatarImageUrl, setAvatarImageUrl] = useState("");
  const [avatarInitial, setAvatarInitial] = useState("");
  const [mediaRefreshVersion, setMediaRefreshVersion] = useState(0);
  const [addWorkspaceMode, setAddWorkspaceMode] = useState<"manual" | "ai">("manual");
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
      if (!response.ok) { const requestError = new Error(await errorMessage(response)); Object.assign(requestError, { status: response.status }); throw requestError; }
      const data = await response.json() as { adminExists: boolean };
      setSetupStatus(data.adminExists);
    } catch (error) {
      setSetupCheckError(getApiErrorMessage(error, "Unable to check initial setup status."));
    }
  }, []);

  useEffect(() => { void checkSetupStatus(); }, [checkSetupStatus]);

  useEffect(() => {
    const match = window.location.pathname.match(/^\/p\/([a-z0-9-]+)\/?$/i);
    if (!match) return;
    let active = true;
    setPublishedRouteState("loading");
    void fetch(apiUrl(`/building/public/${encodeURIComponent(match[1])}`))
      .then(async response => {
        if (!response.ok) throw new Error("This Page is unavailable or has not been published.");
        return response.json() as Promise<{ content: PublishedContent; page: PublishedPageContext }>;
      })
      .then(result => { if (active) { setPublishedContent({ content: result.content, page: result.page }); setPublishedRouteState("ready"); } })
      .catch(() => { if (active) setPublishedRouteState("error"); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const onPopState = () => {
      if (page === "building-mode" && !window.location.pathname.startsWith("/admin/custom-configuration/building-mode")) {
        const path = window.location.pathname;
        if (path === "/vocabulary") setPage("vocabulary");
        else if (path === "/graph") setPage("graph");
        else setPage("custom-configuration");
        setCustomPage(null);
        setNotice("");
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [page]);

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
    if (!response.ok) { const requestError = new Error(await errorMessage(response)); Object.assign(requestError, { status: response.status }); throw requestError; }
    return response.status === 204 ? undefined as T : response.json() as Promise<T>;
  }, [tokens]);


  const applicationPageRequestRef = useRef(apiRequest);
  applicationPageRequestRef.current = apiRequest;

  useEffect(() => {
    const key: ApplicationPageKey | null = page === "vocabulary" ? "VOCABULARY" : page === "graph" ? "GRAPH" : null;
    if (!key || !account || !tokens || customPage) {
      if (!key || !account || !tokens) { setApplicationPage(null); setApplicationPageState("idle"); setApplicationPageError(""); }
      return;
    }
    if (applicationPage?.key === key && applicationPage.accountId === account.id) {
      setApplicationPageState("ready");
      setApplicationPageError("");
      return;
    }
    let active = true;
    setApplicationPageState("loading");
    setApplicationPageError("");
    const adapter = createApplicationPageAdapter(key);
    void applicationPageRequestRef.current<{ key: ApplicationPageKey; pageId: string; content: PublishedContent; page: PublishedPageContext }>(adapter.contentEndpoint)
      .then(result => { if (active) { setApplicationPage({ ...result, accountId: account.id }); setApplicationPageState("ready"); setApplicationPageError(""); } })
      .catch(error => {
        if (!active) return;
        const status = error && typeof error === "object" && "status" in error ? Number(error.status) : null;
        if (status === 404) { setApplicationPage(null); setApplicationPageState("unbound"); setApplicationPageError(""); }
        else { setApplicationPageState("error"); setApplicationPageError(getApiErrorMessage(error, "Unable to load the bound Application Page.")); }
      });
    return () => { active = false; };
  }, [account?.id, page, customPage, applicationPage?.key, applicationPage?.accountId]);
  const openNavigationTrigger = useCallback(async (trigger: NavigationTrigger) => {
    setCustomPage(null);
    setCustomPageError("");
    setCustomPageLoading(true);
    try {
      const result = await apiRequest<{ content: PublishedContent }>(`/building/public/${encodeURIComponent(trigger.page.slug)}`);
      let editEligible = false;
      let editDiagnostic = "";
      if (account?.role === "ADMIN") {
        try {
          await apiRequest(`/building/pages/${encodeURIComponent(trigger.pageId)}/edit-mode`);
          editEligible = true;
        } catch (error) {
          editDiagnostic = getApiErrorMessage(error, "Eligibility could not be verified. Open Drafts & Pages to inspect this Page.");
        }
      }
      setCustomPage({ pageId: trigger.pageId, title: trigger.page.title, slug: trigger.page.slug, content: result.content, editEligible, editDiagnostic });
      setNotice("");
    } catch (error) {
      setCustomPageError(getApiErrorMessage(error, "Unable to open this Page."));
    } finally {
      setCustomPageLoading(false);
    }
  }, [apiRequest, account?.role]);

  const openDraftsAndPages = useCallback(() => {
    const target = "/admin/custom-configuration/building-mode/drafts";
    window.history.pushState({ buildingMode: true, destination: "drafts" }, "", target);
    setCustomPage(null);
    setCustomPageError("");
    setPage("building-mode");
    setNotice("");
  }, []);

  const openExistingPageForEdit = useCallback(async (pageId: string) => {
    setCustomPageLoading(true);
    setCustomPageError("");
    try {
      const adapter = createPublishedBuildingPageAdapter(pageId);
      const resolved = await apiRequest<{ pageId: string; draftId: string; revision: number }>(adapter.editModeEndpoint);
      const target = adapter.editorPath(resolved.pageId);
      window.history.pushState({ buildingMode: true, destination: "edit", pageId: resolved.pageId }, "", target);
      setCustomPage(null);
      setPage("building-mode");
      setNotice("");
    } catch (error) {
      setPageEditDiagnostic(getApiErrorMessage(error, "This Page cannot be opened in Edit Mode."));
    } finally {
      setCustomPageLoading(false);
    }
  }, [apiRequest]);


  const openApplicationPageForEdit = useCallback(async (key: ApplicationPageKey, expectedPageId: string) => {
    // Keep the current application workspace mounted while the authenticated resolver
    // retries after an access-token refresh. Navigation replaces it only after resolution.
    setCustomPageError("");
    try {
      const adapter = createApplicationPageAdapter(key, expectedPageId);
      const resolved = await apiRequest<{ pageId: string; draftId: string; revision: number }>(adapter.editModeEndpoint);
      const target = adapter.editorPath(resolved.pageId);
      window.history.pushState({ buildingMode: true, destination: "edit", pageId: resolved.pageId, applicationPageKey: key }, "", target);
      setCustomPage(null);
      setPage("building-mode");
      setNotice("");
    } catch (error) {
      setPageEditDiagnostic(getApiErrorMessage(error, "This application Page cannot be opened in Edit Mode."));
    } finally { setCustomPageLoading(false); }
  }, [apiRequest]);
  const openCurrentPageForEdit = useCallback(() => {
    setPageEditDiagnostic("");
    if (page === "vocabulary" && applicationPage?.key === "VOCABULARY") {
      void openApplicationPageForEdit("VOCABULARY", applicationPage.pageId);
      return;
    }
    if (page === "graph" && applicationPage?.key === "GRAPH") {
      void openApplicationPageForEdit("GRAPH", applicationPage.pageId);
      return;
    }
    const label = page === "vocabulary" ? "Vocabulary" : page === "graph" ? "Graph" : page;
    setPageEditDiagnostic(`${label} does not currently have a compatible structured Page asset and existing Draft. No content was changed and no Draft was created.`);
  }, [page, applicationPage, openApplicationPageForEdit]);

  useEffect(() => {
    let active = true;
    if (!account || !tokens) {
      setNavigationTriggers([]);
      setCustomPage(null);
      setCustomPageError("");
      return () => { active = false; };
    }
    void apiRequest<NavigationTrigger[]>("/building/public/navigation-triggers")
      .then(rows => { if (active) setNavigationTriggers(rows); })
      .catch(error => { if (active) setNotice(getApiErrorMessage(error, "Unable to load Navigation.")); });
    return () => { active = false; };
  }, [account?.id, tokens?.accessToken, apiRequest]);

  const refreshWorkspaces = useCallback(async (preferredId?: string) => {
    const rows = await apiRequest<WorkspaceOption[]>("/workspaces");
    setWorkspaces(rows);
    setActiveWorkspaceId(current => preferredId && rows.some(row => row.id === preferredId)
      ? preferredId
      : current && rows.some(row => row.id === current)
        ? current
        : rows.find(row => row.isDefault)?.id ?? rows[0]?.id ?? "");
  }, [apiRequest]);

  useEffect(() => {
  if (!account || !tokens) {
      setWorkspaces([]);
      setActiveWorkspaceId("");
      return;
    }
    void refreshWorkspaces().catch(error => setNotice(getApiErrorMessage(error, "Unable to load your Workspaces.")));
  }, [account?.id, tokens?.accessToken, refreshWorkspaces]);

  useEffect(() => {
    clearMediaObjectUrlCache();
  }, [account?.id]);

  const refreshSidebarAvatar = useCallback(async () => {
    if (!account) return;
    try {
      const media = await apiRequest<{
        avatar: { id: string; version: number } | null;
        avatarInitial: string;
      }>("/media/me");
      setAvatarInitial(media.avatarInitial || account.username.slice(0, 1).toUpperCase());
      if (!media.avatar) {
        setAvatarImageUrl("");
        return;
      }
      const url = await getMediaObjectUrl(apiRequest, media.avatar);
      setAvatarImageUrl(url);
    } catch {
      // Media storage may be disabled during rollout; initials remain a safe fallback.
      setAvatarImageUrl("");
      setAvatarInitial(account.username.slice(0, 1).toUpperCase());
    }
  }, [apiRequest, account]);

  const handleMediaUpdated = useCallback(() => {
    setMediaRefreshVersion((version) => version + 1);
    void refreshSidebarAvatar();
  }, [refreshSidebarAvatar]);

  useEffect(() => {
    if (!account || !tokens) {
      setAvatarImageUrl("");
      setAvatarInitial("");
      return;
    }
    void refreshSidebarAvatar();
  }, [account, tokens, refreshSidebarAvatar]);

  useEffect(() => {
    let active = true;
    const style = document.documentElement.style;
    const resetLayer = (prefix: "workspace" | "panel" | "card") => {
      style.setProperty(`--media-${prefix}-image`, "none");
      style.setProperty(`--media-${prefix}-fit`, "cover");
      style.setProperty(`--media-${prefix}-position`, "center");
      style.setProperty(`--media-${prefix}-opacity`, "1");
      style.setProperty(`--media-${prefix}-blur`, "0px");
      style.setProperty(`--media-${prefix}-overlay`, "transparent");
    };
    if (!account || !tokens) {
      resetLayer("workspace");
      resetLayer("panel");
      resetLayer("card");
      return () => { active = false; };
    }
    const applyLayer = (
      prefix: "workspace" | "panel" | "card",
      url: string,
      settings: {
        fit?: "cover" | "contain";
        position?: "center" | "top" | "bottom" | "left" | "right";
        opacity?: number;
        blur?: number;
        overlayColor?: string | null;
      } | null,
    ) => {
      style.setProperty(`--media-${prefix}-image`, `url(${JSON.stringify(url)})`);
      style.setProperty(`--media-${prefix}-fit`, settings?.fit ?? "cover");
      style.setProperty(`--media-${prefix}-position`, settings?.position ?? "center");
      style.setProperty(`--media-${prefix}-opacity`, String(settings?.opacity ?? 1));
      style.setProperty(`--media-${prefix}-blur`, `${settings?.blur ?? 0}px`);
      style.setProperty(`--media-${prefix}-overlay`, settings?.overlayColor ?? "transparent");
    };
    const applyBackground = async () => {
      try {
        const media = await apiRequest<{
          preferences: Array<{
            scope: "APPLICATION" | "WORKSPACE" | "PANEL";
            scopeKey: string;
            mediaAsset: { id: string; version: number };
            settings: {
              fit?: "cover" | "contain";
              position?: "center" | "top" | "bottom" | "left" | "right";
              opacity?: number;
              blur?: number;
              overlayColor?: string | null;
            } | null;
          }>;
        }>("/media/me");
        const workspaceKey = page === "graph"
          ? "GRAPH"
          : page === "add"
            ? addWorkspaceMode === "ai" ? "IMPORT" : "VOCABULARY"
            : null;
        const panel = media.preferences.find((item) => item.scope === "PANEL" && item.scopeKey === "page-content");
        const card = media.preferences.find((item) => item.scope === "PANEL" && item.scopeKey === "content-card");
        const workspace = workspaceKey
          ? media.preferences.find((item) => item.scope === "WORKSPACE" && item.scopeKey === workspaceKey)
          : undefined;
        const application = media.preferences.find((item) => item.scope === "APPLICATION");
        const selected = workspace ?? application;
        const [workspaceResult, panelResult, cardResult] = await getMediaObjectUrls(apiRequest, [
          selected?.mediaAsset ?? null,
          panel?.mediaAsset ?? null,
          card?.mediaAsset ?? null,
        ]);
        if (!active) return;

        // A rejected layer keeps its previous image; successful layers still
        // apply independently and an absent preference resets only its own layer.
        if (workspaceResult.status === "fulfilled") {
          if (selected && workspaceResult.value) applyLayer("workspace", workspaceResult.value, selected.settings);
          else resetLayer("workspace");
        }
        if (panelResult.status === "fulfilled") {
          if (panel && panelResult.value) applyLayer("panel", panelResult.value, panel.settings);
          else resetLayer("panel");
        }
        if (cardResult.status === "fulfilled") {
          if (card && cardResult.value) applyLayer("card", cardResult.value, card.settings);
          else resetLayer("card");
        }
      } catch {
        // Keep the last successfully rendered layers; never flash to an empty background.
      }
    };
    void applyBackground();
    return () => { active = false; };
  }, [account, tokens, page, apiRequest, mediaRefreshVersion, addWorkspaceMode]);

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
      setAccount(me); setShowHiddenUi(false); setPage(window.location.pathname.startsWith("/admin/custom-configuration/building-mode") ? "building-mode" : window.location.pathname.startsWith("/admin/custom-configuration/edit-mode") ? "custom-configuration-edit-mode" : "vocabulary"); setPassword("");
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
      setTokens(null); setAccount(null); setShowHiddenUi(false); setAppearance(DEFAULT_APPEARANCE); setAvatarImageUrl(""); setAvatarInitial(""); setWorkspaces([]); setActiveWorkspaceId(""); setPage("vocabulary"); setNotice(""); setBusy(false);
    }
  }

  async function saveAppearance(next: AppearancePreferences) {
    const saved = await apiRequest<AppearancePreferences>("/users/me/appearance", { method: "PATCH", body: JSON.stringify(next) });
    setAppearance(saved);
  }

  if (publishedRouteState === "loading") return <main className="auth-screen"><section className="login-card"><h1>Loading Page…</h1></section></main>;
  if (publishedRouteState === "error") return <main className="auth-screen"><section className="login-card"><h1>Page unavailable</h1><p>This Page is not published or is not publicly exposed.</p></section></main>;
  if (publishedContent) return <PublishedPage content={publishedContent.content} page={publishedContent.page} />;

  if (!account || !tokens) {
    if (setupStatus === null) return <main className="auth-screen auth-layout"><aside className="auth-story" aria-label="About Lexigraph">
        <div className="auth-story-brand"><span className="brand-mark">L</span><span>LEXIGRAPH</span></div>
        <div className="auth-story-content">
          <p className="eyebrow">YOUR PERSONAL KNOWLEDGE SPACE</p>
          <h2>Build connections between the words you know.</h2>
          <p>Organize vocabulary, explore meanings, and see how ideas relate — in one private workspace.</p>
          <div className="auth-story-points"><span><i>01</i> A structured vocabulary library</span><span><i>02</i> Meaning and wordform relationships</span><span><i>03</i> A knowledge graph that grows with you</span></div>
        </div>
        <span className="auth-story-foot">PRIVATE BETA · PERSONAL KNOWLEDGE GRAPH</span>
      </aside><section className="login-card auth-card">
      <a className="brand login-brand" href="/"><span className="brand-mark">L</span><span>Lexigraph</span></a>
      <p className="eyebrow">SYSTEM INITIALIZATION</p><h1>Checking setup…</h1>
      {setupCheckError ? <><p className="form-error" role="alert">{setupCheckError}</p><button className="primary-button login-submit" onClick={() => void checkSetupStatus()}>Retry setup check</button></> : <p className="login-copy">Checking whether the first administrator account has been created.</p>}
    </section><span className="auth-version">LEXIGRAPH · PRIVATE BETA</span></main>;

    if (!setupStatus) return <main className="auth-screen auth-layout">
      <aside className="auth-story" aria-label="About Lexigraph">
        <div className="auth-story-brand"><span className="brand-mark">L</span><span>LEXIGRAPH</span></div>
        <div className="auth-story-content">
          <p className="eyebrow">YOUR PERSONAL KNOWLEDGE SPACE</p>
          <h2>Build connections between the words you know.</h2>
          <p>Organize vocabulary, explore meanings, and see how ideas relate — in one private workspace.</p>
          <div className="auth-story-points"><span><i>01</i> A structured vocabulary library</span><span><i>02</i> Meaning and wordform relationships</span><span><i>03</i> A knowledge graph that grows with you</span></div>
        </div>
        <span className="auth-story-foot">PRIVATE BETA · PERSONAL KNOWLEDGE GRAPH</span>
      </aside>
      <section className="login-card auth-card">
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

    return <main className="auth-screen auth-layout">
      <aside className="auth-story" aria-label="About Lexigraph">
        <div className="auth-story-brand"><span className="brand-mark">L</span><span>LEXIGRAPH</span></div>
        <div className="auth-story-content">
          <p className="eyebrow">YOUR PERSONAL KNOWLEDGE SPACE</p>
          <h2>Build connections between the words you know.</h2>
          <p>Organize vocabulary, explore meanings, and see how ideas relate — in one private workspace.</p>
          <div className="auth-story-points"><span><i>01</i> A structured vocabulary library</span><span><i>02</i> Meaning and wordform relationships</span><span><i>03</i> A knowledge graph that grows with you</span></div>
        </div>
        <span className="auth-story-foot">PRIVATE BETA · PERSONAL KNOWLEDGE GRAPH</span>
      </aside>
      <section className="login-card auth-card">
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
      <AdminDiagnosticEntry apiBase={API} />
    </main>;
  }

  return <main className="admin-shell">
    <aside className="sidebar">
      <a className="brand sidebar-brand" href="/"><span className="brand-mark">L</span><span>Lexigraph</span></a>
      <div className="sidebar-caption">YOUR KNOWLEDGE SPACE</div>
      <nav className="side-nav" aria-label="Main navigation">
        {getPrimaryNavigation(account.role).map(item => {
          const active = isPrimaryNavigationActive(item, page);
          return <div className="nav-group" key={item.id}>
            <button type="button" className={active ? "nav-item nav-primary active" : "nav-item nav-primary"} aria-current={page === item.landingPage ? "page" : undefined} aria-expanded={item.children.length > 0 ? active : undefined} onClick={() => { setCustomPage(null); setCustomPageError(""); setPageEditDiagnostic(""); setPage(item.landingPage); setNotice(""); }}>
              <span aria-hidden="true">{item.icon}</span><span className="nav-label">{item.label}</span>
              {item.children.length > 0 && <span className="nav-chevron" aria-hidden="true">{active ? "⌄" : "›"}</span>}
            </button>
            {active && item.children.length > 0 && <div className="nav-subnav" aria-label={item.label + " pages"}>
              {item.children.map(child => { const childActive = page === child.page || (child.page === "custom-configuration" && page === "custom-configuration-preview-pin"); return <button type="button" key={child.page} className={childActive ? "nav-subitem active" : "nav-subitem"} aria-current={childActive ? "page" : undefined} onClick={() => { setCustomPage(null); setCustomPageError(""); setPageEditDiagnostic(""); setPage(child.page); setNotice(""); }}>{child.label}</button>; })}
            </div>}
          </div>;
        })}
        {navigationTriggers.map(trigger => <div className="nav-group" key={trigger.id}>
          <button type="button" className={customPage?.slug === trigger.page.slug ? "nav-item nav-primary active" : "nav-item nav-primary"} aria-current={customPage?.slug === trigger.page.slug ? "page" : undefined} onClick={() => void openNavigationTrigger(trigger)}>
            <span aria-hidden="true">↗</span><span className="nav-label">{trigger.label}</span>
          </button>
        </div>)}
      </nav>
      <div className="sidebar-bottom">
        <div className="profile-chip"><span className="avatar">{avatarImageUrl ? <img src={avatarImageUrl} alt="" /> : (avatarInitial || account.username.slice(0,1).toUpperCase())}</span><span className="profile-text"><strong>{account.username}</strong><small>{account.role}</small></span></div>
        <button type="button" className="signout-control" onClick={signOut} disabled={busy}><span aria-hidden="true">↪</span> Sign out</button>
      </div>
    </aside>
    <section className="workspace-main">
      <header className="workspace-topbar"><div className="topbar-location"><span className="topbar-kicker">LEXIGRAPH</span><span className="topbar-divider">/</span><span>{customPage?.title ?? (page === "overview" ? "Admin overview" : page === "users" ? "User management" : page === "custom-configuration-preview-pin" ? "Preview Button and PIN" : page === "custom-configuration-edit-mode" ? "Edit Mode" : page === "custom-configuration" ? "Custom Configuration" : page === "building-mode" ? "Building Mode" : page === "account" ? "Account settings" : page === "appearance" ? "Appearance" : page === "media" ? "Profile & Media" : page === "graph" ? "Graph workspace" : page === "vocabulary" ? "Vocabulary" : page === "add" ? "Add vocabulary" : page === "history" ? "Change history" : page === "workspaces" ? "Workspaces" : page === "tsv-import" ? "TSV import" : page === "packs" ? "Vocabulary Packs" : "Workspace")}</span></div><div className="topbar-user">{workspaces.length > 0 && <><label className="topbar-workspace-switcher"><span>Workspace</span><select aria-label="Active Workspace" value={activeWorkspaceId} onChange={event => setActiveWorkspaceId(event.target.value)}>{workspaces.map(item => <option key={item.id} value={item.id}>{item.name}{item.isDefault ? " · Default" : ""}</option>)}</select></label><button type="button" className="workspace-manage-link" onClick={() => { setCustomPage(null); setCustomPageError(""); setPage("workspaces"); setNotice(""); }}>Manage</button></>}<span className="status-dot" /> <span className="topbar-signed-in">Signed in as</span><strong>{account.username}</strong></div></header>
      <div className="page-content" data-media-panel="page-content">
        {notice && <p className="notice-banner" role="status">{notice}</p>}
        {pageEditDiagnostic && <section className="content-card" role="status" aria-label="Edit Mode diagnostic"><strong>Edit is unavailable for this Page.</strong><p>{pageEditDiagnostic}</p></section>}
        {!customPage && showHiddenUi && account.role === "ADMIN" && !(page === "vocabulary" && applicationPage?.key === "VOCABULARY") && !(page === "graph" && applicationPage?.key === "GRAPH") && page !== "custom-configuration-edit-mode" && <div className="page-edit-entry-point"><button type="button" className="quiet-button" onClick={openCurrentPageForEdit}>Edit</button></div>}
        {customPageLoading && <section className="content-card"><p role="status">Opening Page…</p></section>}
        {customPageError && <section className="content-card"><p className="form-error" role="alert">{customPageError}</p></section>}
        {customPage && <PublishedPage
          content={customPage.content}
          page={{ title: customPage.title, slug: customPage.slug }}
          showEditEntryPoint={showHiddenUi}
          onEditPage={showHiddenUi && account.role === "ADMIN" ? () => { setPageEditDiagnostic(""); void openExistingPageForEdit(customPage.pageId); } : undefined}
          editDiagnostic={showHiddenUi && account.role === "ADMIN" ? customPage.editDiagnostic : undefined}
          onOpenDrafts={showHiddenUi && account.role === "ADMIN" && customPage.editDiagnostic ? openDraftsAndPages : undefined}
        />}
        {!customPage && !customPageLoading && !customPageError && page === "vocabulary" && applicationPageState === "loading" && !applicationPage && <section className="content-card"><p role="status">Loading Vocabulary Page…</p></section>}
        {!customPage && !customPageLoading && !customPageError && page === "vocabulary" && applicationPageState === "error" && <section className="content-card"><p className="form-error" role="alert">{applicationPageError}</p></section>}
        {!customPage && !customPageLoading && !customPageError && page === "vocabulary" && applicationPage?.key === "VOCABULARY" && applicationPage.accountId === account.id && <PublishedPage content={applicationPage.content} page={applicationPage.page} embedded showEditEntryPoint={showHiddenUi} onEditPage={showHiddenUi && account.role === "ADMIN" ? () => { void openApplicationPageForEdit("VOCABULARY", applicationPage.pageId); } : undefined} renderApplicationRegion={key => key === "VOCABULARY" ? activeWorkspaceId ? <VocabularyWorkspace apiRequest={apiRequest} workspaceId={activeWorkspaceId} /> : <p role="status">Vocabulary workspace is loading.</p> : null} />}
        {!customPage && !customPageLoading && !customPageError && page === "vocabulary" && activeWorkspaceId && applicationPageState === "unbound" && showHiddenUi && account.role === "ADMIN" && <section className="content-card"><strong>Vocabulary adapter is not configured.</strong><p className="building-muted">Bind an existing Published Page containing one matching ApplicationRegion to make this destination editable.</p><button type="button" onClick={openDraftsAndPages}>Configure Application Page Adapter</button></section>}
        {!customPage && !customPageLoading && !customPageError && page === "vocabulary" && activeWorkspaceId && applicationPageState === "unbound" && <VocabularyWorkspace apiRequest={apiRequest} workspaceId={activeWorkspaceId} />}
        {!customPage && !customPageLoading && !customPageError && <>
        {page === "overview" && account.role === "ADMIN" && <AdminOverview onUsers={() => setPage("users")} loadAccounts={loadAccounts} />}
        {page === "users" && account.role === "ADMIN" && <UserManagement apiRequest={apiRequest} loadAccounts={loadAccounts} setNotice={setNotice} />}
        {(page === "custom-configuration" || page === "custom-configuration-preview-pin" || page === "custom-configuration-edit-mode") && account.role === "ADMIN" && <AdminCustomConfiguration apiRequest={apiRequest} page={page} showHiddenUi={showHiddenUi} onShowHiddenUiChange={enabled => { setShowHiddenUi(enabled); setPageEditDiagnostic(""); }} onNavigate={next => { if (next === "building-mode") window.history.pushState({ buildingMode: true, destination: "create" }, "", "/admin/custom-configuration/building-mode/create"); if (next === "custom-configuration-edit-mode") window.history.pushState({ destination: "edit-mode" }, "", "/admin/custom-configuration/edit-mode"); setPage(next); }} />}
        {page === "building-mode" && account.role === "ADMIN" && <BuildingModeWorkspace apiRequest={apiRequest} />}
        {page === "account" && <AccountSettings apiRequest={apiRequest} onPasswordChanged={signOut} account={account} />}
        {page === "appearance" && <AppearanceSettings settings={appearance} onPreview={setAppearance} onSave={saveAppearance} />}
        {page === "media" && <MediaWorkspace apiRequest={apiRequest} account={account} onMediaUpdated={handleMediaUpdated} />}
        {page === "workspaces" && activeWorkspaceId && <WorkspaceManager apiRequest={apiRequest} ownerUserId={account.id} workspaceId={activeWorkspaceId} onWorkspaceChange={setActiveWorkspaceId} onWorkspacesChanged={refreshWorkspaces} />}
        {page === "add" && <AddVocabularyWorkspace apiRequest={apiRequest} isAdmin={account.role === "ADMIN"} workspaceId={activeWorkspaceId} onModeChange={setAddWorkspaceMode} />}
        {page === "tsv-import" && activeWorkspaceId && <TsvImportWorkspace apiRequest={apiRequest} workspaceId={activeWorkspaceId} workspaceName={workspaces.find(item => item.id === activeWorkspaceId)?.name ?? "Selected Workspace"} />}
        {page === "packs" && activeWorkspaceId && <VocabularyPackWorkspace apiRequest={apiRequest} activeWorkspaceId={activeWorkspaceId} />}
        {page === "graph" && applicationPageState === "loading" && !applicationPage && <section className="content-card"><p role="status">Loading Graph Page…</p></section>}
        {page === "graph" && applicationPageState === "error" && <section className="content-card"><p className="form-error" role="alert">{applicationPageError}</p></section>}
        {page === "graph" && applicationPage?.key === "GRAPH" && applicationPage.accountId === account.id && <PublishedPage content={applicationPage.content} page={applicationPage.page} embedded showEditEntryPoint={showHiddenUi} onEditPage={showHiddenUi && account.role === "ADMIN" ? () => { void openApplicationPageForEdit("GRAPH", applicationPage.pageId); } : undefined} renderApplicationRegion={key => key === "GRAPH" ? activeWorkspaceId ? <GraphWorkspace apiRequest={apiRequest} workspaceId={activeWorkspaceId} /> : <p role="status">Graph workspace is loading.</p> : null} />}
        {page === "graph" && activeWorkspaceId && applicationPageState === "unbound" && showHiddenUi && account.role === "ADMIN" && <section className="content-card"><strong>Graph adapter is not configured.</strong><p className="building-muted">Bind an existing Published Page containing one matching ApplicationRegion to make this destination editable.</p><button type="button" onClick={openDraftsAndPages}>Configure Application Page Adapter</button></section>}
        {page === "graph" && activeWorkspaceId && applicationPageState === "unbound" && <GraphWorkspace apiRequest={apiRequest} workspaceId={activeWorkspaceId} />}
        {page === "history" && <HistoryWorkspace apiRequest={apiRequest} isAdmin={account.role === "ADMIN"} />}
        </>}
      </div>
    </section>
  </main>;
}

function AdminOverview({ onUsers, loadAccounts }: { onUsers: () => void; loadAccounts: () => Promise<{items: Account[]; nextCursor: string | null}> }) {
  const [count, setCount] = useState<number | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { let active = true; loadAccounts().then(data => { if (active) setCount(data.items.length); }).catch(e => { if (active) setError(e.message); }); return () => { active = false; }; }, [loadAccounts]);
  return <>
    <div className="page-heading admin-page-heading"><div><p className="eyebrow">ADMIN CONSOLE / CONTROL CENTER</p><h1>Overview</h1><p>A clear view of account access and administration.</p></div><span className="role-tag">SINGLE ADMIN</span></div>
    <section className="admin-welcome content-card">
      <div><p className="eyebrow">WELCOME BACK</p><h2>Keep your Lexigraph space organized.</h2><p>Manage regular accounts and help each user maintain their own vocabulary workspace.</p></div>
      <button className="primary-button" onClick={onUsers}>Manage accounts <span>→</span></button>
    </section>
    <div className="admin-stat-grid">
      <article className="admin-stat-card"><span className="admin-stat-icon">◉</span><div><span className="stat-label">ACCOUNTS IN CURRENT PAGE</span><strong>{count ?? "—"}</strong><small>{count === null ? "Loading account directory…" : "Up to 50 accounts loaded"}</small></div></article>
      <article className="admin-stat-card"><span className="admin-stat-icon">◆</span><div><span className="stat-label">ADMINISTRATORS</span><strong>1</strong><small>Single-ADMIN rule is enforced</small></div></article>
      <article className="admin-stat-card"><span className="admin-stat-icon">＋</span><div><span className="stat-label">NEW ACCOUNTS</span><strong>USER</strong><small>Admin can create regular accounts</small></div></article>
    </div>
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="admin-lower-grid">
      <section className="content-card admin-action-card"><p className="eyebrow">ACCOUNT DIRECTORY</p><h2>User management</h2><p>Browse accounts, inspect account details, create USER accounts, and reset USER passwords.</p><button className="quiet-button" onClick={onUsers}>Open user management <span>→</span></button></section>
      <section className="content-card admin-policy-card"><p className="eyebrow">ACCESS POLICY</p><h2>One administrator. Separate user spaces.</h2><ul><li>Only the initial setup creates the ADMIN account.</li><li>New accounts are always assigned the USER role.</li><li>Each account's vocabulary data remains user-owned.</li></ul></section>
    </div>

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
  const [resetting, setResetting] = useState(false);
  const [detail, setDetail] = useState<Account | null>(null);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"ALL" | Role>("ALL");
  const [recoveryRequests, setRecoveryRequests] = useState<RecoveryRequest[]>([]);
  const [recoveryTarget, setRecoveryTarget] = useState<Account | null>(null);
  const [recoveryReason, setRecoveryReason] = useState("");
  const [recoveryBusy, setRecoveryBusy] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true); setError("");
    try { const data = await loadAccounts(); setUsers(data.items); setNextCursor(data.nextCursor); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to load accounts."); }
    finally { setLoading(false); }
  }, [loadAccounts]);
  useEffect(() => { void refresh(); }, [refresh]);
  const refreshRecoveryRequests = useCallback(async () => {
    try { setRecoveryRequests(await apiRequest<RecoveryRequest[]>("/account-lifecycle/admin/recovery-requests")); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to load recovery requests."); }
  }, [apiRequest]);
  useEffect(() => { void refreshRecoveryRequests(); }, [refreshRecoveryRequests]);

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
    setError("");
    try { setDetail(await apiRequest<Account>(`/users/${id}`)); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to load account."); }
  }
  async function resetUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setResetting(true); setError("");
    try {
      await apiRequest<{success: true}>(`/users/${resetId}/password`, { method: "PATCH", body: JSON.stringify({ newPassword: resetPassword }) });
      setResetId(""); setResetPassword(""); setNotice("Password reset. All active sessions for that USER have been revoked.");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to reset password."); }
    finally { setResetting(false); }
  }

  async function createRecoveryRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!recoveryTarget) return;
    setRecoveryBusy(true); setError("");
    try {
      await apiRequest<{id: string}>(`/account-lifecycle/admin/users/${recoveryTarget.id}/recovery-requests`, {
        method: "POST", body: JSON.stringify({ reason: recoveryReason }),
      });
      setRecoveryTarget(null); setRecoveryReason("");
      setNotice(`Recovery request created for ${recoveryTarget.username}; deletion is paused until seven days after the later of the original deletion deadline or request creation.`);
      await refreshRecoveryRequests();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to create recovery request."); }
    finally { setRecoveryBusy(false); }
  }
  async function decideRecovery(id: string, decision: "approve" | "reject") {
    setRecoveryBusy(true); setError("");
    try {
      await apiRequest(`/account-lifecycle/admin/recovery-requests/${id}/${decision}`, { method: "POST" });
      setNotice(decision === "approve" ? "Account restored. The USER must sign in again." : "Recovery rejected; the original deletion schedule has resumed.");
      await refreshRecoveryRequests();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to decide recovery request."); }
    finally { setRecoveryBusy(false); }
  }

    const visibleUsers = users.filter(user => (roleFilter === "ALL" || user.role === roleFilter) && user.username.toLowerCase().includes(search.trim().toLowerCase()));

  return <>
    <div className="page-heading admin-page-heading"><div><p className="eyebrow">ADMIN CONSOLE / DIRECTORY</p><h1>User management</h1><p>Create and manage regular accounts. ADMIN privileges cannot be assigned here.</p></div><span className="role-tag">ADMIN ONLY</span></div>
    {error && <p className="form-error admin-error" role="alert">{error}</p>}
    <div className="user-management-layout">
      <section className="content-card create-card user-create-card">
        <div className="section-icon">＋</div><p className="eyebrow">CREATE ACCOUNT</p><h2>Add a USER</h2><p className="section-description">Create a separate Lexigraph account for another person.</p>
        <form className="stack-form" onSubmit={createUser}>
          <label className="field"><span>Username</span><input value={username} onChange={e => setUsername(e.target.value)} required maxLength={128} placeholder="Choose a username" autoComplete="off" /></label>
          <label className="field"><span>Initial password</span><input type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={8} maxLength={128} placeholder="8–128 characters" autoComplete="new-password" /></label>
          <div className="account-rule-note"><strong>USER role only</strong><span>Usernames are case-sensitive. Passwords may contain spaces.</span></div>
          <button className="primary-button" type="submit" disabled={creating}>{creating ? "Creating account…" : "Create USER account"} <span>→</span></button>
        </form>
      </section>
      <section className="content-card account-list-card user-directory-card">
        <div className="directory-heading"><div><p className="eyebrow">ACCOUNT DIRECTORY</p><h2>Accounts <span className="directory-count">{users.length}</span></h2><p>Review roles and account details.</p></div><button className="quiet-button" onClick={() => void refresh()} disabled={loading}>↻ Refresh</button></div>
        <div className="directory-tools">
          <label className="field directory-search"><span>Search username</span><input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Find an account…" /></label>
          <label className="field directory-role"><span>Role</span><select value={roleFilter} onChange={e => setRoleFilter(e.target.value as "ALL" | Role)}><option value="ALL">All roles</option><option value="ADMIN">ADMIN</option><option value="USER">USER</option></select></label>
        </div>
        {loading ? <div className="directory-empty"><span className="loading-indicator" />Loading accounts…</div>
          : users.length === 0 ? <div className="directory-empty"><strong>No accounts loaded</strong><span>Refresh the directory to try again.</span></div>
          : visibleUsers.length === 0 ? <div className="directory-empty"><strong>No matching accounts</strong><span>Try a different username or role filter.</span></div>
          : <div className="table-wrap"><table className="account-table"><thead><tr><th>ACCOUNT</th><th>ROLE</th><th>CREATED</th><th>ACTIONS</th></tr></thead><tbody>{visibleUsers.map(user => <tr key={user.id}><td><span className="directory-user"><DirectoryAvatar user={user} apiRequest={apiRequest} /><strong>{user.username}</strong></span></td><td><span className={user.role === "ADMIN" ? "role-pill admin-pill" : "role-pill"}>{user.role}</span></td><td>{new Date(user.createdAt).toLocaleDateString()}</td><td><div className="table-actions"><button onClick={() => void showDetails(user.id)}>Details</button>{user.role === "USER" && <><button onClick={() => { setResetId(user.id); setResetPassword(""); }}>Reset password</button><button onClick={() => { setRecoveryTarget(user); setRecoveryReason(""); }}>Recovery</button></>}</div></td></tr>)}</tbody></table></div>}
        <div className="directory-footer"><span>{visibleUsers.length} shown · {users.length} loaded</span>{nextCursor && <button className="quiet-button" onClick={() => void loadMore()}>Load more accounts ↓</button>}</div>
      </section>
    </div>
    {recoveryTarget && <section className="content-card reset-card account-reset-card"><div className="card-title-row"><div><p className="eyebrow">ADMIN-ASSISTED RECOVERY</p><h2>Create recovery request for {recoveryTarget.username}</h2></div><button className="quiet-button" onClick={() => setRecoveryTarget(null)} disabled={recoveryBusy}>Cancel</button></div><p className="helper-text">Use this only after the USER contacts ADMIN. A pending request pauses purge until seven days after the later of the original deletion deadline or request creation.</p><form className="stack-form" onSubmit={createRecoveryRequest}><label className="field"><span>Recovery reason</span><textarea value={recoveryReason} onChange={e => setRecoveryReason(e.target.value)} required maxLength={2000} rows={3} /></label><button className="primary-button" type="submit" disabled={recoveryBusy || !recoveryReason.trim()}>{recoveryBusy ? "Creating…" : "Create recovery request"}</button></form></section>}
    {recoveryRequests.length > 0 && <section className="content-card account-list-card"><div className="directory-heading"><div><p className="eyebrow">PENDING ACCOUNT RECOVERY</p><h2>Recovery requests <span className="directory-count">{recoveryRequests.length}</span></h2></div><button className="quiet-button" onClick={() => void refreshRecoveryRequests()} disabled={recoveryBusy}>↻ Refresh</button></div><div className="table-wrap"><table className="account-table"><thead><tr><th>USER</th><th>REASON</th><th>EXPIRES</th><th>DECISION</th></tr></thead><tbody>{recoveryRequests.map(item => <tr key={item.id}><td><strong>{item.username}</strong></td><td>{item.reason}</td><td>{new Date(item.expiresAt).toLocaleString()}</td><td><div className="table-actions"><button disabled={recoveryBusy} onClick={() => void decideRecovery(item.id, "approve")}>Approve</button><button disabled={recoveryBusy} onClick={() => void decideRecovery(item.id, "reject")}>Reject</button></div></td></tr>)}</tbody></table></div></section>}
    {detail && <section className="content-card detail-card account-detail-card"><div className="card-title-row"><div><p className="eyebrow">ACCOUNT DETAILS</p><h2>{detail.username}</h2></div><button className="quiet-button" onClick={() => setDetail(null)}>Close</button></div><div className="detail-grid"><span>Role<strong>{detail.role}</strong></span><span>Created<strong>{new Date(detail.createdAt).toLocaleString()}</strong></span><span>Last updated<strong>{new Date(detail.updatedAt).toLocaleString()}</strong></span><span>Account ID<strong className="mono">{detail.id}</strong></span></div></section>}
    {resetId && <section className="content-card reset-card account-reset-card"><div className="card-title-row"><div><p className="eyebrow">ACCOUNT SECURITY</p><h2>Reset USER password</h2></div><button className="quiet-button" onClick={() => setResetId("")}>Cancel</button></div><form className="reset-form" onSubmit={resetUser}><label className="field"><span>New password</span><input type="password" autoComplete="new-password" value={resetPassword} onChange={e => setResetPassword(e.target.value)} required minLength={8} maxLength={128} /></label><button className="primary-button" type="submit" disabled={resetting}>{resetting ? "Resetting…" : "Confirm reset"}</button></form><p className="helper-text">Resetting a password immediately revokes all active sessions for the selected account.</p></section>}
  </>;
}


function DirectoryAvatar({ user, apiRequest }: {
  user: Account;
  apiRequest: <T,>(path: string, init?: RequestInit) => Promise<T>;
}) {
  const [imageUrl, setImageUrl] = useState("");
  const hostRef = useRef<HTMLSpanElement>(null);
  const asset = user.avatarMediaAsset;

  useEffect(() => {
    let cancelled = false;
    setImageUrl("");
    if (!asset) return () => { cancelled = true; };

    const load = () => {
      void getMediaObjectUrl(apiRequest, asset)
        .then(url => { if (!cancelled) setImageUrl(url); })
        .catch(() => { if (!cancelled) setImageUrl(""); });
    };
    const host = hostRef.current;
    if (!host || typeof IntersectionObserver === "undefined") {
      load();
      return () => { cancelled = true; };
    }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        load();
      }
    }, { rootMargin: "120px" });
    observer.observe(host);
    return () => { cancelled = true; observer.disconnect(); };
  }, [apiRequest, asset?.id, asset?.version]);

  return <span className="directory-avatar" ref={hostRef}>
    {imageUrl
      ? <img src={imageUrl} alt="" loading="lazy" decoding="async" />
      : user.username.slice(0, 1).toUpperCase()}
  </span>;
}

function AccountSettings({ apiRequest, onPasswordChanged, account }: { apiRequest: <T,>(path: string, init?: RequestInit) => Promise<T>; onPasswordChanged: () => Promise<void>; account: Account }) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  async function requestDeletion() {
    if (deleteConfirmation !== account.username) { setDeleteError("Type your exact username to confirm."); return; }
    setDeleting(true); setDeleteError("");
    try { await apiRequest<{success: true}>("/account-lifecycle/me/deletion", { method: "POST" }); await onPasswordChanged(); }
    catch (e) { setDeleteError(e instanceof Error ? e.message : "Unable to request account deletion."); }
    finally { setDeleting(false); }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    if (newPassword !== confirmPassword) { setError("The new passwords do not match."); return; }
    if (newPassword === currentPassword) { setError("Choose a new password that differs from your current password."); return; }
    setSaving(true);
    try {
      await apiRequest<{success: true}>("/auth/me/password", { method: "PATCH", body: JSON.stringify({ currentPassword, newPassword }) });
      await onPasswordChanged();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to change password."); }
    finally { setSaving(false); }
  }
  return <>
    <div className="page-heading account-page-heading"><div><p className="eyebrow">PERSONAL SETTINGS / SECURITY</p><h1>Account settings</h1><p>Keep your account secure and in your control.</p></div><span className="role-tag">PRIVATE ACCOUNT</span></div>
    <div className="account-settings-layout">
      <section className="content-card password-card account-password-card">
        <div className="section-icon">⌑</div><p className="eyebrow">PASSWORD & SIGN-IN</p><h2>Change password</h2><p className="section-description">Choose a new password to protect access to your Lexigraph workspace.</p>
        <form className="stack-form" onSubmit={submit}>
          <label className="field"><span>Current password</span><input type="password" autoComplete="current-password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} required maxLength={128} /></label>
          <div className="account-password-divider" />
          <label className="field"><span>New password</span><input type="password" autoComplete="new-password" value={newPassword} onChange={e => setNewPassword(e.target.value)} required minLength={8} maxLength={128} /></label>
          <label className="field"><span>Confirm new password</span><input type="password" autoComplete="new-password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required minLength={8} maxLength={128} /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="primary-button" type="submit" disabled={saving}>{saving ? "Updating password…" : "Update password"} <span>→</span></button>
        </form>
        <p className="helper-text">Use 8–128 characters. Spaces are allowed. Changing your password signs out all active sessions.</p>
      </section>
      <aside className="content-card account-security-note"><p className="eyebrow">SECURITY NOTES</p><h2>What happens after an update?</h2><ul><li>Your current password is checked before the change is accepted.</li><li>All active sessions are revoked after a successful password change.</li><li>You will return to the sign-in screen and can sign in with the new password.</li></ul><div className="security-note-footer"><span className="security-dot" /> Passwords are never displayed in your account profile.</div></aside>
    </div>
    <section className="content-card account-security-note" aria-labelledby="account-lifecycle-heading">
      <p className="eyebrow">ACCOUNT LIFECYCLE</p><h2 id="account-lifecycle-heading">{account.role === "ADMIN" ? "Administrator account protection" : "Delete your account"}</h2>
      {account.role === "ADMIN" ? <p>The single ADMIN account is protected from this lifecycle operation.</p> : <>
        <p>Requesting deletion immediately signs you out and blocks further sign-in. Your account and its private data remain reserved for seven days before the final purge. Contact ADMIN during that period if you need to request recovery.</p>
        <label className="field"><span>Type <strong>{account.username}</strong> to confirm</span><input value={deleteConfirmation} onChange={e => setDeleteConfirmation(e.target.value)} autoComplete="off" /></label>
        {deleteError && <p className="form-error" role="alert">{deleteError}</p>}
        <button className="primary-button" type="button" disabled={deleting || deleteConfirmation !== account.username} onClick={() => void requestDeletion()}>{deleting ? "Requesting deletion…" : "Request account deletion"}</button>
      </>}
    </section>
  </>;
}
