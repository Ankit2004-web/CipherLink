import { useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/app/providers/ThemeProvider.jsx";
import ColorLibrary from "@/features/chat/components/ai-theme/ColorLibrary.jsx";
import GradientEditor from "@/features/chat/components/ai-theme/GradientEditor.jsx";
import ProColorPicker from "@/features/chat/components/ai-theme/ProColorPicker.jsx";
import ThemeColorUsagePanel from "@/features/chat/components/ai-theme/ThemeColorUsagePanel.jsx";
import ThemeTokenEditor from "@/features/chat/components/ai-theme/ThemeTokenEditor.jsx";
import AppLivePreview from "@/features/chat/components/ai-theme/preview/AppLivePreview.jsx";
import ColorSuggestions from "@/features/chat/components/ai-theme/ColorSuggestions.jsx";
import { QUICK_PALETTES } from "@/shared/theme/colorLibrary.js";
import {
  loadRecentColors,
  paletteFitsMode,
  pushRecentColor,
  rankPresets,
} from "@/shared/theme/colorSuggestions.js";
import {
  TOKEN_BY_ID,
  pageIdForToken,
  tokensForPage,
} from "@/shared/theme/themeCatalog.js";
import {
  DEFAULT_AI_THEME,
  applyOverridesToTokens,
  canAddColor,
  canRemoveColor,
  deriveAiThemeTokens,
  normalizeHex,
  parseColor,
  saveAiTheme,
  validateAiThemeDraft,
} from "@/shared/theme/aiTheme.js";

const FALLBACK_SWATCHES = ["#6C63FF", "#00C6FF", "#FF45B5", "#22C55E", "#F59E0B"];

function cloneDraft(draft) {
  return {
    mode: draft.mode,
    colors: [...(draft.colors || [])],
    gradientType: draft.gradientType,
    gradientAngle: draft.gradientAngle,
    gradientRadialPosition: draft.gradientRadialPosition,
    overrides: { ...(draft.overrides || {}) },
  };
}

function draftsEqual(a, b) {
  return JSON.stringify(cloneDraft(a || DEFAULT_AI_THEME)) === JSON.stringify(cloneDraft(b || DEFAULT_AI_THEME));
}

function InfinitePaletteMark() {
  return (
    <div className="cl-ai-logo-mark" aria-hidden="true">
      <span className="cl-ai-logo-blob cl-ai-logo-blob-a" />
      <span className="cl-ai-logo-blob cl-ai-logo-blob-b" />
      <span className="cl-ai-logo-blob cl-ai-logo-blob-c" />
      <span className="cl-ai-logo-ring" />
    </div>
  );
}

function ThemeActions({ onUndo, onRedo, onSave, onApply, onReset, applyDisabled, canUndo, canRedo, unsaved }) {
  return (
    <div className="cl-ai-header-actions">
      {unsaved ? <span className="cl-ai-unsaved">Unsaved changes</span> : null}
      <button type="button" className="cl-ai-reset" onClick={onUndo} disabled={!canUndo}>
        Undo
      </button>
      <button type="button" className="cl-ai-reset" onClick={onRedo} disabled={!canRedo}>
        Redo
      </button>
      <button type="button" className="cl-ai-reset" onClick={onReset}>
        Reset
      </button>
      <button type="button" className="cl-ai-reset" onClick={onSave} disabled={applyDisabled}>
        Save Theme
      </button>
      <button type="button" className="cl-ai-apply" onClick={onApply} disabled={applyDisabled}>
        Apply Theme
      </button>
    </div>
  );
}

function draftFromTheme(theme) {
  const base = theme || DEFAULT_AI_THEME;
  return {
    mode: base.mode || "gradient",
    colors: [...(base.colors || DEFAULT_AI_THEME.colors)],
    gradientType: base.gradientType || DEFAULT_AI_THEME.gradientType,
    gradientAngle: base.gradientAngle ?? DEFAULT_AI_THEME.gradientAngle,
    gradientRadialPosition: base.gradientRadialPosition || DEFAULT_AI_THEME.gradientRadialPosition || "center",
    overrides: { ...(base.overrides || {}) },
  };
}

export default function AiThemeStudio() {
  const { preference, setPreference, aiTheme, setAiTheme, applyAiTheme, resetAiTheme } = useTheme();
  const [draft, setDraft] = useState(() => draftFromTheme(aiTheme));
  const [past, setPast] = useState([]);
  const [future, setFuture] = useState([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [previewDevice, setPreviewDevice] = useState("desktop");
  const [previewScheme, setPreviewScheme] = useState("auto");
  const [previewPage, setPreviewPage] = useState("login");
  const [selectMode, setSelectMode] = useState(false);
  const [selectedToken, setSelectedToken] = useState("login.signIn");
  const [tokenSearch, setTokenSearch] = useState("");
  const [recentColors, setRecentColors] = useState(() => loadRecentColors());
  const [solidFamily, setSolidFamily] = useState("All");
  const [solidMatchTheme, setSolidMatchTheme] = useState(true);
  const histTimer = useRef(null);
  const draftRef = useRef(draft);
  draftRef.current = draft;

  const derived = useMemo(() => {
    try {
      return deriveAiThemeTokens(draft);
    } catch {
      return deriveAiThemeTokens(DEFAULT_AI_THEME);
    }
  }, [draft]);
  const previewDerived = useMemo(() => {
    try {
      if (previewScheme === "light") return deriveAiThemeTokens(draft, { forceBaseMode: "light" });
      if (previewScheme === "dark") return deriveAiThemeTokens(draft, { forceBaseMode: "dark" });
      return derived;
    } catch {
      return derived;
    }
  }, [draft, derived, previewScheme]);
  const previewMerged = useMemo(
    () => applyOverridesToTokens(previewDerived.tokens, draft.overrides),
    [previewDerived.tokens, draft.overrides]
  );
  const validation = useMemo(() => validateAiThemeDraft(draft), [draft]);
  const unsaved = useMemo(() => !draftsEqual(draft, aiTheme), [draft, aiTheme]);
  const previewBaseMode = previewDerived.baseMode === "light" ? "light" : "dark";

  function rememberHistory(prev) {
    clearTimeout(histTimer.current);
    histTimer.current = setTimeout(() => {
      setPast((list) => [...list.slice(-39), cloneDraft(prev)]);
      setFuture([]);
    }, 280);
  }

  function updateDraft(updater) {
    setDraft((prev) => {
      const next = typeof updater === "function" ? updater(prev) : { ...prev, ...updater };
      rememberHistory(prev);
      return next;
    });
  }

  function handleUndo() {
    setPast((list) => {
      if (!list.length) return list;
      const prev = list[list.length - 1];
      setFuture((next) => [cloneDraft(draftRef.current), ...next]);
      setDraft(prev);
      return list.slice(0, -1);
    });
  }

  function handleRedo() {
    setFuture((list) => {
      if (!list.length) return list;
      const next = list[0];
      setPast((prev) => [...prev, cloneDraft(draftRef.current)]);
      setDraft(next);
      return list.slice(1);
    });
  }

  function updateMode(mode) {
    setError("");
    setMessage("");
    updateDraft((prev) => {
      if (mode === "solid") {
        return {
          ...prev,
          mode: "solid",
          colors: [normalizeHex(prev.colors[0]) || parseColor(prev.colors[0]) || "#6C63FF"],
        };
      }
      const colors = [...prev.colors.map((c) => normalizeHex(c) || parseColor(c)).filter(Boolean)];
      while (colors.length < 2) colors.push(colors[0] || "#6C63FF");
      return { ...prev, mode: "gradient", colors: colors.slice(0, 5) };
    });
  }

  function rememberColor(hex) {
    const next = normalizeHex(hex) || parseColor(hex);
    if (!next) return;
    setRecentColors((prev) => pushRecentColor(next, prev));
  }

  function updateColor(index, hex) {
    const next = normalizeHex(hex) || parseColor(hex);
    if (!next) return;
    rememberColor(next);
    updateDraft((prev) => {
      const colors = [...prev.colors];
      colors[index] = next;
      return { ...prev, colors };
    });
  }

  function addColor() {
    if (!canAddColor(draft.mode, draft.colors)) return;
    updateDraft((prev) => ({
      ...prev,
      colors: [...prev.colors, FALLBACK_SWATCHES[prev.colors.length % FALLBACK_SWATCHES.length]],
    }));
  }

  function removeColor(index) {
    if (!canRemoveColor(draft.mode, draft.colors)) return;
    updateDraft((prev) => ({
      ...prev,
      colors: prev.colors.filter((_, i) => i !== index),
    }));
  }

  function applyQuickPalette(preset) {
    updateDraft((prev) => ({
      ...prev,
      mode: preset.mode || "gradient",
      colors: [...preset.colors],
      gradientType: preset.gradientType || prev.gradientType,
      gradientAngle: preset.gradientAngle ?? prev.gradientAngle,
    }));
  }

  function applyGradientPreset(preset) {
    updateDraft((prev) => ({
      ...prev,
      mode: "gradient",
      colors: [...preset.colors],
      gradientType: preset.type === "conic" ? "conic" : preset.type,
      gradientAngle: preset.angle ?? prev.gradientAngle,
      gradientRadialPosition: preset.type === "radial" ? "center" : prev.gradientRadialPosition,
    }));
  }

  function handleOverrideChange(tokenId, hex) {
    if (hex) rememberColor(hex);
    updateDraft((prev) => {
      const overrides = { ...(prev.overrides || {}) };
      if (!hex) delete overrides[tokenId];
      else overrides[tokenId] = normalizeHex(hex) || parseColor(hex) || hex;
      return { ...prev, overrides };
    });
    setSelectedToken(tokenId);
  }

  function handleSelectToken(tokenId) {
    setSelectedToken(tokenId);
    const page = pageIdForToken(tokenId);
    if (page && page !== previewPage) setPreviewPage(page);
    setTokenSearch("");
  }

  useEffect(() => {
    setTokenSearch("");
  }, [previewPage]);

  useEffect(() => {
    const pageTokens = tokensForPage(previewPage);
    if (pageTokens.some((token) => token.id === selectedToken)) return;
    if (selectedToken?.startsWith("global.")) return;
    if (selectedToken?.startsWith("nav.") && ["chat", "calls", "status", "settings", "profile", "contact", "media"].some((id) => String(previewPage).startsWith(id))) {
      return;
    }
    setSelectedToken(pageTokens[0]?.id || "global.primary");
  }, [previewPage, selectedToken]);

  function handleApply() {
    const result = validateAiThemeDraft(draft);
    if (!result.ok) {
      setError(result.error);
      setMessage("");
      return;
    }
    setAiTheme(result.theme);
    const applied = applyAiTheme(result.theme);
    if (!applied?.ok) {
      setError(applied?.error || "Could not apply theme.");
      return;
    }
    setPreference("ai");
    setError("");
    setMessage("Custom theme applied across CipherLink.");
  }

  function handleSave() {
    const result = validateAiThemeDraft(draft);
    if (!result.ok) {
      setError(result.error);
      setMessage("");
      return;
    }
    saveAiTheme(result.theme);
    setAiTheme(result.theme);
    setError("");
    setMessage("Theme saved. Apply it to use it across CipherLink.");
  }

  function handleReset() {
    const prev = resetAiTheme();
    const next = draftFromTheme(DEFAULT_AI_THEME);
    setPast((list) => [...list, cloneDraft(draft)]);
    setFuture([]);
    setDraft(next);
    setError("");
    setMessage(`Reset to ${prev} theme.`);
  }

  const applyDisabled = !validation.ok;

  return (
    <section className="cl-ai-studio" aria-label="Infinite Palette">
      <header className="cl-ai-hero">
        <div className="cl-ai-hero-main">
          <InfinitePaletteMark />
          <div className="cl-ai-hero-text">
            <div className="cl-ai-title-row">
              <h3>Infinite Palette</h3>
              <span className="cl-ai-beta-badge">BETA</span>
            </div>
            <p className="cl-ai-hero-sub">
              Design every CipherLink screen. Pick a page, click a component, and paint it with any color.
            </p>
            <p className="cl-ai-info-pill">Your imagination. Any color. Infinite possibilities.</p>
          </div>
        </div>
        <ThemeActions
          onUndo={handleUndo}
          onRedo={handleRedo}
          onSave={handleSave}
          onApply={handleApply}
          onReset={handleReset}
          applyDisabled={applyDisabled}
          canUndo={past.length > 0}
          canRedo={future.length > 0}
          unsaved={unsaved}
        />
      </header>

      <div className="cl-ai-workspace">
        <div className="cl-ai-controls">
          <div className="cl-ai-card cl-ai-glass cl-ai-studio-select">
            <button
              type="button"
              className={`cl-ai-pref-row${preference === "ai" ? " selected" : ""}`}
              onClick={() => {
                setPreference("ai");
                setMessage("Infinite Palette selected.");
                setError("");
              }}
            >
              <span>
                <strong>Use Infinite Palette</strong>
                <small>Apply your saved custom colors across CipherLink</small>
              </span>
              <span className={`cl-ai-pref-radio${preference === "ai" ? " on" : ""}`} aria-hidden="true" />
            </button>
          </div>

          <div className="cl-ai-card cl-ai-glass cl-ai-type-card">
            <p className="cl-ai-block-title">Theme Type</p>
            <div className="cl-ai-type-grid" role="radiogroup" aria-label="Theme type">
              <button
                type="button"
                className={`cl-ai-type-option${draft.mode === "solid" ? " on" : ""}`}
                aria-pressed={draft.mode === "solid"}
                onClick={() => updateMode("solid")}
              >
                <span className="cl-ai-type-icon solid" aria-hidden="true" />
                <span className="cl-ai-type-copy">
                  <strong>SOLID</strong>
                  <small>Use a single color</small>
                </span>
              </button>
              <button
                type="button"
                className={`cl-ai-type-option${draft.mode === "gradient" ? " on" : ""}`}
                aria-pressed={draft.mode === "gradient"}
                onClick={() => updateMode("gradient")}
              >
                <span className="cl-ai-type-icon gradient" aria-hidden="true" />
                <span className="cl-ai-type-copy">
                  <strong>GRADIENT</strong>
                  <small>Blend multiple colors</small>
                </span>
              </button>
            </div>
          </div>

          {draft.mode === "solid" ? (
            <div className="cl-ai-card cl-ai-glass cl-ai-editor-card">
              <p className="cl-ai-block-title">Solid Color</p>
              <p className="cl-ai-block-sub">Pick any color from the entire spectrum</p>
              <ColorSuggestions
                appearanceMode={previewBaseMode}
                token={TOKEN_BY_ID["global.primary"]}
                values={previewMerged.values}
                palette={draft.colors}
                recent={recentColors}
                family={solidFamily}
                onFamilyChange={setSolidFamily}
                matchTheme={solidMatchTheme}
                onMatchThemeChange={setSolidMatchTheme}
                activeHex={draft.colors[0]}
                onPick={(hex) => updateColor(0, hex)}
              />
              <ProColorPicker
                value={draft.colors[0] || "#6C63FF"}
                onChange={(hex) => updateColor(0, hex)}
                contrastAgainst={previewMerged.values?.["global.background"]}
              />
              <ColorLibrary
                activeHex={draft.colors[0]}
                onPick={(hex) => updateColor(0, hex)}
                family={solidFamily}
                onFamilyChange={setSolidFamily}
              />
            </div>
          ) : (
            <div className="cl-ai-card cl-ai-glass cl-ai-editor-card">
              <GradientEditor
                colors={draft.colors}
                gradientType={draft.gradientType || "linear"}
                gradientAngle={draft.gradientAngle ?? 135}
                gradientRadialPosition={draft.gradientRadialPosition || "center"}
                onColorChange={updateColor}
                onAddColor={addColor}
                onRemoveColor={removeColor}
                onTypeChange={(gradientType) => updateDraft((p) => ({ ...p, gradientType }))}
                onAngleChange={(gradientAngle) => updateDraft((p) => ({ ...p, gradientAngle }))}
                onRadialPositionChange={(gradientRadialPosition) =>
                  updateDraft((p) => ({ ...p, gradientRadialPosition }))
                }
                onApplyPreset={applyGradientPreset}
                appearanceMode={previewBaseMode}
              />
            </div>
          )}

          <div className="cl-ai-card cl-ai-glass cl-ai-quick-palettes">
            <p className="cl-ai-block-title">Quick Palettes</p>
            <p className="cl-ai-block-sub">One-click inspiration — updates your draft instantly</p>
            <div className="cl-ai-quick-grid">
              {rankPresets(QUICK_PALETTES, previewBaseMode).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={`cl-ai-quick-card${paletteFitsMode(preset.colors, previewBaseMode) ? " recommended" : ""}`}
                  onClick={() => applyQuickPalette(preset)}
                >
                  <span className="cl-ai-quick-swatches">
                    {preset.colors.slice(0, 5).map((c) => (
                      <span key={c} style={{ background: c }} />
                    ))}
                  </span>
                  <span className="cl-ai-quick-label">
                    {preset.label}
                    {paletteFitsMode(preset.colors, previewBaseMode) ? " · rec" : ""}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="cl-ai-card cl-ai-glass cl-ai-editor-card">
            <p className="cl-ai-block-title">Page colors</p>
            <p className="cl-ai-block-sub">
              Global tokens stay available on every screen. Page groups follow the Live Preview.
            </p>
            <ThemeTokenEditor
              page={previewPage}
              selectedToken={selectedToken}
              onSelectToken={handleSelectToken}
              values={previewMerged.values}
              overrides={draft.overrides}
              onOverrideChange={handleOverrideChange}
              search={tokenSearch}
              onSearchChange={setTokenSearch}
              appearanceMode={previewBaseMode}
              palette={draft.colors}
              recent={recentColors}
            />
          </div>

          <div className="cl-ai-feedback">
            {derived.warning ? <p className="cl-ai-warning">{derived.warning}</p> : null}
            {!validation.ok ? <p className="cl-ai-error">{validation.error}</p> : null}
            {error ? <p className="cl-ai-error">{error}</p> : null}
            {message ? <p className="cl-ai-ok">{message}</p> : null}
          </div>

          <div className="cl-ai-studio-actions">
            <ThemeActions
              onUndo={handleUndo}
              onRedo={handleRedo}
              onSave={handleSave}
              onApply={handleApply}
              onReset={handleReset}
              applyDisabled={applyDisabled}
              canUndo={past.length > 0}
              canRedo={future.length > 0}
              unsaved={unsaved}
            />
          </div>
        </div>

        <aside className="cl-ai-preview-panel">
          <div className="cl-ai-card cl-ai-glass cl-ai-preview-card">
            <p className="cl-ai-block-title">Live Preview</p>
            <p className="cl-ai-block-sub">
              Real CipherLink pages, isolated from your live session until you apply.
            </p>

            <div className="cl-ai-preview-toolbar">
              <div className="cl-ai-preview-devices" role="radiogroup" aria-label="Preview device">
                {["desktop", "tablet", "mobile"].map((id) => (
                  <button
                    key={id}
                    type="button"
                    className={`cl-ai-preview-toggle${previewDevice === id ? " on" : ""}`}
                    aria-pressed={previewDevice === id}
                    onClick={() => setPreviewDevice(id)}
                  >
                    {id.charAt(0).toUpperCase() + id.slice(1)}
                  </button>
                ))}
              </div>
              <div className="cl-ai-preview-scheme" role="radiogroup" aria-label="Preview color scheme">
                {[
                  { id: "auto", label: previewScheme === "auto" ? `Auto — ${previewBaseMode}` : "Auto" },
                  { id: "light", label: "Light" },
                  { id: "dark", label: "Dark" },
                ].map(({ id, label }) => (
                  <button
                    key={id}
                    type="button"
                    className={`cl-ai-preview-toggle${previewScheme === id ? " on" : ""}`}
                    aria-pressed={previewScheme === id}
                    onClick={() => setPreviewScheme(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <label className={`cl-ai-select-mode${selectMode ? " on" : ""}`}>
              <input
                type="checkbox"
                checked={selectMode}
                onChange={(e) => setSelectMode(e.target.checked)}
              />
              Select component
            </label>

            <AppLivePreview
              page={previewPage}
              onPageChange={setPreviewPage}
              tokens={previewMerged.tokens}
              device={previewDevice}
              previewMode={draft.mode}
              scheme={previewScheme === "auto" ? previewBaseMode : previewScheme}
              selectMode={selectMode}
              selectedToken={selectedToken}
              onSelectToken={handleSelectToken}
            />
          </div>

          <div className="cl-ai-card cl-ai-glass cl-ai-usage-panel">
            <ThemeColorUsagePanel
              page={previewPage}
              selectedToken={selectedToken}
              onSelectToken={handleSelectToken}
              values={previewMerged.values}
              overrides={draft.overrides}
              onOverrideChange={handleOverrideChange}
              search={tokenSearch}
              onSearchChange={setTokenSearch}
            />
          </div>
        </aside>
      </div>
    </section>
  );
}
