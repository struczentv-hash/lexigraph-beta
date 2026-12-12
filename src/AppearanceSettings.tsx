import { useState } from "react";
import type { CSSProperties } from "react";
import { ACCENT_PRESETS, contrastRatio, contrastingTextColor, getAppearancePreviewForAccent, isHexColor, type AppearancePreferences } from "./appearance";
type Props = { settings: AppearancePreferences; onPreview: (next: AppearancePreferences) => void; onSave: (next: AppearancePreferences) => Promise<void> };
export default function AppearanceSettings({ settings, onPreview, onSave }: Props) {
  const [draft, setDraft] = useState(settings);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  function update(next: AppearancePreferences) { setDraft(next); onPreview(next); setError(""); setNotice(""); }
  async function save() {
    setSaving(true); setError(""); setNotice("");
    try { await onSave(draft); setNotice("Appearance preferences saved to your account."); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to save appearance preferences."); }
    finally { setSaving(false); }
  }
  const validAccent = isHexColor(draft.accentColor);
  const canvas = draft.mode === "light" ? "#f4f6fb" : "#0b1020";
  const contrast = validAccent ? contrastRatio(draft.accentColor, canvas) : 0;
  const textContrast = validAccent ? contrastRatio(draft.accentColor, contrastingTextColor(draft.accentColor)) : 0;
  return <>
    <div className="page-heading"><div><p className="eyebrow">PERSONALIZATION</p><h1>Appearance</h1><p>Adjust the visual theme for your account. Changes preview immediately and are saved across your devices.</p></div></div>
    <div className="appearance-layout">
      <section className="content-card appearance-card">
        <p className="eyebrow">COLOR MODE</p><h2>Choose your theme</h2>
        <div className="appearance-mode-grid" role="group" aria-label="Color mode">
          <button type="button" className={draft.mode === "dark" ? "appearance-mode-option selected" : "appearance-mode-option"} aria-pressed={draft.mode === "dark"} onClick={() => update({ ...draft, mode: "dark" })}><span className="appearance-mode-preview dark-preview"><i /><i /><i /></span><strong>Dark</strong><small>Original Dark Navy palette</small></button>
          <button type="button" className={draft.mode === "light" ? "appearance-mode-option selected" : "appearance-mode-option"} aria-pressed={draft.mode === "light"} onClick={() => update({ ...draft, mode: "light" })}><span className="appearance-mode-preview light-preview"><i /><i /><i /></span><strong>Light</strong><small>Bright, low-glare surfaces</small></button>
        </div>
        <div className="appearance-section-divider" />
        <p className="eyebrow">ACCENT COLOR</p><h2>Make it yours</h2>
        <div className="accent-presets" role="group" aria-label="Accent color presets">
          {ACCENT_PRESETS.map(preset => <button type="button" key={preset.value} className={draft.accentColor === preset.value ? "accent-swatch selected" : "accent-swatch"} style={{ "--swatch": preset.value } as CSSProperties} aria-label={preset.name} aria-pressed={draft.accentColor === preset.value} onClick={() => update({ ...draft, accentColor: preset.value })}><span /></button>)}
        </div>
        <label className="field appearance-hex-field"><span>Custom HEX color</span><div className="appearance-hex-row"><input aria-label="Accent color picker" type="color" value={validAccent ? draft.accentColor : "#a5b4fc"} onChange={event => update({ ...draft, accentColor: event.target.value })} /><input aria-label="Accent HEX value" value={draft.accentColor} maxLength={7} spellCheck={false} onChange={event => { const value = event.target.value; const next = { ...draft, accentColor: value }; setDraft(next); setError(""); setNotice(""); const preview = getAppearancePreviewForAccent(draft, value); if (preview) onPreview(preview); }} onBlur={() => { if (isHexColor(draft.accentColor)) update({ ...draft, accentColor: draft.accentColor.toLowerCase() }); }} /><small>Enter a six-digit HEX value, for example #A5B4FC.</small></div></label>
        <div className="contrast-audit" role="status" aria-live="polite"><strong>Contrast check</strong>{!validAccent ? <p className="form-error">Enter a valid six-digit HEX color before saving.</p> : <p>{contrast.toFixed(2)}:1 accent-to-canvas contrast. {contrast >= 3 ? "Meets the 3:1 non-text UI indicator reference." : "Below 3:1; the accent may be difficult to distinguish."} Text-on-accent: {textContrast.toFixed(2)}:1. This is a preliminary indicator, not a complete accessibility audit.</p>}</div>
        {error && <p className="form-error" role="alert">{error}</p>}{notice && <p className="notice-banner" role="status">{notice}</p>}
        <div className="appearance-actions"><button type="button" className="quiet-button" onClick={() => update({ mode: "dark", accentColor: "#a5b4fc" })}>Reset preview</button><button type="button" className="primary-button" disabled={saving || !validAccent} onClick={() => void save()}>{saving ? "Saving…" : "Save appearance"}</button></div>
      </section>
      <aside className="content-card appearance-preview-card"><p className="eyebrow">LIVE PREVIEW</p><h2>Workspace preview</h2><div className="appearance-preview-window"><div className="appearance-preview-top"><span className="appearance-preview-mark">L</span><strong>Lexigraph</strong><span className="appearance-preview-dot" /></div><div className="appearance-preview-body"><small>VOCABULARY</small><h3>Abundant</h3><p>Meaning details remain readable in both themes.</p><div className="appearance-preview-chip">ADJECTIVE</div><button type="button">Selected item</button></div></div><p className="helper-text">Graph relationship colors remain distinct and are not replaced by the accent color.</p></aside>
    </div>
  </>;
}
