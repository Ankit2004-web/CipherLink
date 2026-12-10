import { useEffect, useMemo, useState } from "react";
import ColorLibrary from "@/features/chat/components/ai-theme/ColorLibrary.jsx";
import ColorSuggestions from "@/features/chat/components/ai-theme/ColorSuggestions.jsx";
import ProColorPicker from "@/features/chat/components/ai-theme/ProColorPicker.jsx";
import { pageLabelForToken, usageSummary } from "@/shared/theme/colorSuggestions.js";
import {
  GLOBAL_TOKENS,
  TOKEN_BY_ID,
  groupsForTokens,
  inheritOptionLabel,
  searchThemeTokens,
  tokensForPage,
} from "@/shared/theme/themeCatalog.js";

function TokenRow({ token, value, custom, selected, onSelect }) {
  return (
    <button
      type="button"
      className={`cl-ai-token-row${selected ? " on" : ""}`}
      data-token-id={token.id}
      onClick={() => onSelect(token.id)}
    >
      <span className="cl-ai-token-swatch" style={{ background: value || "#6C63FF" }} />
      <span className="cl-ai-token-copy">
        <strong>{token.label}</strong>
        <small>{custom ? "Custom" : inheritOptionLabel(token) || "Theme token"}</small>
      </span>
    </button>
  );
}

export default function ThemeTokenEditor({
  page,
  selectedToken,
  onSelectToken,
  values,
  overrides,
  onOverrideChange,
  search,
  onSearchChange,
  appearanceMode = "dark",
  palette = [],
  recent = [],
}) {
  const [family, setFamily] = useState("All");
  const [matchTheme, setMatchTheme] = useState(true);
  const pageTokens = useMemo(() => tokensForPage(page), [page]);
  const groups = useMemo(() => groupsForTokens(pageTokens), [pageTokens]);
  const hits = useMemo(() => searchThemeTokens(search, page), [search, page]);
  const selected = TOKEN_BY_ID[selectedToken] || pageTokens[0] || GLOBAL_TOKENS[0];
  const selectedValue = values?.[selected?.id] || "#6C63FF";
  const isCustom = Boolean(overrides?.[selected?.id]);
  const inheritLabel = inheritOptionLabel(selected);
  const usage = useMemo(() => usageSummary(selected?.id, overrides), [selected?.id, overrides]);

  useEffect(() => {
    if (!selected?.id) return;
    const node = document.querySelector(`[data-token-id="${selected.id}"]`);
    node?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [selected?.id]);

  useEffect(() => {
    setFamily("All");
  }, [selected?.id, appearanceMode]);

  return (
    <div className="cl-ai-token-editor">
      <label className="cl-ai-token-search">
        <span className="cl-visually-hidden">Search components or colors</span>
        <input
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search components or colors…"
        />
      </label>

      {search.trim() ? (
        <div className="cl-ai-token-hits">
          {hits.length ? (
            hits.map((token) => (
              <TokenRow
                key={token.id}
                token={token}
                value={values?.[token.id]}
                custom={Boolean(overrides?.[token.id])}
                selected={selected?.id === token.id}
                onSelect={onSelectToken}
              />
            ))
          ) : (
            <p className="cl-ai-block-sub">No matching components.</p>
          )}
        </div>
      ) : (
        <>
          <div className="cl-ai-token-group">
            <p className="cl-ai-block-title">Global</p>
            {GLOBAL_TOKENS.map((token) => (
              <TokenRow
                key={token.id}
                token={token}
                value={values?.[token.id]}
                custom={Boolean(overrides?.[token.id])}
                selected={selected?.id === token.id}
                onSelect={onSelectToken}
              />
            ))}
          </div>
          {groups.map((group) => (
            <div key={group} className="cl-ai-token-group">
              <p className="cl-ai-block-title">{group}</p>
              {pageTokens
                .filter((token) => token.group === group)
                .map((token) => (
                  <TokenRow
                    key={token.id}
                    token={token}
                    value={values?.[token.id]}
                    custom={Boolean(overrides?.[token.id])}
                    selected={selected?.id === token.id}
                    onSelect={onSelectToken}
                  />
                ))}
            </div>
          ))}
        </>
      )}

      {selected ? (
        <div className="cl-ai-token-detail" data-token-id={selected.id}>
          <p className="cl-ai-block-title">{selected.label}</p>
          <p className="cl-ai-block-sub">{selected.group} · {selected.id}</p>
          {usage.count ? (
            <div className="cl-ai-token-usage">
              <p>
                Used in {usage.count} component{usage.count === 1 ? "" : "s"}
                {usage.pages.length ? ` · ${usage.pages.join(", ")}` : ""}
              </p>
              <ul>
                {usage.using.slice(0, 8).map((token) => (
                  <li key={token.id}>
                    <button type="button" onClick={() => onSelectToken(token.id)}>
                      {pageLabelForToken(token.id)} → {token.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {inheritLabel ? (
            <div className="cl-ai-inherit-row" role="radiogroup" aria-label="Token source">
              <button
                type="button"
                className={`cl-ai-inherit-opt${!isCustom ? " on" : ""}`}
                aria-pressed={!isCustom}
                onClick={() => onOverrideChange(selected.id, null)}
              >
                {inheritLabel}
              </button>
              <button
                type="button"
                className={`cl-ai-inherit-opt${isCustom ? " on" : ""}`}
                aria-pressed={isCustom}
                onClick={() => onOverrideChange(selected.id, selectedValue)}
              >
                Custom
              </button>
            </div>
          ) : (
            <p className="cl-ai-block-sub">This is a global token. Component colors can inherit it or override it.</p>
          )}
          <ColorSuggestions
            appearanceMode={appearanceMode}
            token={selected}
            values={values}
            palette={palette}
            recent={recent}
            family={family}
            onFamilyChange={setFamily}
            matchTheme={matchTheme}
            onMatchThemeChange={setMatchTheme}
            activeHex={selectedValue}
            overrides={overrides}
            onPick={(hex) => onOverrideChange(selected.id, hex)}
          />
          <ProColorPicker
            compact
            value={selectedValue}
            onChange={(hex) => onOverrideChange(selected.id, hex)}
            contrastAgainst={values?.["global.surface"] || values?.["global.background"]}
          />
          <ColorLibrary
            activeHex={selectedValue}
            onPick={(hex) => onOverrideChange(selected.id, hex)}
            family={family}
            onFamilyChange={setFamily}
          />
          {isCustom ? (
            <button type="button" className="cl-ai-token-reset" onClick={() => onOverrideChange(selected.id, null)}>
              Reset component
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
