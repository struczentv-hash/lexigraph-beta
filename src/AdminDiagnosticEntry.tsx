import { useEffect, useState, type FormEvent } from "react";
import AdminReviewMode from "./AdminReviewMode";

type PublicSettings = { icon?: { id: string; version: number } | null };

export default function AdminDiagnosticEntry({ apiBase }: { apiBase: string }) {
  const [entryIcon, setEntryIcon] = useState<{ id: string; version: number } | null>(null);
  const [pinScreen, setPinScreen] = useState(false);
  const [pinValue, setPinValue] = useState("");
  const [reviewMode, setReviewMode] = useState(false);

  useEffect(() => {
    let active = true;
    let inFlight = false;
    let loaded = false;
    const loadPublicSettings = async () => {
      if (!active || loaded || inFlight) return;
      inFlight = true;
      try {
        const response = await fetch(apiBase + "/admin-diagnostic/public-settings", {
          cache: "no-store",
          headers: { Accept: "application/json" },
        });
        if (!response.ok) return;
        const payload = await response.json() as PublicSettings;
        if (!active || !payload || !("icon" in payload)) return;
        loaded = true;
        setEntryIcon(payload.icon ?? null);
        window.clearInterval(timer);
      } catch {
        // Retry while the entry remains mounted; a sleeping API is transient.
      } finally {
        inFlight = false;
      }
    };
    const timer = window.setInterval(() => { void loadPublicSettings(); }, 6_000);
    void loadPublicSettings();
    return () => { active = false; window.clearInterval(timer); };
  }, [apiBase]);

  const iconUrl = entryIcon ? apiBase + "/media/system/" + entryIcon.id + "/v" + entryIcon.version : "";

  async function acceptPin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    let verified = false;
    try {
      const response = await fetch(apiBase + "/admin-diagnostic/verify-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ pin: pinValue }),
      });
      const result = response.ok ? await response.json() as { success?: boolean } : null;
      verified = result?.success === true;
    } catch {
      // Failed verification returns silently to the current screen.
    }
    setPinValue("");
    setPinScreen(false);
    if (verified) setReviewMode(true);
  }

  if (reviewMode) return <AdminReviewMode onExit={() => { setReviewMode(false); setPinScreen(false); setPinValue(""); }} />;

  if (pinScreen) return (
    <main className="availability-screen availability-pin-screen">
      <section className="availability-panel availability-pin-panel">
        {iconUrl ? <img className="availability-pin-hero" src={iconUrl} alt="" /> : <div className="availability-pin-hero-fallback" aria-hidden="true">⚠</div>}
        <p className="availability-eyebrow">LEXIGRAPH · EXCLUSIVE ACCESS</p>
        <h1>Alyosha Exclusive!!!</h1>
        <p className="availability-pin-description">Ignore this ~ !</p>
        <form onSubmit={acceptPin}>
          <input className="availability-pin-input" type="text" autoComplete="off" value={pinValue} onChange={event => setPinValue(event.target.value)} placeholder="Ignore this ~ !" aria-label="PIN" />
          <button className="availability-refresh availability-pin-accept" type="submit">Accept <span aria-hidden="true">→</span></button>
        </form>
      </section>
    </main>
  );

  return (
    <button type="button" className="availability-hidden-entry" aria-label="Open exclusive availability preview" onClick={() => { setPinValue(""); setPinScreen(true); }}>
      {iconUrl ? <img src={iconUrl} alt="" /> : <span aria-hidden="true">⚠</span>}
    </button>
  );
}
