import { useMemo, useState } from "react";
import {
  COLOR_FAMILY_FILTERS,
  contrastReport,
  getSuggestedColors,
} from "@/shared/theme/colorSuggestions.js";
import {
  TOKEN_BY_ID,
  contrastAgainstTokenId,
  inferTokenRole,
  pageIdForToken,
  usageForToken,
} from "@/shared/theme/themeCatalog.js";
import { normalizeHex } from "@/shared/theme/aiTheme.js";

function SwatchRow({ colors, activeHex, onPick, against }) {
  const active = normalizeHex(activeHex);
  return (
    <div className="cl-ai-suggest-row">
      {colors.map((hex) => {
        const report = against ? contrastReport(hex, against) : null;
        return (
          <button
            key={hex}
            type="button"
            className={`cl-ai-suggest-swatch${active === hex ? " on" : ""}`}
            style={{ background: hex }}
            title={report ? `${hex} · ${report.label}` : hex}
            onClick={() => onPick(hex)}
          >
            {active === hex ? <span className="cl-ai-suggest-check">✓</span> : null}
          </button>
        );
      })}
    </div>
  );
}

export default function ColorSuggestions({
  token,
  values = {},
  appearanceMode = "dark",
  existingPalette,
  palette,
  recents,
  recent,
  currentColor,
  activeHex,
  onPick,
  overrides = {},
  family: familyProp,
  onFamilyChange,
  matchTheme = true,
  onMatchThemeChange,
}) {
  const [internalFamily, setInternalFamily] = useState("All");
  const family = familyProp || internalFamily;
  const setFamily = onFamilyChange || setInternalFamily;
  const paletteColors = existingPalette || palette || [];
  const recentColors = recents || recent || [];
  const selectedHex = currentColor || activeHex;
  const againstId = contrastAgainstTokenId(token);
  const against = values[againstId] || values["global.background"];
  const result = useMemo(
    () =>
      getSuggestedColors({
        appearanceMode,
        token,
        values,
        contrastAgainst: against,
        backgroundColor: values["global.background"],
        existingPalette: matchTheme ? paletteColors : [],
        currentColor: selectedHex,
        family,
        recents: recentColors,
      }),
    [appearanceMode, token, against, values, paletteColors, selectedHex, family, recentColors, matchTheme]
  );

  const usage = useMemo(() => usageForToken(token?.id, overrides), [token?.id, overrides]);
  const role = inferTokenRole(token);
  const contrast = result.currentContrast;

  const relation = [
    ["Background", values["global.background"]],
    ["Surface", values["global.surface"]],
    ["Text", values["global.text"]],
    ["Border", values["global.border"]],
  ].filter(([, hex]) => hex);

  return (
    <div className="cl-ai-suggestions">
      <div className="cl-ai-suggest-toolbar">
        <label className={`cl-ai-match-theme${matchTheme ? " on" : ""}`}>
          <input
            type="checkbox"
            checked={matchTheme}
            onChange={(e) => onMatchThemeChange?.(e.target.checked)}
            disabled={!onMatchThemeChange}
          />
          Match my theme
        </label>
        <p className="cl-ai-suggest-mode">
          {appearanceMode === "light" ? "Suggested for Light" : "Suggested for Dark"}
        </p>
      </div>
      {contrast ? (
        <div className={`cl-ai-contrast${contrast.warn ? " warn" : contrast.ok ? " ok" : ""}`}>
          <span>
            Contrast with {TOKEN_BY_ID[againstId]?.label || "background"}
            <strong> {contrast.label}</strong>
          </span>
          <span>{contrast.warn ? "⚠ Low contrast" : `✓ ${contrast.status}`}</span>
        </div>
      ) : null}

      {relation.length ? (
        <div className="cl-ai-relation">
          <p className="cl-ai-block-sub">Theme</p>
          <div className="cl-ai-relation-row">
            {relation.map(([label, hex]) => (
              <span key={label} className="cl-ai-relation-chip">
                <i style={{ background: hex }} />
                {label} {hex}
              </span>
            ))}
          </div>
        </div>
      ) : null}

      {usage.length ? (
        <div className="cl-ai-token-usage">
          <p className="cl-ai-block-sub">
            Used in {usage.length} component{usage.length === 1 ? "" : "s"}
            {overrides[token?.id] ? " · this token is customized" : ""}
          </p>
          <ul>
            {usage.slice(0, 8).map((item) => (
              <li key={item.id}>
                {pageIdForToken(item.id) || item.group} → {item.label}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="cl-ai-family-filters" role="tablist" aria-label="Color family">
        {COLOR_FAMILY_FILTERS.map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={family === id}
            className={`cl-ai-library-cat${family === id ? " on" : ""}`}
            onClick={() => setFamily(id)}
          >
            {id}
          </button>
        ))}
      </div>

      <p className="cl-ai-suggest-role">Suggestions for {token?.label || role}</p>

      {result.groups.map((group) => (
        <div key={group.id} className="cl-ai-suggest-group">
          <p className="cl-ai-block-title">{group.title}</p>
          {group.id === "smart" && result.reasons?.length ? (
            <ul className="cl-ai-smart-reasons">
              {result.reasons.map((reason) => (
                <li key={reason}>✓ {reason}</li>
              ))}
            </ul>
          ) : null}
          <SwatchRow colors={group.colors} activeHex={selectedHex} onPick={onPick} against={against} />
        </div>
      ))}
    </div>
  );
}
