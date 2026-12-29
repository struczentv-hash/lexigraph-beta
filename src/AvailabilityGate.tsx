import { useEffect, useState, type ReactNode } from "react";
import { classifyReadinessResponse } from "./availability";

type GateState = "INITIALIZING" | "WAITING" | "ERROR" | "READY";

const configuredApiBase = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\\/+$/, "") ?? "";
const productionApiBase = "https://lexigraph-beta.onrender.com";
const apiBase = configuredApiBase
  ? `${configuredApiBase}/api`
  : import.meta.env.DEV
    ? "/api"
    : `${productionApiBase}/api`;

type Props = { children: ReactNode };

export default function AvailabilityGate({ children }: Props) {
  const [state, setState] = useState<GateState>("INITIALIZING");
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let active = true;
    let inFlight = false;
    let terminal = false;
    let waiting = false;
    const startedAt = Date.now();

    const poll = async () => {
      if (!active || terminal || inFlight) return;
      inFlight = true;
      try {
        const response = await fetch(`${apiBase}/health/ready`, {
          cache: "no-store",
          headers: { Accept: "application/json" },
        });
        let payload: unknown = null;
        try {
          payload = await response.json();
        } catch {
          // An empty or malformed response is transient, never fatal.
        }
        const result = classifyReadinessResponse(response.status, payload);
        if (!active) return;
        if (result === "READY") {
          terminal = true;
          setState("READY");
        } else if (result === "FATAL_ERROR") {
          terminal = true;
          setState("ERROR");
        }
      } catch {
        // Network errors and timeouts remain a non-fatal waiting state.
      } finally {
        inFlight = false;
      }
    };

    void poll();

    const progressTimer = window.setInterval(() => {
      if (!active || terminal) return;
      const elapsed = Date.now() - startedAt;
      setProgress(Math.min(99.9, (elapsed / 12_000) * 99.9));
    }, 100);

    const waitingTimer = window.setTimeout(() => {
      if (!active || terminal) return;
      waiting = true;
      setProgress(99.9);
      setState("WAITING");
    }, 12_000);

    let pollTimer = window.setInterval(() => {
      void poll();
    }, 12_000);

    const switchToWaitingPolling = window.setInterval(() => {
      if (!waiting || !active || terminal) return;
      window.clearInterval(pollTimer);
      window.clearInterval(switchToWaitingPolling);
      pollTimer = window.setInterval(() => {
        void poll();
      }, 6_000);
    }, 50);

    return () => {
      active = false;
      window.clearInterval(progressTimer);
      window.clearInterval(pollTimer);
      window.clearInterval(switchToWaitingPolling);
      window.clearTimeout(waitingTimer);
    };
  }, []);

  if (state === "READY") return <>{children}</>;

  const isError = state === "ERROR";
  const displayedProgress = isError ? "-3.67%" : `${progress.toFixed(1)}%`;

  return (
    <main className={`availability-screen${isError ? " availability-error" : ""}`} aria-live="polite">
      <section className="availability-panel" aria-label="Lexigraph system availability">
        <div className="availability-gear" aria-hidden="true">⚙</div>
        <p className="availability-eyebrow">LEXIGRAPH · SYSTEM STATUS</p>
        <h1>{isError ? "Hệ thống lỗi, vui lòng liên hệ admin." : state === "WAITING" ? "Đang cấu hình lại hệ thống..." : "Đang thiết lập hệ thống..."}</h1>
        <div
          className="availability-progress-track"
          role="progressbar"
          aria-label="System initialization progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={isError ? 0 : progress}
          aria-valuetext={displayedProgress}
        >
          <span style={{ width: isError ? "3.67%" : `${progress}%` }} />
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
    </main>
  );
}
