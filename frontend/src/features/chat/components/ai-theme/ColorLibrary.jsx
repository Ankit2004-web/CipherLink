import { useMemo, useState } from "react";
import { COLOR_LIBRARY } from "@/shared/theme/colorLibrary.js";
import { COLOR_FAMILY_FILTERS, matchesColorFamily } from "@/shared/theme/colorSuggestions.js";
import { normalizeHex } from "@/shared/theme/aiTheme.js";

export default function ColorLibrary({ activeHex, onPick, family: familyProp, onFamilyChange }) {
  const [internalFamily, setInternalFamily] = useState("All");
  const [query, setQuery] = useState("");
  const family = familyProp || internalFamily;
  const setFamily = onFamilyChange || setInternalFamily;
  const active = normalizeHex(activeHex);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return COLOR_LIBRARY.filter((item) => {
      if (!matchesColorFamily(item.hex, family)) return false;
      if (!q) return true;
      const hueWords = q.replace("#", "");
      return (
        item.hex.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        family.toLowerCase().includes(q) ||
        item.hex.toLowerCase().includes(`#${hueWords}`)
      );
    });
  }, [family, query]);

  return (
    <div className="cl-ai-library">
      <div className="cl-ai-library-head">
        <div className="cl-ai-library-title-row">
          <p className="cl-ai-block-title">Color Library</p>
          <label className="cl-ai-library-select-wrap">
            <span className="cl-visually-hidden">Family filter</span>
            <select
              className="cl-ai-library-select"
              value={family}
              onChange={(e) => setFamily(e.target.value)}
              aria-label="Color family"
            >
              {COLOR_FAMILY_FILTERS.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>
        </div>
        <input
          type="search"
          className="cl-ai-library-search"
          placeholder="Search colors (e.g. blue, teal, #FF0000)..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search color library"
        />
      </div>

      <div className="cl-ai-library-cats" role="tablist" aria-label="Color families">
        {COLOR_FAMILY_FILTERS.map((cat) => (
          <button
            key={cat}
            type="button"
            role="tab"
            aria-selected={family === cat}
            className={`cl-ai-library-cat${family === cat ? " on" : ""}`}
            onClick={() => setFamily(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="cl-ai-library-grid" role="listbox" aria-label="Color swatches">
        {filtered.slice(0, 320).map((item) => (
          <button
            key={`${item.hex}-${item.category}`}
            type="button"
            role="option"
            aria-selected={active === item.hex}
            className={`cl-ai-library-swatch${active === item.hex ? " on" : ""}`}
            style={{ background: item.hex }}
            title={`${item.hex} · ${item.category}`}
            onClick={() => onPick(item.hex)}
          >
            {active === item.hex ? (
              <svg className="cl-ai-swatch-check" viewBox="0 0 16 16" aria-hidden="true">
                <path
                  d="M3.5 8.5L6.5 11.5L12.5 4.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            ) : null}
          </button>
        ))}
      </div>
      {filtered.length > 320 ? (
        <p className="cl-ai-library-more">{filtered.length - 320} more — refine search to narrow</p>
      ) : null}
    </div>
  );
}
