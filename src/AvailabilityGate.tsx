import { useEffect, useState, type ReactNode } from "react";
import { classifyReadinessResponse, INITIAL_POLL_INTERVAL_MS, WAITING_AFTER_MS, WAITING_POLL_INTERVAL_MS, getInitializationProgress } from "./availability";
import { getRuntimeRecoveryDelay, RUNTIME_AVAILABILITY_EVENT } from "./runtime-recovery";
import AdminReviewMode from "./AdminReviewMode";

type GateState = "INITIALIZING" | "WAITING" | "ERROR" | "READY";
const configuredApiBase = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, "") ?? "";
const productionApiBase = "https://lexigraph-beta.onrender.com";
const apiBase = configuredApiBase
  ? configuredApiBase + "/api"
  : import.meta.env.DEV
    ? "/api"
    : productionApiBase + "/api";

type Props = { children: ReactNode };

export default function AvailabilityGate({ children }: Props) {
  const [state, setState] = useState<GateState>("INITIALIZING");
  const [progress, setProgress] = useState(0);
  const [isRecovering, setIsRecovering] = useState(false);
  const [pinScreen, setPinScreen] = useState(false);
  const [pinValue, setPinValue] = useState("");
  const [reviewMode, setReviewMode] = useState(false);
  const [entryIcon, setEntryIcon] = useState<{ id: string; version: number } | null>(null);

  useEffect(() => {
    let active = true;
    let settingsInFlight = false;
    let settingsLoaded = false;
    let settingsTimer: number | undefined;
    let inFlight = false;
    let terminal = false;
    let appReady = false;
    let recoveryActive = false;
    let recoveryInFlight = false;
    let recoveryAttempt = 0;
    let progressTimer: number | undefined;
    let pollTimer: number | undefined;
    let waitingTimer: number | undefined;
    let recoveryTimer: number | undefined;
    const startedAt = Date.now();

    const loadPublicSettings = async () => {
      if (!active || appReady || settingsLoaded || settingsInFlight) return;
      settingsInFlight = true;
      try {
        const response = await fetch(apiBase + "/admin-diagnostic/public-settings", {
          cache: "no-store",
          headers: { Accept: "application/json" },
        });
        if (!response.ok) return;
        const payload = await response.json() as { icon?: { id: string; version: number } | null };
        if (!active || appReady || !payload || !("icon" in payload)) return;
        settingsLoaded = true;
        setEntryIcon(payload.icon ?? null);
        if (settingsTimer !== undefined) window.clearInterval(settingsTimer);
      } catch {
        // Retry while the initial availability screen remains active.
      } finally {
        settingsInFlight = false;
      }
    };

    void loadPublicSettings();
    settingsTimer = window.setInterval(() => { void loadPublicSettings(); }, WAITING_POLL_INTERVAL_MS);

    const finish = (next: "READY" | "ERROR") => {
      terminal = true;
      appReady = next === "READY";
      if (appReady && settingsTimer !== undefined) window.clearInterval(settingsTimer);
      setState(next);
      if (progressTimer !== undefined) window.clearInterval(progressTimer);
      if (pollTimer !== undefined) window.clearInterval(pollTimer);
      if (waitingTimer !== undefined) window.clearTimeout(waitingTimer);
    };

    const scheduleRecoveryProbe = () => {
      if (!active || !recoveryActive || recoveryTimer !== undefined) return;
      const delay = getRuntimeRecoveryDelay(recoveryAttempt);
      recoveryAttempt += 1;
      recoveryTimer = window.setTimeout(() => {
        recoveryTimer = undefined;
        void probeRecovery();
      }, delay);
    };

    const probeRecovery = async () => {
      if (!active || !recoveryActive || recoveryInFlight) return;
      recoveryInFlight = true;
      try {
        const response = await fetch(apiBase + "/health/ready", {
          cache: "no-store",
          headers: { Accept: "application/json" },
        });
        let payload: unknown = null;
        try { payload = await response.json(); } catch { /* Unconfirmed remains offline. */ }
        if (!active || !recoveryActive) return;
        if (classifyReadinessResponse(response.status, payload) === "READY") {
          recoveryActive = false;
          recoveryAttempt = 0;
          setIsRecovering(false);
          return;
        }
      } catch {
        // Recovery probes never replay the failed application request.
      } finally {
        recoveryInFlight = false;
      }
      scheduleRecoveryProbe();
    };

    const beginRecovery = () => {
      if (!active || !appReady || recoveryActive) return;
      recoveryActive = true;
      recoveryAttempt = 0;
      setIsRecovering(true);
      scheduleRecoveryProbe();
    };

    window.addEventListener(RUNTIME_AVAILABILITY_EVENT, beginRecovery);

    const poll = async () => {
      if (!active || terminal || inFlight) return;
      inFlight = true;
      try {
        const response = await fetch(apiBase + "/health/ready", {
          cache: "no-store",
          headers: { Accept: "application/json" },
        });
        let payload: unknown = null;
        try { payload = await response.json(); } catch { /* Malformed responses remain transient. */ }
        const result = classifyReadinessResponse(response.status, payload);
        if (!active) return;
        if (result === "READY") finish("READY");
        else if (result === "FATAL_ERROR") finish("ERROR");
      } catch {
        // Network errors and timeouts remain non-fatal WAITING.
      } finally {
        inFlight = false;
      }
    };

    void poll();
    progressTimer = window.setInterval(() => {
      if (active && !terminal) setProgress(getInitializationProgress(Date.now() - startedAt));
    }, 100);
    pollTimer = window.setInterval(() => { void poll(); }, INITIAL_POLL_INTERVAL_MS);
    waitingTimer = window.setTimeout(() => {
      if (!active || terminal) return;
      setProgress(99.9);
      setState("WAITING");
      if (pollTimer !== undefined) window.clearInterval(pollTimer);
      pollTimer = window.setInterval(() => { void poll(); }, WAITING_POLL_INTERVAL_MS);
    }, WAITING_AFTER_MS);

    return () => {
      active = false;
      window.removeEventListener(RUNTIME_AVAILABILITY_EVENT, beginRecovery);
      if (progressTimer !== undefined) window.clearInterval(progressTimer);
      if (pollTimer !== undefined) window.clearInterval(pollTimer);
      if (waitingTimer !== undefined) window.clearTimeout(waitingTimer);
      if (recoveryTimer !== undefined) window.clearTimeout(recoveryTimer);
      if (settingsTimer !== undefined) window.clearInterval(settingsTimer);
    };
  }, []);

  if (reviewMode) return <AdminReviewMode onExit={() => { setReviewMode(false); setPinScreen(false); setPinValue(""); }} />;
  if (state === "READY" && !isRecovering) return <>{children}</>;
  if (state === "READY" && isRecovering) {
    return (
      <>
        {children}
        <div className="availability-recovery-banner" role="status" aria-live="polite">
          <span className="availability-recovery-gear" aria-hidden="true">⚙</span>
          <span>Mất kết nối với máy chủ. Đang tự động kết nối lại...</span>
        </div>
      </>
    );
  }

  const isError = state === "ERROR";
  const displayedProgress = isError ? "-3.67%" : progress.toFixed(1) + "%";
  const iconUrl = entryIcon ? apiBase + "/media/system/" + entryIcon.id + "/v" + entryIcon.version : "";
  async function acceptPin() {
    try {
      const response = await fetch(apiBase + "/admin-diagnostic/verify-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ pin: pinValue }),
      });
      const result = response.ok ? await response.json() as { success?: boolean } : null;
      if (result?.success === true) setReviewMode(true);
    } catch {
      // Failed verification returns silently to the availability screen.
    }
    setPinValue("");
    setPinScreen(false);
  }

  if (pinScreen) return (
    <main className="availability-screen availability-pin-screen">
      <section className="availability-panel availability-pin-panel">
        {iconUrl ? <img className="availability-pin-hero" src={iconUrl} alt="" /> : <div className="availability-pin-hero-fallback" aria-hidden="true">⚠</div>}
        <p className="availability-eyebrow">LEXIGRAPH · EXCLUSIVE ACCESS</p>
        <h1>Alyosha Exclusive!!!</h1>
        <p className="availability-pin-description">Ignore this ~ !</p>
        <form onSubmit={event => { event.preventDefault(); void acceptPin(); }}>
          <input className="availability-pin-input" type="text" autoComplete="off" value={pinValue} onChange={event => setPinValue(event.target.value)} placeholder="Ignore this ~ !" aria-label="PIN" />
          <button className="availability-refresh availability-pin-accept" type="submit">Accept <span aria-hidden="true">→</span></button>
        </form>
      </section>
    </main>
  );

  return (
    <main className={"availability-screen" + (isError ? " availability-error" : "")} aria-live="polite">
      <section className="availability-panel" aria-label="Lexigraph system availability">
        <div className="availability-gear" aria-hidden="true">⚙</div>
        <p className="availability-eyebrow">LEXIGRAPH · SYSTEM STATUS</p>
        <h1>{isError ? "Hệ thống lỗi, vui lòng liên hệ admin." : state === "WAITING" ? "Đang cấu hình lại hệ thống..." : "Đang thiết lập hệ thống..."}</h1>
        <div className="availability-progress-track" role="progressbar" aria-label="System initialization progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={isError ? 0 : progress} aria-valuetext={displayedProgress}>
          <span style={{ width: isError ? "3.67%" : String(progress) + "%" }} />
        </div>
        <div className="availability-progress-label">{displayedProgress}</div>
        {isError ? (
          <button className="availability-refresh" onClick={() => window.location.reload()}>
            Refresh Page
          </button>
        ) : (
          <p className="availability-hint">Đang kết nối với máy chủ. Vui lòng chờ trong giây lát.</p>
        )}
      </section>
      <button type="button" className="availability-hidden-entry" aria-label="Open exclusive availability preview" onClick={() => { setPinValue(""); setPinScreen(true); }}>
        {iconUrl ? <img src={iconUrl} alt="" /> : <span aria-hidden="true">⚠</span>}
      </button>
    </main>
  );
}
