import { Children, useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/shared/api/client";
import { avatarHue, initials } from "../utils";
import { SearchIcon, UserIcon } from "@/shared/icons";

const NAME_MAX = 50;
const DESC_MAX = 120;
const MIN_MEMBERS = 1;
const AI_NAME_MIN_CHARS = 3;
const AI_NAME_DEBOUNCE_MS = 700;

/** Case-insensitive, accent-stripped text for modern search. */
function normalizeSearchText(value) {
  return String(value || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9@._\s-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** True if every character of needle appears in order inside hay (e.g. "akt" → "ankit"). */
function isSubsequence(hay, needle) {
  if (!needle) return true;
  let i = 0;
  for (let h = 0; h < hay.length && i < needle.length; h += 1) {
    if (hay[h] === needle[i]) i += 1;
  }
  return i === needle.length;
}

/**
 * Rank a contact against a query. Higher = better. 0 = no match.
 * Supports: exact, prefix, word-prefix, includes, multi-token, alphabet subsequence.
 */
function scoreContact(contact, rawQuery) {
  const q = normalizeSearchText(rawQuery);
  if (!q) return 1;

  const name = normalizeSearchText(contact.display_name || "");
  const user = normalizeSearchText(contact.username || "");
  const about = normalizeSearchText(contact.about || "");
  const compactName = name.replace(/\s+/g, "");
  const compactUser = user.replace(/\s+/g, "");
  const compactQ = q.replace(/\s+/g, "");
  const hay = `${name} ${user} ${about}`.trim();

  if (name === q || user === q) return 100;
  if (name.startsWith(q) || user.startsWith(q)) return 92;
  if (
    name.split(" ").some((w) => w.startsWith(q)) ||
    user.split(/[._-]/).some((w) => w.startsWith(q))
  ) {
    return 84;
  }
  if (hay.includes(q)) return 72;

  const tokens = q.split(" ").filter(Boolean);
  if (tokens.length > 1 && tokens.every((t) => hay.includes(t))) return 64;

  if (isSubsequence(compactName, compactQ) || isSubsequence(compactUser, compactQ)) {
    return 48;
  }

  const initialsKey = name
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0])
    .join("");
  if (initialsKey && (initialsKey.startsWith(compactQ) || initialsKey.includes(compactQ))) {
    return 42;
  }

  return 0;
}

function sortContactsForBrowse(list) {
  return [...list].sort((a, b) => {
    const an = String(a.display_name || a.username || "").toLowerCase();
    const bn = String(b.display_name || b.username || "").toLowerCase();
    return an.localeCompare(bn);
  });
}

function ContactAvatar({ contact, size = "md" }) {
  const name = contact.display_name || contact.username;
  const hue = avatarHue(contact.username);
  if (contact.avatar_media_id) {
    return (
      <img
        className={`cl-cg-avatar cl-cg-avatar-${size}`}
        src={api.mediaUrl(contact.avatar_media_id)}
        alt=""
      />
    );
  }
  return (
    <span
      className={`cl-cg-avatar cl-cg-avatar-${size}`}
      style={{ background: `hsl(${hue} 58% 46%)` }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}

function isAbortError(err) {
  return err?.name === "AbortError" || /abort/i.test(String(err?.message || ""));
}

function AiSparkIcon({ className = "" }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M10 2.2 11.15 7.1 16 8.25 11.15 9.4 10 14.3 8.85 9.4 4 8.25 8.85 7.1 10 2.2Z"
        fill="currentColor"
        opacity="0.95"
      />
      <path
        d="M15.2 12.2 15.75 14.4 18 14.95 15.75 15.5 15.2 17.7 14.65 15.5 12.4 14.95 14.65 14.4 15.2 12.2Z"
        fill="currentColor"
        opacity="0.7"
      />
    </svg>
  );
}

function AiAssistPanel({ title, subtitle, action, children, className = "" }) {
  const visibleChildren = Children.toArray(children).filter(Boolean);
  return (
    <section className={`cl-cg-ai-panel ${className}`.trim()} aria-label={title}>
      <div className="cl-cg-ai-panel-head">
        <div className="cl-cg-ai-panel-title">
          <span className="cl-cg-ai-badge" aria-hidden="true">
            <AiSparkIcon />
          </span>
          <div className="cl-cg-ai-panel-copy">
            <p className="cl-cg-ai-panel-label">{title}</p>
            {subtitle ? <p className="cl-cg-ai-panel-sub">{subtitle}</p> : null}
          </div>
        </div>
        {action || null}
      </div>
      {visibleChildren.length ? (
        <div className="cl-cg-ai-panel-body">{visibleChildren}</div>
      ) : null}
    </section>
  );
}

export default function CreateGroupModal({
  open,
  onClose,
  groupName,
  setGroupName,
  groupDescription,
  setGroupDescription,
  groupMembers,
  setGroupMembers,
  contacts,
  onSubmit,
  onOpen,
  avatarFile,
  setAvatarFile,
}) {
  const [step, setStep] = useState(1);
  const [query, setQuery] = useState("");
  const [avatarPreview, setAvatarPreview] = useState(null); // { url, file } | null
  const [aiNameSuggestions, setAiNameSuggestions] = useState([]);
  const [aiDescriptionSuggestions, setAiDescriptionSuggestions] = useState([]);
  const [isGeneratingNameSuggestions, setIsGeneratingNameSuggestions] = useState(false);
  const [isGeneratingDescriptionSuggestions, setIsGeneratingDescriptionSuggestions] = useState(false);
  const [aiNameError, setAiNameError] = useState(false);
  const [aiDescriptionError, setAiDescriptionError] = useState(false);
  const [aiNameFallback, setAiNameFallback] = useState(false);
  const [nameAiNonce, setNameAiNonce] = useState(0);
  const fileRef = useRef(null);
  const listRef = useRef(null);
  const onOpenRef = useRef(onOpen);
  const skipNameAiRef = useRef(false);
  const nameAbortRef = useRef(null);
  const descAbortRef = useRef(null);
  onOpenRef.current = onOpen;

  // Only reset when the modal opens — not when parent re-creates onOpen
  // (polling / member selection was snapping step back to 1 after Continue).
  useEffect(() => {
    if (!open) return undefined;
    setStep(1);
    setQuery("");
    setAiNameSuggestions([]);
    setAiDescriptionSuggestions([]);
    setIsGeneratingNameSuggestions(false);
    setIsGeneratingDescriptionSuggestions(false);
    setAiNameError(false);
    setAiDescriptionError(false);
    setAiNameFallback(false);
    setNameAiNonce(0);
    skipNameAiRef.current = false;
    if (avatarPreview?.url) URL.revokeObjectURL(avatarPreview.url);
    setAvatarPreview(avatarFile ? { url: URL.createObjectURL(avatarFile), file: avatarFile } : null);
    nameAbortRef.current?.abort();
    descAbortRef.current?.abort();
    onOpenRef.current?.();
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only reset on open
  }, [open]);

  useEffect(() => {
    if (!open || step !== 2) return undefined;

    const trimmed = String(groupName || "").trim();
    if (skipNameAiRef.current) {
      skipNameAiRef.current = false;
      return undefined;
    }
    if (trimmed.length < AI_NAME_MIN_CHARS) {
      nameAbortRef.current?.abort();
      setAiNameSuggestions([]);
      setIsGeneratingNameSuggestions(false);
      setAiNameError(false);
      return undefined;
    }

    const timer = window.setTimeout(async () => {
      nameAbortRef.current?.abort();
      const controller = new AbortController();
      nameAbortRef.current = controller;
      setIsGeneratingNameSuggestions(true);
      setAiNameError(false);
      try {
        const data = await api.generateGroupNameSuggestions(trimmed, { signal: controller.signal });
        if (controller.signal.aborted) return;
        const suggestions = Array.isArray(data?.suggestions)
          ? data.suggestions
              .map((s) => String(s || "").trim())
              .filter(Boolean)
              .filter((s, i, arr) => arr.findIndex((x) => x.toLowerCase() === s.toLowerCase()) === i)
              .map((s) => s.slice(0, NAME_MAX))
              .slice(0, 5)
          : [];
        setAiNameSuggestions(suggestions);
        setAiNameError(!suggestions.length);
        setAiNameFallback(Boolean(data?.fallback) && suggestions.length > 0);
      } catch (err) {
        if (isAbortError(err) || controller.signal.aborted) return;
        setAiNameSuggestions([]);
        setAiNameError(true);
        setAiNameFallback(false);
      } finally {
        if (!controller.signal.aborted) setIsGeneratingNameSuggestions(false);
      }
    }, AI_NAME_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
    };
  }, [open, step, groupName, nameAiNonce]);

  useEffect(() => {
    return () => {
      nameAbortRef.current?.abort();
      descAbortRef.current?.abort();
    };
  }, []);

  const filtered = useMemo(() => {
    const list = contacts || [];
    const q = query.trim();
    if (!q) return sortContactsForBrowse(list);

    return list
      .map((c) => ({ contact: c, score: scoreContact(c, q) }))
      .filter((row) => row.score > 0)
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        const an = String(a.contact.display_name || a.contact.username || "").toLowerCase();
        const bn = String(b.contact.display_name || b.contact.username || "").toLowerCase();
        return an.localeCompare(bn);
      })
      .map((row) => row.contact);
  }, [contacts, query]);

  const selectedContacts = useMemo(
    () => (contacts || []).filter((c) => groupMembers.includes(c.username)),
    [contacts, groupMembers]
  );

  function toggleMember(username) {
    setGroupMembers((prev) =>
      prev.includes(username) ? prev.filter((u) => u !== username) : [...prev, username]
    );
  }

  function memberLabel(contact) {
    const full = String(contact.display_name || contact.username || "").trim();
    if (!full) return "User";
    const first = full.split(/\s+/)[0];
    return first.length > 10 ? `${first.slice(0, 9)}…` : first;
  }

  function MemberTray({ showAdd = false, emptyHint = "" }) {
    return (
      <div className="cl-cg-tray-block">
        <div className="cl-cg-tray-head">
          <p className="cl-cg-tray-heading">Selected members</p>
          {selectedContacts.length ? (
            <span className="cl-cg-tray-count">{selectedContacts.length}</span>
          ) : null}
        </div>
        <div className="cl-cg-tray" aria-label="Selected members">
          {selectedContacts.length ? (
            <div className="cl-cg-tray-faces">
              {selectedContacts.map((c) => {
                const label = memberLabel(c);
                return (
                  <button
                    key={c.username}
                    type="button"
                    className="cl-cg-tray-face"
                    title={`Remove ${c.display_name || c.username}`}
                    aria-label={`Remove ${c.display_name || c.username}`}
                    onClick={() => toggleMember(c.username)}
                  >
                    <ContactAvatar contact={c} size="sm" />
                    <span className="cl-cg-tray-name">{label}</span>
                  </button>
                );
              })}
              {showAdd ? (
                <button
                  type="button"
                  className="cl-cg-tray-add"
                  onClick={goBackToMembers}
                  aria-label="Edit members"
                  title="Edit members"
                >
                  +
                </button>
              ) : null}
            </div>
          ) : (
            <p className="cl-cg-tray-empty">{emptyHint || "Select members to continue"}</p>
          )}
        </div>
      </div>
    );
  }

  if (!open) return null;

  function onNameChange(value) {
    setGroupName(String(value || "").slice(0, NAME_MAX));
  }

  function onDescriptionChange(value) {
    setGroupDescription(String(value || "").slice(0, DESC_MAX));
  }

  function applyAiNameSuggestion(suggestion) {
    const next = String(suggestion || "").slice(0, NAME_MAX);
    skipNameAiRef.current = true;
    onNameChange(next);
  }

  function applyAiDescriptionSuggestion(suggestion) {
    onDescriptionChange(String(suggestion || "").slice(0, DESC_MAX));
    setAiDescriptionSuggestions([]);
    setAiDescriptionError(false);
  }

  async function generateDescriptionSuggestions() {
    const name = String(groupName || "").trim();
    if (!name || isGeneratingDescriptionSuggestions) return;

    descAbortRef.current?.abort();
    const controller = new AbortController();
    descAbortRef.current = controller;
    setIsGeneratingDescriptionSuggestions(true);
    setAiDescriptionError(false);
    try {
      const data = await api.generateGroupDescriptionSuggestions(
        name,
        String(groupDescription || ""),
        { signal: controller.signal }
      );
      if (controller.signal.aborted) return;
      const suggestions = Array.isArray(data?.suggestions)
        ? data.suggestions
            .map((s) => String(s || "").trim())
            .filter(Boolean)
            .filter((s, i, arr) => arr.findIndex((x) => x.toLowerCase() === s.toLowerCase()) === i)
            .map((s) => s.slice(0, DESC_MAX))
            .slice(0, 3)
        : [];
      setAiDescriptionSuggestions(suggestions);
      setAiDescriptionError(!suggestions.length);
    } catch (err) {
      if (isAbortError(err) || controller.signal.aborted) return;
      setAiDescriptionSuggestions([]);
      setAiDescriptionError(true);
    } finally {
      if (!controller.signal.aborted) setIsGeneratingDescriptionSuggestions(false);
    }
  }

  function showAllMembers() {
    setQuery("");
    requestAnimationFrame(() => {
      listRef.current?.scrollTo?.({ top: 0, behavior: "smooth" });
      listRef.current?.focus?.();
    });
  }

  function onAvatarPick(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !file.type.startsWith("image/")) return;
    const url = URL.createObjectURL(file);
    setAvatarPreview((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url);
      return { url, file };
    });
    setAvatarFile?.(file);
  }

  function handleClose() {
    setStep(1);
    setQuery("");
    if (avatarPreview?.url) URL.revokeObjectURL(avatarPreview.url);
    setAvatarPreview(null);
    setAvatarFile?.(null);
    onClose?.();
  }

  function goToDetails() {
    if (groupMembers.length < MIN_MEMBERS) return;
    setQuery("");
    setStep(2);
  }

  function goBackToMembers() {
    setQuery("");
    setStep(1);
  }

  const canContinue = groupMembers.length >= MIN_MEMBERS;
  const canCreate = Boolean(groupName.trim()) && groupMembers.length >= MIN_MEMBERS;
  const browsingAll = !query.trim();

  return (
    <div className="cl-modal cl-cg-modal" role="dialog" aria-modal="true" aria-labelledby="cl-cg-title">
      <button type="button" className="cl-menu-scrim cl-cg-scrim" onClick={handleClose} aria-label="Close" />

      <div className="cl-cg-panel">
        <aside className="cl-cg-hero">
          <button
            type="button"
            className="cl-cg-back"
            onClick={step === 2 ? goBackToMembers : handleClose}
            aria-label={step === 2 ? "Back to select members" : "Close create group"}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M15.5 5.5 9 12l6.5 6.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>

          <div className="cl-cg-hero-copy">
            {step === 1 ? (
              <>
                <h2 id="cl-cg-title">
                  Select
                  <span> members</span>
                </h2>
                <p>Pick who should join your group, then continue to the details.</p>
              </>
            ) : (
              <>
                <h2 id="cl-cg-title">
                  Create a
                  <span> Group</span>
                </h2>
                <p>Bring people together and keep the conversation going.</p>
              </>
            )}
          </div>

          <div className="cl-cg-illustration" aria-hidden="true">
            <span className="cl-cg-blob cl-cg-blob-a" />
            <span className="cl-cg-blob cl-cg-blob-b" />
            <span className="cl-cg-blob cl-cg-blob-c" />
            <div className="cl-cg-people">
              <span className="cl-cg-person p1" />
              <span className="cl-cg-person p2" />
              <span className="cl-cg-person p3" />
              <span className="cl-cg-bubble">···</span>
            </div>
          </div>

          <p className="cl-cg-quote">Good conversations create better stories ♡</p>
        </aside>

        {step === 1 ? (
          <div className="cl-cg-card cl-cg-card--members">
            <div className="cl-cg-members cl-cg-members-step">
              <div className="cl-cg-members-sticky">
                <div className="cl-cg-members-head">
                  <div className="cl-cg-members-title">
                    <h3>Select members</h3>
                  </div>
                  <span>
                    {groupMembers.length} selected
                    {query.trim()
                      ? ` · ${filtered.length} match${filtered.length === 1 ? "" : "es"}`
                      : ""}
                  </span>
                </div>

                <div className="cl-cg-search">
                  <SearchIcon />
                  <label className="sr-only" htmlFor="cl-cg-search">
                    Search people
                  </label>
                  <input
                    id="cl-cg-search"
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") e.preventDefault();
                    }}
                    placeholder="Search people..."
                    autoComplete="off"
                    spellCheck={false}
                    autoFocus
                  />
                  {query ? (
                    <button
                      type="button"
                      className="cl-cg-search-clear"
                      onClick={showAllMembers}
                      aria-label="Clear search and show all"
                    >
                      ✕
                    </button>
                  ) : null}
                </div>
                <p className="cl-cg-search-hint">
                  {browsingAll
                    ? "Browsing everyone A–Z — scroll or type to filter"
                    : "Smart search: case-insensitive, letters & name parts"}
                </p>
              </div>

              <div
                ref={listRef}
                className="cl-cg-list"
                role="listbox"
                aria-label="Contacts"
                aria-multiselectable="true"
                tabIndex={0}
                onWheel={(e) => e.stopPropagation()}
              >
                {filtered.map((c) => {
                  const selected = groupMembers.includes(c.username);
                  const name = c.display_name || c.username;
                  const status = c.about ? String(c.about).slice(0, 42) : `@${c.username}`;
                  return (
                    <button
                      key={c.id || c.username}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      className={`cl-cg-row${selected ? " selected" : ""}`}
                      onClick={() => toggleMember(c.username)}
                    >
                      <span className={`cl-cg-check${selected ? " on" : ""}`} aria-hidden="true">
                        {selected ? (
                          <svg viewBox="0 0 24 24">
                            <path
                              d="M5.5 12.5 10 17l8.5-9"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        ) : null}
                      </span>
                      <span className="cl-cg-row-main">
                        <span className="cl-cg-row-avatar-wrap">
                          <ContactAvatar contact={c} />
                          <span className="cl-cg-online" title="On CipherLink" />
                        </span>
                        <span className="cl-cg-row-text">
                          <strong>{name}</strong>
                          <em>{status}</em>
                        </span>
                      </span>
                    </button>
                  );
                })}
                {!filtered.length ? (
                  <p className="cl-cg-empty">
                    {contacts?.length
                      ? `No matches for “${query.trim()}”. Try fewer letters.`
                      : "No other users yet."}
                  </p>
                ) : null}
              </div>
            </div>

            <MemberTray emptyHint="Select members to continue" />

            <button
              type="button"
              className="cl-cg-submit"
              disabled={!canContinue}
              onClick={goToDetails}
            >
              <span>Continue</span>
              <svg className="cl-cg-arrow" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M5 12h12.5M13 6.5 18.5 12 13 17.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
        ) : (
          <form className="cl-cg-card cl-cg-card--details" onSubmit={onSubmit}>
            <div className="cl-cg-avatar-wrap">
              <button
                type="button"
                className="cl-cg-group-avatar"
                onClick={() => fileRef.current?.click()}
                aria-label="Add group photo"
              >
                {avatarPreview?.url ? (
                  <img src={avatarPreview.url} alt="" />
                ) : (
                  <span className="cl-cg-cam" aria-hidden="true">
                    <svg viewBox="0 0 24 24">
                      <path
                        d="M4.5 8.5h2.2l1.1-1.8h8.4l1.1 1.8h2.2A1.8 1.8 0 0 1 21.3 10.3v7.4a1.8 1.8 0 0 1-1.8 1.8H6.3a1.8 1.8 0 0 1-1.8-1.8v-7.4a1.8 1.8 0 0 1 1.8-1.8Z"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinejoin="round"
                      />
                      <circle cx="12" cy="13.2" r="3.1" fill="none" stroke="currentColor" strokeWidth="1.6" />
                    </svg>
                  </span>
                )}
              </button>
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={onAvatarPick} />
              <p className="cl-cg-avatar-hint">
                {avatarPreview?.file
                  ? "Group photo ready — visible to all members"
                  : "Add a group photo (optional) — visible to all members"}
              </p>
            </div>

            <div className="cl-cg-field">
              <div className="cl-cg-field-head">
                <label htmlFor="cl-cg-name">Group name</label>
                <span className="cl-cg-count" aria-live="polite">
                  {groupName.length}/{NAME_MAX}
                </span>
              </div>
              <input
                id="cl-cg-name"
                value={groupName}
                onChange={(e) => onNameChange(e.target.value)}
                placeholder="Give your group a name..."
                required
                maxLength={NAME_MAX}
                autoComplete="off"
                autoFocus
              />

              {groupName.trim().length >= AI_NAME_MIN_CHARS || isGeneratingNameSuggestions || aiNameError ? (
                <div className="cl-cg-ai" aria-live="polite">
                  <AiAssistPanel
                    title={aiNameFallback ? "Name ideas" : "AI suggestions"}
                    subtitle={
                      isGeneratingNameSuggestions
                        ? "Finding names that match your vibe…"
                        : aiNameFallback
                          ? "AI is busy — here are solid local ideas"
                          : aiNameError
                            ? "Couldn’t load ideas right now"
                            : "Tap one to use it"
                    }
                    action={
                      !isGeneratingNameSuggestions && (aiNameSuggestions.length || aiNameError) ? (
                        <button
                          type="button"
                          className="cl-cg-ai-refresh"
                          onClick={() => {
                            skipNameAiRef.current = false;
                            setNameAiNonce((n) => n + 1);
                          }}
                        >
                          <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                            <path
                              d="M4.2 10a5.8 5.8 0 0 1 10.4-3.5M15.8 10a5.8 5.8 0 0 1-10.4 3.5"
                              stroke="currentColor"
                              strokeWidth="1.7"
                              strokeLinecap="round"
                            />
                            <path
                              d="M14.2 3.8v2.9h-2.9M5.8 16.2v-2.9h2.9"
                              stroke="currentColor"
                              strokeWidth="1.7"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                          <span>{aiNameError ? "Retry" : "Refresh"}</span>
                        </button>
                      ) : null
                    }
                  >
                    {isGeneratingNameSuggestions ? (
                      <div className="cl-cg-ai-skel" role="status">
                        <span />
                        <span />
                        <span />
                        <span />
                      </div>
                    ) : null}
                    {!isGeneratingNameSuggestions && aiNameSuggestions.length ? (
                      <div className="cl-cg-ai-chips" role="list">
                        {aiNameSuggestions.map((suggestion) => (
                          <button
                            key={suggestion}
                            type="button"
                            className="cl-cg-chip cl-cg-ai-chip"
                            role="listitem"
                            aria-label={`Use group name ${suggestion}`}
                            onClick={() => applyAiNameSuggestion(suggestion)}
                          >
                            {suggestion}
                          </button>
                        ))}
                      </div>
                    ) : null}
                    {!isGeneratingNameSuggestions && aiNameError ? (
                      <div className="cl-cg-ai-empty">
                        <p>No suggestions yet. Try again in a moment.</p>
                      </div>
                    ) : null}
                  </AiAssistPanel>
                </div>
              ) : null}
            </div>

            <div className="cl-cg-field">
              <div className="cl-cg-field-head">
                <label htmlFor="cl-cg-desc">Group description</label>
                <span className="cl-cg-count" aria-live="polite">
                  {(groupDescription || "").length}/{DESC_MAX}
                </span>
              </div>
              <textarea
                id="cl-cg-desc"
                value={groupDescription || ""}
                onChange={(e) => onDescriptionChange(e.target.value)}
                placeholder="What’s this group about? (optional)"
                maxLength={DESC_MAX}
                rows={2}
              />

              <div className="cl-cg-ai" aria-live="polite">
                <AiAssistPanel
                  title="AI assist"
                  subtitle={
                    isGeneratingDescriptionSuggestions
                      ? "Writing short description options…"
                      : aiDescriptionError
                        ? "Couldn’t generate descriptions"
                        : aiDescriptionSuggestions.length
                          ? "Pick a description or generate new ones"
                          : "Turn your group name into a short bio"
                  }
                  action={
                    <button
                      type="button"
                      className="cl-cg-ai-action"
                      disabled={!groupName.trim() || isGeneratingDescriptionSuggestions}
                      aria-label={
                        String(groupDescription || "").trim()
                          ? "Improve description with AI"
                          : "Generate description with AI"
                      }
                      onClick={generateDescriptionSuggestions}
                    >
                      <AiSparkIcon className="cl-cg-ai-action-icon" />
                      <span>
                        {isGeneratingDescriptionSuggestions
                          ? "Generating…"
                          : String(groupDescription || "").trim()
                            ? "Improve"
                            : aiDescriptionSuggestions.length || aiDescriptionError
                              ? "Regenerate"
                              : "Generate"}
                      </span>
                    </button>
                  }
                >
                  {isGeneratingDescriptionSuggestions ? (
                    <div className="cl-cg-ai-skel cl-cg-ai-skel-desc" role="status">
                      <span />
                      <span />
                      <span />
                    </div>
                  ) : null}
                  {!isGeneratingDescriptionSuggestions && aiDescriptionSuggestions.length ? (
                    <div className="cl-cg-ai-chips cl-cg-ai-desc-chips" role="list">
                      {aiDescriptionSuggestions.map((suggestion) => (
                        <button
                          key={suggestion}
                          type="button"
                          className="cl-cg-chip cl-cg-ai-chip cl-cg-ai-desc-chip"
                          role="listitem"
                          aria-label={`Use description ${suggestion}`}
                          onClick={() => applyAiDescriptionSuggestion(suggestion)}
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  ) : null}
                  {!isGeneratingDescriptionSuggestions && aiDescriptionError ? (
                    <div className="cl-cg-ai-empty">
                      <p>Generation failed. Hit regenerate to try again.</p>
                    </div>
                  ) : null}
                </AiAssistPanel>
              </div>
            </div>

            <MemberTray showAdd emptyHint="No members selected" />

            <button type="submit" className="cl-cg-submit" disabled={!canCreate}>
              <UserIcon />
              <span>Create Group</span>
              <svg className="cl-cg-arrow" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M5 12h12.5M13 6.5 18.5 12 13 17.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
