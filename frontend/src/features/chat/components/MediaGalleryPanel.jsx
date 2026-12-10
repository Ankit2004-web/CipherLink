import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/shared/api/client";
import { usePreviewSandbox } from "@/features/chat/components/ai-theme/preview/PreviewSandbox.jsx";

function formatSize(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function formatShortDate(iso) {
  try {
    return new Date(iso).toLocaleDateString([], {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return "";
  }
}

function startOfDay(d) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function groupLabel(iso, now = new Date()) {
  try {
    const d = new Date(iso);
    const startToday = startOfDay(now);
    const startMsg = startOfDay(d);
    const diff = Math.round((startToday - startMsg) / 86400000);
    if (diff === 0) return "Today";
    if (diff === 1) return "Yesterday";
    if (diff >= 2 && diff <= 7) return "Last week";
    if (d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()) {
      return "This month";
    }
    return d.toLocaleDateString([], { month: "long", year: "numeric" });
  } catch {
    return "Earlier";
  }
}

function groupRange(items) {
  if (!items.length) return "";
  const dates = items.map((i) => new Date(i.created_at)).filter((d) => !Number.isNaN(d.getTime()));
  if (!dates.length) return "";
  const min = new Date(Math.min(...dates));
  const max = new Date(Math.max(...dates));
  const sameDay =
    min.getFullYear() === max.getFullYear() &&
    min.getMonth() === max.getMonth() &&
    min.getDate() === max.getDate();
  if (sameDay) {
    return min.toLocaleDateString([], { month: "long", day: "numeric", year: "numeric" });
  }
  const sameMonth = min.getMonth() === max.getMonth() && min.getFullYear() === max.getFullYear();
  if (sameMonth) {
    return `${min.toLocaleDateString([], { month: "long" })} ${min.getDate()} – ${max.getDate()}, ${max.getFullYear()}`;
  }
  return `${min.toLocaleDateString([], { month: "short", day: "numeric" })} – ${max.toLocaleDateString([], {
    month: "short",
    day: "numeric",
    year: "numeric",
  })}`;
}

function groupItems(items) {
  const map = new Map();
  for (const item of items) {
    const key = groupLabel(item.created_at);
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(item);
  }
  return [...map.entries()].map(([title, list]) => ({
    title,
    range: groupRange(list),
    items: list,
  }));
}

function fileExt(name = "", mime = "") {
  const fromName = String(name).split(".").pop();
  if (fromName && fromName !== name) return fromName.toUpperCase();
  if (mime.includes("pdf")) return "PDF";
  if (mime.includes("word")) return "DOC";
  if (mime.includes("sheet") || mime.includes("excel")) return "XLS";
  if (mime.includes("zip")) return "ZIP";
  return "FILE";
}

function isVideo(item) {
  return (item.mime_type || "").startsWith("video/") || item.msg_type === "video";
}

function isAudio(item) {
  return (item.mime_type || "").startsWith("audio/") || item.msg_type === "audio";
}

export default function MediaGalleryPanel({
  scope = null, // { contact?, group_id?, chat_name? } or null for all chats
  initialTab = "media",
  onClose,
}) {
  const [tab, setTab] = useState(initialTab);
  const [items, setItems] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [sortNewest, setSortNewest] = useState(true);
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState(() => new Set());
  const [preview, setPreview] = useState(null);
  const sandbox = usePreviewSandbox();
  const sentinelRef = useRef(null);
  const loadingRef = useRef(false);

  const scopeParams = useMemo(() => {
    const p = {};
    if (scope?.contact) p.contact = scope.contact;
    if (scope?.group_id) p.group_id = scope.group_id;
    return p;
  }, [scope?.contact, scope?.group_id]);

  const subtitle = scope?.chat_name
    ? `From ${scope.chat_name}`
    : "Media from all chats";

  const fetchPage = useCallback(
    async ({ reset = false, pageCursor = null } = {}) => {
      if (loadingRef.current) return;
      if (sandbox?.enabled) {
        const all = sandbox.media || [];
        const next =
          tab === "links"
            ? all.filter((item) => item.kind === "link" || item.msg_type === "link")
            : tab === "docs"
              ? all.filter((item) => item.kind === "doc" || item.msg_type === "doc")
              : all.filter((item) => item.msg_type === "image" || item.msg_type === "video" || item.msg_type === "audio");
        setItems(next);
        setCursor(null);
        setHasMore(false);
        setLoading(false);
        setLoadingMore(false);
        return;
      }
      loadingRef.current = true;
      if (reset) {
        setLoading(true);
        setError("");
      } else {
        setLoadingMore(true);
      }
      try {
        const data =
          tab === "links"
            ? await api.galleryLinks({ ...scopeParams, cursor: pageCursor, limit: 40 })
            : tab === "docs"
              ? await api.galleryDocs({ ...scopeParams, cursor: pageCursor, limit: 48 })
              : await api.galleryMedia({ ...scopeParams, cursor: pageCursor, limit: 48 });
        setItems((prev) => (reset ? data.items || [] : [...prev, ...(data.items || [])]));
        setCursor(data.next_cursor || null);
        setHasMore(!!data.has_more);
      } catch (err) {
        setError(err.message || "Could not load gallery");
        if (reset) setItems([]);
      } finally {
        setLoading(false);
        setLoadingMore(false);
        loadingRef.current = false;
      }
    },
    [tab, scopeParams, sandbox?.enabled]
  );

  useEffect(() => {
    setItems([]);
    setCursor(null);
    setSelected(new Set());
    setSelectMode(false);
    setPreview(null);
    fetchPage({ reset: true, pageCursor: null });
  }, [fetchPage]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasMore) return undefined;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasMore && !loadingRef.current) {
          fetchPage({ reset: false, pageCursor: cursor });
        }
      },
      { rootMargin: "240px" }
    );
    obs.observe(node);
    return () => obs.disconnect();
  }, [hasMore, cursor, fetchPage]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = items;
    if (q) {
      list = items.filter((item) => {
        const hay = [
          item.chat_name,
          item.filename,
          item.url,
          item.domain,
          item.preview_text,
          item.mime_type,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return hay.includes(q);
      });
    }
    if (!sortNewest) {
      list = [...list].reverse();
    }
    return list;
  }, [items, query, sortNewest]);

  const groups = useMemo(() => groupItems(filtered), [filtered]);

  function toggleSelect(id) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function onItemActivate(item) {
    if (selectMode) {
      toggleSelect(item.id);
      return;
    }
    if (tab === "links") {
      window.open(item.url, "_blank", "noopener,noreferrer");
      return;
    }
    if (tab === "docs") {
      window.open(item.url, "_blank", "noopener,noreferrer");
      return;
    }
    setPreview(item);
  }

  async function downloadSelected() {
    const chosen = items.filter((i) => selected.has(i.id) && i.url);
    for (const item of chosen) {
      window.open(item.url, "_blank", "noopener,noreferrer");
    }
  }

  return (
    <div className="cl-gallery">
      <header className="cl-gallery-header">
        <div className="cl-gallery-heading">
          <h2>Media</h2>
          <p>{subtitle}</p>
        </div>

        <nav className="cl-gallery-tabs" aria-label="Gallery sections">
          {[
            ["media", "Media"],
            ["docs", "Docs"],
            ["links", "Links"],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={tab === id ? "active" : ""}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="cl-gallery-actions">
          <button
            type="button"
            className={searchOpen ? "active" : ""}
            aria-label="Search"
            title="Search"
            onClick={() => setSearchOpen((v) => !v)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.7" />
              <path d="M16.2 16.2 20 20" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
          </button>
          <button
            type="button"
            aria-label={sortNewest ? "Newest first" : "Oldest first"}
            title={sortNewest ? "Newest first" : "Oldest first"}
            onClick={() => setSortNewest((v) => !v)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 7h14M5 12h10M5 17h6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
          </button>
          <button
            type="button"
            className={selectMode ? "active" : ""}
            aria-label="Select"
            title="Select"
            onClick={() => {
              setSelectMode((v) => !v);
              setSelected(new Set());
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="5" y="5" width="14" height="14" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.7" />
              <path d="m8.5 12.2 2.2 2.2 4.8-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button type="button" aria-label="Close" title="Close" onClick={onClose}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M7 7l10 10M17 7 7 17" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </header>

      {searchOpen ? (
        <div className="cl-gallery-search">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${tab}`}
            autoFocus
          />
        </div>
      ) : null}

      {selectMode && selected.size ? (
        <div className="cl-gallery-select-bar">
          <span>{selected.size} selected</span>
          <button type="button" onClick={downloadSelected}>Open / Download</button>
          <button type="button" onClick={() => setSelected(new Set())}>Clear</button>
        </div>
      ) : null}

      <div className="cl-gallery-body">
        {loading ? (
          <div className="cl-gallery-skeleton" aria-busy="true" aria-label="Loading">
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={i} className="cl-gallery-skel-tile" />
            ))}
          </div>
        ) : null}

        {!loading && error ? (
          <div className="cl-gallery-state">
            <strong>Couldn’t load {tab}</strong>
            <p>{error}</p>
            <button type="button" onClick={() => fetchPage({ reset: true, pageCursor: null })}>
              Retry
            </button>
          </div>
        ) : null}

        {!loading && !error && !filtered.length ? (
          <div className="cl-gallery-state">
            <strong>No {tab} yet</strong>
            <p>
              {tab === "media"
                ? "Photos and videos from your chats will show up here."
                : tab === "docs"
                  ? "Shared documents from your chats will appear here."
                  : "Links shared in your chats will appear here."}
            </p>
          </div>
        ) : null}

        {!loading && !error
          ? groups.map((g) => (
              <section key={g.title} className="cl-gallery-section">
                <header className="cl-gallery-section-head">
                  <h3>{g.title}</h3>
                  {g.range ? <p>{g.range}</p> : null}
                </header>

                {tab === "media" ? (
                  <div className="cl-gallery-grid">
                    {g.items.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className={`cl-gallery-tile${selected.has(item.id) ? " selected" : ""}`}
                        onClick={() => onItemActivate(item)}
                      >
                        {isAudio(item) ? (
                          <div className="cl-gallery-audio-tile" aria-hidden="true">
                            <svg viewBox="0 0 24 24"><rect x="9.2" y="4.5" width="5.6" height="10" rx="2.8" fill="none" stroke="currentColor" strokeWidth="1.7" /><path d="M7 12.5a5 5 0 0 0 10 0M12 17.5v2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
                          </div>
                        ) : (
                          <img src={item.url} alt="" loading="lazy" />
                        )}
                        {isVideo(item) ? <span className="cl-gallery-play">▶</span> : null}
                        <span className="cl-gallery-chat-label">{item.chat_name}</span>
                        {selectMode ? (
                          <span className={`cl-gallery-check${selected.has(item.id) ? " on" : ""}`} aria-hidden="true">
                            {selected.has(item.id) ? "✓" : ""}
                          </span>
                        ) : null}
                      </button>
                    ))}
                  </div>
                ) : null}

                {tab === "docs" ? (
                  <ul className="cl-gallery-list">
                    {g.items.map((item) => (
                      <li key={item.id}>
                        <button type="button" className={`cl-gallery-doc${selected.has(item.id) ? " selected" : ""}`} onClick={() => onItemActivate(item)}>
                          <span className="cl-gallery-doc-ico">{fileExt(item.filename, item.mime_type)}</span>
                          <span className="cl-gallery-doc-meta">
                            <strong>{item.filename || "Document"}</strong>
                            <em>
                              {fileExt(item.filename, item.mime_type)} · {formatSize(item.size_bytes)} · {formatShortDate(item.created_at)}
                            </em>
                            <em>{item.chat_name}</em>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}

                {tab === "links" ? (
                  <ul className="cl-gallery-list">
                    {g.items.map((item) => (
                      <li key={item.id}>
                        <button type="button" className={`cl-gallery-link${selected.has(item.id) ? " selected" : ""}`} onClick={() => onItemActivate(item)}>
                          <span className="cl-gallery-link-ico" aria-hidden="true">🔗</span>
                          <span className="cl-gallery-doc-meta">
                            <strong>{item.domain || item.url}</strong>
                            <em className="cl-gallery-link-url">{item.url}</em>
                            <em>
                              {formatShortDate(item.created_at)} · {item.chat_name}
                            </em>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </section>
            ))
          : null}

        <div ref={sentinelRef} className="cl-gallery-sentinel" />
        {loadingMore ? <p className="cl-gallery-more">Loading more…</p> : null}

        {!loading && !error && filtered.length ? (
          <footer className="cl-gallery-foot">
            <strong>Recent {tab} only</strong>
            <p>You can find older photos, videos, docs, and links in your chats.</p>
          </footer>
        ) : null}
      </div>

      {preview ? (
        <div className="cl-gallery-lightbox" role="dialog" aria-modal="true" aria-label="Media preview">
          <button type="button" className="cl-gallery-lightbox-scrim" aria-label="Close preview" onClick={() => setPreview(null)} />
          <div className="cl-gallery-lightbox-card">
            <header>
              <div>
                <strong>{preview.chat_name}</strong>
                <p>{formatShortDate(preview.created_at)}</p>
              </div>
              <div className="cl-gallery-lightbox-actions">
                <a href={preview.url} download={preview.filename || undefined} target="_blank" rel="noreferrer">
                  Download
                </a>
                <button type="button" onClick={() => setPreview(null)} aria-label="Close">✕</button>
              </div>
            </header>
            {isAudio(preview) ? (
              <audio controls src={preview.url} />
            ) : isVideo(preview) ? (
              <video controls src={preview.url} />
            ) : (
              <img src={preview.url} alt={preview.filename || "Media"} />
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
