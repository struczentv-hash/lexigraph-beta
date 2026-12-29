import { useEffect, useState } from "react";
import {
  ADMIN_REVIEW_PLAYBACK_INTERVAL_MS,
  ADMIN_REVIEW_STEPS,
  getNextAdminReviewStep,
  type AdminReviewStep,
} from "./admin-review-mode";

export default function AdminReviewMode({ onExit }: { onExit: () => void }) {
  const [step, setStep] = useState<AdminReviewStep>("START");
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing || step === "READY") return;
    const timer = window.setTimeout(() => {
      setStep(current => getNextAdminReviewStep(current));
    }, ADMIN_REVIEW_PLAYBACK_INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [playing, step]);

  useEffect(() => {
    if (playing && step === "READY") setPlaying(false);
  }, [playing, step]);

  function next() {
    setPlaying(false);
    setStep(current => getNextAdminReviewStep(current));
  }
  function restart() { setPlaying(false); setStep("START"); }

  const error = step === "ERROR";
  const message = step === "WAIT" ? "Đang cấu hình lại hệ thống..." : error ? "Hệ thống lỗi, vui lòng liên hệ admin." : step === "RECONNECT" ? "Đang kết nối lại hệ thống..." : step === "READY" ? "Hệ thống đã sẵn sàng." : "Đang thiết lập hệ thống...";
  const progress = step === "START" ? "0.0%" : step === "WAIT" ? "99.9%" : error ? "-3.67%" : step === "RECONNECT" ? "99.9%" : "100.0%";

  return <main className={"availability-screen admin-review-screen" + (error ? " availability-error" : "")}>
    <section className="availability-panel admin-review-panel" aria-live="polite">
      <div className={"availability-gear" + (step === "READY" ? " review-gear-stopped" : "")} aria-hidden="true">⚙</div>
      <p className="availability-eyebrow">LEXIGRAPH · ADMIN REVIEW MODE</p>
      <div className="review-simulation-label">SIMULATION ONLY · {step}</div>
      <h1>{message}</h1>
      <div className="availability-progress-track" role="progressbar" aria-label="Simulated initialization progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={error ? 0 : step === "READY" ? 100 : step === "START" ? 0 : 99.9} aria-valuetext={progress}>
        <span style={{ width: error ? "3.67%" : step === "READY" ? "100%" : step === "START" ? "0%" : "99.9%" }} />
      </div>
      <div className="availability-progress-label">{progress}</div>
      <div className="review-step-track" aria-label="Simulation sequence">
        {ADMIN_REVIEW_STEPS.map((item, index) => <span key={item} className={index <= ADMIN_REVIEW_STEPS.indexOf(step) ? "review-step active" : "review-step"}>{item}</span>)}
      </div>
      <div className="review-controls">
        <button className="quiet-button" type="button" onClick={restart}>↺ Restart</button>
        {playing
          ? <button className="primary-button" type="button" onClick={() => setPlaying(false)}>Ⅱ Pause</button>
          : <button className="primary-button" type="button" disabled={step === "READY"} onClick={() => setPlaying(true)}>▶ Play</button>}
        <button className="quiet-button" type="button" disabled={step === "READY"} onClick={next}>Next step →</button>
      </div>
      <button className="availability-refresh review-exit" type="button" onClick={onExit}>Exit Review Mode</button>
      <p className="review-safety-note">This preview is isolated. It does not contact or change the live backend or application data.</p>
    </section>
  </main>;
}
