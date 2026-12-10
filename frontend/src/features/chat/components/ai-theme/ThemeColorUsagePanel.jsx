import { useEffect, useMemo, useState } from "react";
import ProColorPicker from "@/features/chat/components/ai-theme/ProColorPicker.jsx";
import {
  GLOBAL_TOKENS,
  TOKEN_BY_ID,
  USAGE_FILTERS,
  groupsForTokens,
  inheritOptionLabel,
  pageLabel,
  pageUsageStats,
  propertyLabel,
  searchPageTokens,
  tokenMatchesFilter,
  tokensForPage,
  uniqueTokens,
} from "@/shared/theme/themeCatalog.js";
import { pageLabelForToken, usageSummary } from "@/shared/theme/colorSuggestions.js";

function UsageCard({ token, color, custom, selected, onSelect }) {
  return (
    <button
      type="button"
      className={`cl-ai-usage-card${selected ? " on" : ""}`}
      data-token-id={token.id}
      onClick={() => onSelect(token.id)}
    >
      <span className="cl-ai-usage-swatch" style={{ background: color || "#6C63FF" }} />
      <div className="cl-ai-usage-meta">
        <span className="cl-ai-usage-name">{token.label}</span>
        <span className="cl-ai-usage-hex">{color || "—"}</span>
        <span className="cl-ai-usage-token">{token.id}</span>
        <span className="cl-ai-usage-count">{custom ? "Custom" : inheritOptionLabel(token) || "Theme token"}</span>
      </div>
    </button>
  );
}

function GroupBlock({ title, tokens, values, overrides, selectedToken, onSelect, open, onToggle }) {
  if (!tokens.length) return null;
  return (
    <section className="cl-ai-usage-group">
      <button type="button" className="cl-ai-usage-group-head" onClick={onToggle} aria-expanded={open}>
        <span>{open ? "▼" : "▶"} {title}</span>
        <em>{tokens.length}</em>
      </button>
      {open ? (
        <div className="cl-ai-usage-grid">
          {tokens.map((token) => (
            <UsageCard
              key={token.id}
              token={token}
              color={values?.[token.id]}
              custom={Boolean(overrides?.[token.id])}
              selected={selectedToken === token.id}
              onSelect={onSelect}
            />
          ))}
        </div>
      ) : null}
    </section>
  );
}

export default function ThemeColorUsagePanel({
  page,
  selectedToken,
  onSelectToken,
  values = {},
  overrides = {},
  onOverrideChange,
  search = "",
  onSearchChange,
}) {
  const pageTokens = useMemo(() => uniqueTokens(tokensForPage(page)), [page]);
  const groups = useMemo(() => groupsForTokens(pageTokens), [pageTokens]);
  const [filter, setFilter] = useState("All");
  const [openGroups, setOpenGroups] = useState(() => new Set(["Global", ...groups]));
  const stats = useMemo(() => pageUsageStats(page, overrides), [page, overrides]);
  const selected = TOKEN_BY_ID[selectedToken];
  const selectedValue = values?.[selected?.id] || "";
  const isCustom = Boolean(overrides?.[selected?.id]);
  const inheritLabel = inheritOptionLabel(selected);
  const usage = useMemo(() => usageSummary(selected?.id, overrides), [selected?.id, overrides]);
  const pageName = pageLabel(page);

  useEffect(() => {
    setOpenGroups(new Set(["Global", ...groupsForTokens(tokensForPage(page))]));
    setFilter("All");
  }, [page]);

  useEffect(() => {
    if (!selected?.id) return;
    const node = document.querySelector(`.cl-ai-usage-panel [data-token-id="${selected.id}"]`);
    node?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    const group = selected.id.startsWith("global.") ? "Global" : selected.group || "Global";
    setOpenGroups((prev) => new Set([...prev, group]));
  }, [selected?.id]);

  const query = search.trim();
  const searched = useMemo(
    () => uniqueTokens(query ? searchPageTokens(query, page) : [...GLOBAL_TOKENS, ...pageTokens]),
    [query, page, pageTokens]
  );
  const visible = useMemo(
    () => searched.filter((token) => tokenMatchesFilter(token, filter)),
    [searched, filter]
  );
  const visibleGlobals = visible.filter((token) => token.id.startsWith("global."));
  const visiblePage = visible.filter((token) => !token.id.startsWith("global."));
  const availableFilters = useMemo(
    () =>
      USAGE_FILTERS.filter(
        (item) => item.id === "All" || searched.some((token) => tokenMatchesFilter(token, item.id))
      ),
    [searched]
  );

  function toggleGroup(name) {
    setOpenGroups((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  }

  function expandAll() {
    setOpenGroups(new Set(["Global", ...groups]));
  }

  function collapseAll() {
    setOpenGroups(new Set());
  }

  return (
    <div className="cl-ai-usage-panel-inner">
      <div className="cl-ai-usage-head">
        <p className="cl-ai-block-title">Theme Color Usage</p>
        <p className="cl-ai-usage-page">{pageName}</p>
        <p className="cl-ai-block-sub">Customize colors for components on this page.</p>
        <p className="cl-ai-usage-stats">
          Components: {stats.components} · Custom: {stats.custom} · Inherited: {stats.inherited}
        </p>
      </div>

      <label className="cl-ai-token-search">
        <span className="cl-visually-hidden">Search components</span>
        <input
          value={search}
          onChange={(e) => onSearchChange?.(e.target.value)}
          placeholder="Search components…"
        />
      </label>

      <div className="cl-ai-usage-filters" role="tablist" aria-label="Component type">
        {availableFilters.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={filter === item.id}
            className={`cl-ai-library-cat${filter === item.id ? " on" : ""}`}
            onClick={() => setFilter(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="cl-ai-usage-expand">
        <button type="button" onClick={expandAll}>Expand all</button>
        <button type="button" onClick={collapseAll}>Collapse all</button>
      </div>

      {query || filter !== "All" ? (
        <div className="cl-ai-usage-grid">
          {visible.length ? (
            visible.map((token) => (
              <UsageCard
                key={token.id}
                token={token}
                color={values?.[token.id]}
                custom={Boolean(overrides?.[token.id])}
                selected={selectedToken === token.id}
                onSelect={onSelectToken}
              />
            ))
          ) : (
            <p className="cl-ai-block-sub">No matching components on {pageName}.</p>
          )}
        </div>
      ) : (
        <>
          <GroupBlock
            title="Global"
            tokens={visibleGlobals}
            values={values}
            overrides={overrides}
            selectedToken={selectedToken}
            onSelect={onSelectToken}
            open={openGroups.has("Global")}
            onToggle={() => toggleGroup("Global")}
          />
          {groups.map((group) => (
            <GroupBlock
              key={group}
              title={group}
              tokens={visiblePage.filter((token) => token.group === group)}
              values={values}
              overrides={overrides}
              selectedToken={selectedToken}
              onSelect={onSelectToken}
              open={openGroups.has(group)}
              onToggle={() => toggleGroup(group)}
            />
          ))}
        </>
      )}

      {selected ? (
        <div className="cl-ai-usage-selected">
          <p className="cl-ai-block-title">{selected.label}</p>
          <p className="cl-ai-block-sub">
            Component · {selected.label}
          </p>
          <p className="cl-ai-block-sub">
            Property · {propertyLabel(selected)}
          </p>
          <p className="cl-ai-usage-current">Current color · {selectedValue || "—"}</p>
          {selected.usedIn?.length ? (
            <p className="cl-ai-block-sub">
              Used in: {selected.usedIn.join(" · ")}
              {selected.reusable ? " · reusable component" : ""}
            </p>
          ) : null}
          {usage.count ? (
            <p className="cl-ai-block-sub">
              Shared with {usage.count} component{usage.count === 1 ? "" : "s"}
              {usage.pages.length ? ` · ${usage.pages.join(", ")}` : ""}
            </p>
          ) : (
            <p className="cl-ai-block-sub">{pageLabelForToken(selected.id)}</p>
          )}
          {inheritLabel ? (
            <div className="cl-ai-inherit-row" role="radiogroup" aria-label="Token source">
              <button
                type="button"
                className={`cl-ai-inherit-opt${!isCustom ? " on" : ""}`}
                aria-pressed={!isCustom}
                onClick={() => onOverrideChange?.(selected.id, null)}
              >
                {inheritLabel}
              </button>
              <button
                type="button"
                className={`cl-ai-inherit-opt${isCustom ? " on" : ""}`}
                aria-pressed={isCustom}
                onClick={() => onOverrideChange?.(selected.id, selectedValue)}
              >
                Custom color
              </button>
            </div>
          ) : (
            <p className="cl-ai-block-sub">Global token. Page components can inherit it or override it.</p>
          )}
          <ProColorPicker
            compact
            value={selectedValue || "#6C63FF"}
            onChange={(hex) => onOverrideChange?.(selected.id, hex)}
            contrastAgainst={values?.["global.surface"] || values?.["global.background"]}
          />
        </div>
      ) : null}
    </div>
  );
}
