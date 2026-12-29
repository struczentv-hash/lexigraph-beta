import { useEffect, useState } from "react";

type PreviewState = "START" | "WAIT" | "ERROR" | "RECONNECT" | "READY";
const STEPS: PreviewState[] = ["START", "WAIT", "ERROR", "RECONNECT", "READY"];

export default function AdminReviewMode({ onExit }: { onExit: () => void }) {
  const [step, setStep] = useState<PreviewState>("START");
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setStep(current => {
        const index = STEPS.indexOf(current);
        if (index >= STEPS.length - 1) { setPlaying(false); return "READY"; }
        return STEPS[index + 1];
      });
    }, 2600);
    return () => window.clearInterval(timer);
  }, [playing]);

  function next() {
    setPlaying(false);
    setStep(current => STEPS[Math.min(STEPS.length - 1, STEPS.indexOf(current) + 1)]);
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
        {STEPS.map((item, index) => <span key={item} className={index <= STEPS.indexOf(step) ? "review-step active" : "review-step"}>{item}</span>)}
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
