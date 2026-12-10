import { useEffect, useId, useRef, useState } from "react";
import { STICKER_PACKS, searchStickers } from "./stickerPacks";
import {
  getFavoriteStickerIds,
  getRecentStickerIds,
  pushRecentSticker,
  toggleFavoriteSticker,
} from "./stickerStorage";

function StickerSearch({ value, onChange, onEscape }) {
  const id = useId();
  return (
    <div className="cl-sticker-search">
      <label className="sr-only" htmlFor={id}>
        Search stickers
      </label>
      <span className="cl-sticker-search-ico" aria-hidden="true">
        🔍
      </span>
      <input
        id={id}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.stopPropagation();
            if (value) onChange("");
            else onEscape?.();
          }
        }}
        placeholder="Search stickers…"
        autoComplete="off"
        enterKeyHint="search"
      />
    </div>
  );
}

function StickerPreview({ sticker, visible }) {
  if (!visible || !sticker) return null;
  return (
    <div className="cl-sticker-preview" role="tooltip">
      <img src={sticker.thumbnailUrl || sticker.url} alt="" />
      <span>{sticker.name || "Sticker"}</span>
    </div>
  );
}

function StickerPackTabs({ packs, activeId, onSelect }) {
  return (
    <div className="cl-sticker-pack-tabs" role="tablist" aria-label="Sticker packs">
      <button
        type="button"
        role="tab"
        aria-selected={activeId === "recent"}
        className={activeId === "recent" ? "active" : ""}
        title="Recently used"
        onClick={() => onSelect("recent")}
      >
        <span aria-hidden="true">🕘</span>
        <span className="sr-only">Recent</span>
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={activeId === "favorites"}
        className={activeId === "favorites" ? "active" : ""}
        title="Favorites"
        onClick={() => onSelect("favorites")}
      >
        <span aria-hidden="true">⭐</span>
        <span className="sr-only">Favorites</span>
      </button>
      {packs.map((pack) => (
        <button
          key={pack.id}
          type="button"
          role="tab"
          aria-selected={activeId === pack.id}
          className={activeId === pack.id ? "active" : ""}
          title={pack.name}
          onClick={() => onSelect(pack.id)}
        >
          <span aria-hidden="true">{pack.thumbnail}</span>
          <span className="sr-only">{pack.name}</span>
        </button>
      ))}
    </div>
  );
}

function StickerPackLabels({ packs, activeId, onSelect, searchMeta }) {
  if (searchMeta != null) {
    return (
      <div className="cl-sticker-pack-labels">
        <span className="cl-sticker-search-meta">{searchMeta}</span>
      </div>
    );
  }
  const labels = [
    { id: "recent", name: "Recent" },
    { id: "favorites", name: "Favorites" },
    ...packs.map((p) => ({ id: p.id, name: p.name })),
  ];
  return (
    <div className="cl-sticker-pack-labels">
      {labels.map((item) => (
        <button
          key={item.id}
          type="button"
          className={activeId === item.id ? "active" : ""}
          onClick={() => onSelect(item.id)}
          tabIndex={-1}
        >
          {item.name}
        </button>
      ))}
    </div>
  );
}

function StickerItem({ sticker, favorite, onSelect, onToggleFavorite, onPreview }) {
  const label = `${sticker.name || "Sticker"} sticker`;
  return (
    <div className="cl-sticker-cell">
      <button
        type="button"
        className="cl-sticker-item"
        aria-label={label}
        title={sticker.name || "Sticker"}
        onClick={() => onSelect(sticker)}
        onMouseEnter={() => onPreview?.(sticker)}
        onMouseLeave={() => onPreview?.(null)}
        onFocus={() => onPreview?.(sticker)}
        onBlur={() => onPreview?.(null)}
      >
        <img
          src={sticker.thumbnailUrl || sticker.url}
          alt=""
          loading="lazy"
          decoding="async"
          draggable={false}
        />
      </button>
      <button
        type="button"
        className={`cl-sticker-fav${favorite ? " on" : ""}`}
        aria-label={
          favorite ? `Remove ${sticker.name} from favorites` : `Favorite ${sticker.name}`
        }
        aria-pressed={favorite}
        onClick={(e) => {
          e.stopPropagation();
          onToggleFavorite?.(sticker);
        }}
      >
        {favorite ? "★" : "☆"}
      </button>
    </div>
  );
}

function StickerGrid({
  stickers,
  favoriteIds,
  onSelect,
  onToggleFavorite,
  emptyLabel = "No stickers here yet",
}) {
  const [preview, setPreview] = useState(null);

  if (!stickers.length) {
    return <p className="cl-sticker-empty">{emptyLabel}</p>;
  }

  return (
    <div className="cl-sticker-grid-wrap">
      <StickerPreview sticker={preview} visible={Boolean(preview)} />
      <div className="cl-sticker-grid" role="listbox" aria-label="Stickers">
        {stickers.map((sticker) => (
          <StickerItem
            key={sticker.id}
            sticker={sticker}
            favorite={favoriteIds.includes(sticker.id)}
            onSelect={onSelect}
            onToggleFavorite={onToggleFavorite}
            onPreview={setPreview}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * WhatsApp/Telegram-style sticker picker (not a GIF search panel).
 */
export default function StickerPicker({
  open,
  onClose,
  onSelectSticker,
  packs = STICKER_PACKS,
}) {
  const rootRef = useRef(null);
  const [query, setQuery] = useState("");
  const [activePack, setActivePack] = useState(() => packs[0]?.id || "recent");
  const [recentIds, setRecentIds] = useState(() => getRecentStickerIds());
  const [favoriteIds, setFavoriteIds] = useState(() => getFavoriteStickerIds());

  useEffect(() => {
    if (!open) return undefined;
    setRecentIds(getRecentStickerIds());
    setFavoriteIds(getFavoriteStickerIds());
    setQuery("");
    return undefined;
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    function onKey(e) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose?.();
      }
    }
    function onPointer(e) {
      if (!rootRef.current) return;
      if (!rootRef.current.contains(e.target)) onClose?.();
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("touchstart", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("touchstart", onPointer);
    };
  }, [open, onClose]);

  if (!open) return null;

  const byId = Object.fromEntries(packs.flatMap((p) => p.stickers.map((s) => [s.id, s])));
  const q = query.trim();
  let stickers = [];
  let emptyLabel = "No stickers here yet";

  if (q) {
    stickers = searchStickers(q, { packs });
    emptyLabel = "No stickers match your search";
  } else if (activePack === "recent") {
    stickers = recentIds.map((id) => byId[id]).filter(Boolean);
    emptyLabel = "Stickers you send will show up here";
  } else if (activePack === "favorites") {
    stickers = favoriteIds.map((id) => byId[id]).filter(Boolean);
    emptyLabel = "Tap ★ on a sticker to favorite it";
  } else {
    stickers = packs.find((p) => p.id === activePack)?.stickers || [];
  }

  function handleSelect(sticker) {
    setRecentIds(pushRecentSticker(sticker.id));
    onSelectSticker?.(sticker);
    onClose?.();
  }

  function handleToggleFavorite(sticker) {
    setFavoriteIds(toggleFavoriteSticker(sticker.id));
  }

  return (
    <div
      ref={rootRef}
      className="cl-sticker-picker"
      role="dialog"
      aria-label="Sticker picker"
    >
      <StickerSearch value={query} onChange={setQuery} onEscape={onClose} />
      {!q ? <StickerPackTabs packs={packs} activeId={activePack} onSelect={setActivePack} /> : null}
      <StickerGrid
        stickers={stickers}
        favoriteIds={favoriteIds}
        onSelect={handleSelect}
        onToggleFavorite={handleToggleFavorite}
        emptyLabel={emptyLabel}
      />
      <StickerPackLabels
        packs={packs}
        activeId={activePack}
        onSelect={setActivePack}
        searchMeta={
          q ? `${stickers.length} result${stickers.length === 1 ? "" : "s"}` : null
        }
      />
    </div>
  );
}
