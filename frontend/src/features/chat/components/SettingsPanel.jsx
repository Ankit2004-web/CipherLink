import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/shared/api/client";
import { useTheme } from "@/app/providers/ThemeProvider.jsx";
import AiThemeStudio from "@/features/chat/components/AiThemeStudio.jsx";
import WallpaperStudio from "@/features/chat/components/WallpaperStudio.jsx";
import { wallpaperLabel } from "@/shared/wallpaper/wallpaperUtils.js";

const WALLPAPERS = [
  { id: "default", label: "Default" },
  { id: "aurora", label: "Aurora" },
  { id: "night", label: "Night" },
  { id: "mint", label: "Mint" },
  { id: "ember", label: "Ember" },
];

const PREFS_KEY = "cipherlink-prefs";

const DEFAULT_PREFS = {
  securityNotifications: true,
  twoStepHint: false,
  profilePhoto: "everyone",
  aboutVisibility: "everyone",
  groupsAdd: "everyone",
  enterIsSend: true,
  mediaVisibility: true,
  keepChatsArchived: false,
  messageTone: true,
  messagePreview: true,
  groupTone: true,
  callTone: true,
  statusTone: false,
  inAppSounds: true,
  language: "en",
  defaultChatScreen: "chats",
  autoDownloadPhotos: true,
  autoDownloadAudio: false,
  autoDownloadVideo: false,
  autoDownloadDocs: false,
  useLessData: false,
};

const NAV = [
  { id: "general", label: "General" },
  { id: "privacy", label: "Privacy" },
  { id: "chats", label: "Chats" },
  { id: "notifications", label: "Notifications" },
  { id: "storage", label: "Storage and data" },
  { id: "help", label: "Help" },
];

const SECTION_META = {
  general: { title: "General", subtitle: "Manage your app preferences" },
  privacy: { title: "Privacy", subtitle: "Manage your privacy settings" },
  chats: { title: "Chats", subtitle: "Customize your conversations" },
  notifications: { title: "Notifications", subtitle: "Manage message and call notifications" },
  storage: { title: "Storage and data", subtitle: "Manage storage and network usage" },
  help: { title: "Help", subtitle: "Need help with CipherLink?" },
};

function loadPrefs() {
  try {
    return { ...DEFAULT_PREFS, ...JSON.parse(localStorage.getItem(PREFS_KEY) || "{}") };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

function savePrefs(next) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}

function mapInitialView(raw) {
  if (!raw || raw === "home" || raw === "account") return "general";
  if (raw === "chats-theme" || raw === "general-appearance") return "general-appearance";
  if (raw === "chats-wallpaper") return "chats-wallpaper";
  if (raw === "help-app") return "help";
  if (raw === "privacy-lastseen" || raw === "privacy-photo") return raw;
  if (NAV.some((n) => n.id === raw)) return raw;
  return "general";
}

function Icon({ d, children }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {children || (
        <path d={d} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  );
}

function NavIcon({ id }) {
  if (id === "general") {
    return (
      <Icon>
        <path d="M10.2 3.6h3.6l.5 2.1a6.8 6.8 0 0 1 1.6.9l2-.9 1.8 3.1-1.6 1.4c.1.4.2.8.2 1.3s-.1.9-.2 1.3l1.6 1.4-1.8 3.1-2-.9a6.8 6.8 0 0 1-1.6.9l-.5 2.1h-3.6l-.5-2.1a6.8 6.8 0 0 1-1.6-.9l-2 .9-1.8-3.1 1.6-1.4A6.6 6.6 0 0 1 6.5 12c0-.5.1-.9.2-1.3L5.1 9.3 6.9 6.2l2 .9a6.8 6.8 0 0 1 1.6-.9l.5-2.1Z" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinejoin="round" />
        <circle cx="12" cy="12" r="2.4" fill="none" stroke="currentColor" strokeWidth="1.55" />
      </Icon>
    );
  }
  if (id === "privacy") {
    return (
      <Icon>
        <path d="M8 10.5V8.4a4 4 0 0 1 8 0v2.1" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        <rect x="6" y="10.5" width="12" height="9" rx="2" fill="none" stroke="currentColor" strokeWidth="1.7" />
      </Icon>
    );
  }
  if (id === "chats") {
    return <Icon d="M5 6.5h14v8.2a1.8 1.8 0 0 1-1.8 1.8H10l-3.4 2.6V16.5H6.8A1.8 1.8 0 0 1 5 14.7V6.5Z" />;
  }
  if (id === "notifications") {
    return <Icon d="M6.5 16.5h11M8 16.5V10a4 4 0 1 1 8 0v6.5M10.2 18.5a1.8 1.8 0 0 0 3.6 0" />;
  }
  if (id === "storage") {
    return (
      <Icon>
        <ellipse cx="12" cy="6.5" rx="6.5" ry="2.4" fill="none" stroke="currentColor" strokeWidth="1.7" />
        <path d="M5.5 6.5v5c0 1.3 2.9 2.4 6.5 2.4s6.5-1.1 6.5-2.4v-5M5.5 11.5v5c0 1.3 2.9 2.4 6.5 2.4s6.5-1.1 6.5-2.4v-5" fill="none" stroke="currentColor" strokeWidth="1.7" />
      </Icon>
    );
  }
  return (
    <Icon>
      <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="1.7" />
      <path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.3c-.8.4-1.2.9-1.2 1.7M12 16.6h.01" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </Icon>
  );
}

const HERO_BY_CATEGORY = {
  general: {
    eyebrow: "Make it yours",
    line1: "A better chat",
    line2: "experience, your way.",
    lede: "Customize how CipherLink looks and feels.",
    quoteTop: ["Small settings", "Big conversations ♡"],
    quoteBottom: ["Same Conversations", "Brighter Days ♡"],
    art: "toggles",
  },
  privacy: {
    eyebrow: "Stay private",
    line1: "Your space,",
    line2: "your rules.",
    lede: "Control who sees what across CipherLink.",
    quoteTop: ["Quiet by default", "Opened only by you ♡"],
    quoteBottom: ["Private chats", "Peace of mind ♡"],
    art: "lock",
  },
  chats: {
    eyebrow: "Chat your way",
    line1: "Conversations,",
    line2: "beautifully yours.",
    lede: "Tune how messages feel, look, and flow.",
    quoteTop: ["Soft bubbles", "Bright replies ♡"],
    quoteBottom: ["Same friends", "Better vibes ♡"],
    art: "chats",
  },
  notifications: {
    eyebrow: "Stay in the loop",
    line1: "Alerts that",
    line2: "respect your focus.",
    lede: "Choose what pings and what stays quiet.",
    quoteTop: ["Gentle nudges", "Never noisy ♡"],
    quoteBottom: ["Ring soft", "Reply fast ♡"],
    art: "bell",
  },
  storage: {
    eyebrow: "Light & fast",
    line1: "Keep CipherLink",
    line2: "lean and ready.",
    lede: "Manage storage, downloads, and data use.",
    quoteTop: ["Less clutter", "More room ♡"],
    quoteBottom: ["Smart sync", "Smooth chats ♡"],
    art: "storage",
  },
  help: {
    eyebrow: "We've got you",
    line1: "Answers when",
    line2: "you need them.",
    lede: "Guides, support, and CipherLink basics.",
    quoteTop: ["Quick tips", "Clear answers ♡"],
    quoteBottom: ["Ask anything", "We're here ♡"],
    art: "help",
  },
};

function SettingsHero({ category = "general" }) {
  const copy = HERO_BY_CATEGORY[category] || HERO_BY_CATEGORY.general;
  return (
    <div className={`cl-set-hero art-${copy.art}`} aria-hidden="true">
      <p className="cl-set-hero-quote top">
        {copy.quoteTop[0]}
        <br />
        {copy.quoteTop[1]}
      </p>
      <div className="cl-set-hero-copy">
        <p className="cl-set-hero-eyebrow">{copy.eyebrow}</p>
        <h3>
          <span className="line1">{copy.line1}</span>
          <span className="line2">{copy.line2}</span>
        </h3>
        <p className="cl-set-hero-lede">{copy.lede}</p>
      </div>

      <div className="cl-set-hero-art">
        <span className="cl-set-hero-orb o1" />
        <span className="cl-set-hero-orb o2" />
        <span className="cl-set-hero-sparkle" />
        <div className="cl-set-hero-panel">
          {copy.art === "toggles" ? (
            <>
              <span className="bar b1" />
              <span className="bar b2" />
              <span className="toggle on" />
              <span className="toggle" />
              <span className="knob" />
            </>
          ) : (
            <span className={`cl-set-hero-symbol ${copy.art}`} />
          )}
        </div>
        <span className="cl-set-hero-cursor" />
      </div>

      <p className="cl-set-hero-quote bottom">
        {copy.quoteBottom[0]}
        <br />
        {copy.quoteBottom[1]}
      </p>
    </div>
  );
}

function Chevron() {
  return (
    <svg className="cl-set-chevron" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Toggle({ checked, onChange, label }) {
  return (
    <label className="cl-set-toggle">
      <span className="sr-only">{label}</span>
      <input type="checkbox" checked={checked} onChange={onChange} />
      <span className="cl-set-toggle-ui" aria-hidden="true" />
    </label>
  );
}

function SettingRow({ icon, title, subtitle, value, onClick, trailing, staticRow = false }) {
  const className = `cl-set-row${onClick && !staticRow ? " clickable" : ""}`;
  const body = (
    <>
      {icon ? <span className="cl-set-row-ico" aria-hidden="true">{icon}</span> : null}
      <span className="cl-set-row-text">
        <strong>{title}</strong>
        {subtitle ? <small>{subtitle}</small> : null}
      </span>
      {value ? <em className="cl-set-row-value">{value}</em> : null}
      {trailing || (onClick && !staticRow ? <Chevron /> : null)}
    </>
  );
  if (onClick && !staticRow) {
    return (
      <button type="button" className={className} onClick={onClick}>
        {body}
      </button>
    );
  }
  return <div className={`${className} static`}>{body}</div>;
}

function RadioRow({ title, selected, onSelect }) {
  return (
    <button
      type="button"
      className={`cl-set-row clickable radio${selected ? " selected" : ""}`}
      onClick={onSelect}
    >
      <span className="cl-set-row-text">
        <strong>{title}</strong>
      </span>
      <span className={`cl-set-radio${selected ? " on" : ""}`} aria-hidden="true" />
    </button>
  );
}

function LogoutDialog({ busy, onCancel, onConfirm }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  return (
    <div className="cl-set-dialog" role="dialog" aria-modal="true" aria-label="Log out">
      <button type="button" className="cl-menu-scrim" aria-label="Close" onClick={onCancel} />
      <div className="cl-set-dialog-card">
        <h3>Log out?</h3>
        <p>You will need to sign in again to access your account.</p>
        <div className="cl-set-dialog-actions">
          <button type="button" className="ghost" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          <button type="button" className="danger" onClick={onConfirm} disabled={busy}>
            {busy ? "Logging out…" : "Log out"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function SettingsPanel({ onClose, onSaved, onLogout, initialView = "general", previewOnly = false, onViewChange }) {
  const { preference, setPreference, resolved } = useTheme();
  const [settings, setSettings] = useState(null);
  const [prefs, setPrefs] = useState(loadPrefs);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [view, setView] = useState(() => mapInitialView(initialView));
  const [mobileDetail, setMobileDetail] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [logoutBusy, setLogoutBusy] = useState(false);
  const [query, setQuery] = useState("");
  const contentRef = useRef(null);
  const onViewChangeRef = useRef(onViewChange);
  onViewChangeRef.current = onViewChange;

  useEffect(() => {
    setView(mapInitialView(initialView));
    // Open the detail pane whenever Settings is shown so content is never hidden
    // behind the mobile list-only state.
    setMobileDetail(true);
  }, [initialView]);

  useEffect(() => {
    onViewChangeRef.current?.(view);
  }, [view]);

  useEffect(() => {
    if (previewOnly) {
      setSettings({ wallpaper: "default", show_last_seen: true, read_receipts: true });
      return;
    }
    api.settings()
      .then((d) => setSettings(d.settings))
      .catch((e) => {
        setError(e.message);
      });
  }, [previewOnly]);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(""), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  // Keep the content pane pinned to the top when switching sections.
  // Otherwise a tall General scroll position can leave shorter pages looking blank.
  useEffect(() => {
    const el = contentRef.current;
    if (el) el.scrollTop = 0;
  }, [view]);

  const category = useMemo(() => {
    if (view.startsWith("privacy")) return "privacy";
    if (view.startsWith("chats")) return "chats";
    if (view.startsWith("general")) return "general";
    if (view.startsWith("notifications")) return "notifications";
    if (view.startsWith("storage")) return "storage";
    if (view.startsWith("help")) return "help";
    return view;
  }, [view]);

  const filteredNav = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return NAV;
    return NAV.filter((n) => n.label.toLowerCase().includes(q));
  }, [query]);

  async function saveServer(patch) {
    if (previewOnly) {
      setSettings((prev) => ({ ...(prev || {}), ...patch }));
      setToast("Preview only — settings are mocked.");
      return;
    }
    try {
      const d = await api.updateSettings(patch);
      setSettings(d.settings);
      onSaved?.(d.settings);
    } catch (e) {
      setError(e.message);
    }
  }

  function patchPrefs(partial) {
    setPrefs((prev) => {
      const next = { ...prev, ...partial };
      if (!previewOnly) savePrefs(next);
      return next;
    });
  }

  function selectCategory(id) {
    setView(id);
    setMobileDetail(true);
    const el = contentRef.current;
    if (el) el.scrollTop = 0;
  }

  function back() {
    if (view.includes("-") && !["storage", "notifications"].includes(view)) {
      const parent = view.split("-")[0];
      setView(parent === "general" ? "general" : parent);
      return;
    }
    const isMobileLayout =
      typeof window !== "undefined" && window.matchMedia("(max-width: 900px)").matches;
    if (isMobileLayout && mobileDetail) {
      setMobileDetail(false);
      return;
    }
    onClose?.();
  }

  async function confirmLogout() {
    setLogoutBusy(true);
    try {
      await onLogout?.();
    } finally {
      setLogoutBusy(false);
      setLogoutOpen(false);
    }
  }

  const themeLabel =
    preference === "ai"
      ? "Infinite Palette"
      : preference === "system"
        ? `System (${resolved === "dark" ? "Dark" : "Light"})`
        : preference === "dark"
          ? "Dark"
          : "Light";
  const wallpaperLabelText = wallpaperLabel(settings?.wallpaper || "default");
  const defaultScreenLabel =
    prefs.defaultChatScreen === "calls" ? "Calls" : prefs.defaultChatScreen === "status" ? "Status" : "Chats";
  const photoLabel =
    prefs.profilePhoto === "contacts" ? "My contacts" : prefs.profilePhoto === "nobody" ? "Nobody" : "Everyone";

  const meta = SECTION_META[category] || SECTION_META.general;

  function renderContent() {
    if (!settings) {
      return <p className="cl-set-loading">{error || "Loading settings…"}</p>;
    }

    if (view === "general-appearance") {
      return (
        <>
          <header className="cl-set-content-head">
            <h2>Appearance</h2>
            <p>Choose theme and visual style</p>
          </header>
          <div className="cl-set-card">
            <RadioRow
              title="Dark"
              selected={preference === "dark"}
              onSelect={() => {
                if (previewOnly) {
                  setToast("Preview only — use Light/Dark above the live preview.");
                  return;
                }
                setPreference("dark");
              }}
            />
            <RadioRow
              title="Light"
              selected={preference === "light"}
              onSelect={() => {
                if (previewOnly) {
                  setToast("Preview only — use Light/Dark above the live preview.");
                  return;
                }
                setPreference("light");
              }}
            />
            <RadioRow
              title="System default"
              selected={preference === "system"}
              onSelect={() => {
                if (previewOnly) {
                  setToast("Preview only — use Light/Dark above the live preview.");
                  return;
                }
                setPreference("system");
              }}
            />
          </div>
          {previewOnly ? (
            <div className="cl-set-card">
              <SettingRow title="Infinite Palette" subtitle="Edit colors in the studio beside this preview" staticRow />
            </div>
          ) : (
            <AiThemeStudio />
          )}
        </>
      );
    }

    if (view === "general-language") {
      return (
        <>
          <header className="cl-set-content-head">
            <h2>Language</h2>
            <p>Change the app language</p>
          </header>
          <div className="cl-set-card">
            <RadioRow
              title="English"
              selected={prefs.language === "en"}
              onSelect={() => {
                patchPrefs({ language: "en" });
                setToast("Language set to English");
              }}
            />
          </div>
        </>
      );
    }

    if (view === "general-startup") {
      return (
        <>
          <header className="cl-set-content-head">
            <h2>Default chat screen</h2>
            <p>Choose what you see when the app opens</p>
          </header>
          <div className="cl-set-card">
            {[
              { id: "chats", label: "Chats" },
              { id: "calls", label: "Calls" },
              { id: "status", label: "Status" },
            ].map((opt) => (
              <RadioRow
                key={opt.id}
                title={opt.label}
                selected={prefs.defaultChatScreen === opt.id}
                onSelect={() => patchPrefs({ defaultChatScreen: opt.id })}
              />
            ))}
          </div>
        </>
      );
    }

    if (view === "privacy-lastseen") {
      return (
        <>
          <header className="cl-set-content-head">
            <h2>Last seen & online</h2>
            <p>Control who can see your online status</p>
          </header>
          <div className="cl-set-card">
            <RadioRow
              title="Everyone"
              selected={!!settings.show_last_seen}
              onSelect={() => saveServer({ show_last_seen: true })}
            />
            <RadioRow
              title="Nobody"
              selected={!settings.show_last_seen}
              onSelect={() => saveServer({ show_last_seen: false })}
            />
          </div>
          <p className="cl-set-note">
            If you don&apos;t share your last seen, you won&apos;t be able to see other people&apos;s last seen.
          </p>
        </>
      );
    }

    if (view === "privacy-photo") {
      return (
        <>
          <header className="cl-set-content-head">
            <h2>Profile photo visibility</h2>
            <p>Choose who can see your profile photo</p>
          </header>
          <div className="cl-set-card">
            {[
              { id: "everyone", label: "Everyone" },
              { id: "contacts", label: "My contacts" },
              { id: "nobody", label: "Nobody" },
            ].map((opt) => (
              <RadioRow
                key={opt.id}
                title={opt.label}
                selected={prefs.profilePhoto === opt.id}
                onSelect={() => patchPrefs({ profilePhoto: opt.id })}
              />
            ))}
          </div>
        </>
      );
    }

    if (view === "chats-wallpaper") {
      return (
        <>
          <header className="cl-set-content-head">
            <h2>Chat wallpaper</h2>
            <p>Choose a preset, generate with AI, or pick from your gallery</p>
          </header>
          <WallpaperStudio
            previewOnly={previewOnly}
            wallpaper={settings.wallpaper || "default"}
            onApply={async (value) => {
              await saveServer({ wallpaper: value });
            }}
            onToast={setToast}
          />
        </>
      );
    }

    if (view === "notifications-sounds") {
      return (
        <>
          <header className="cl-set-content-head">
            <h2>Notification sounds</h2>
            <p>Choose which events play a sound</p>
          </header>
          <div className="cl-set-card">
            <SettingRow
              title="Message tone"
              subtitle="Play a sound for new messages"
              trailing={
                <Toggle
                  label="Message tone"
                  checked={!!prefs.messageTone}
                  onChange={(e) => patchPrefs({ messageTone: e.target.checked })}
                />
              }
              staticRow
            />
            <SettingRow
              title="Group tone"
              subtitle="Play a sound for group messages"
              trailing={
                <Toggle
                  label="Group tone"
                  checked={!!prefs.groupTone}
                  onChange={(e) => patchPrefs({ groupTone: e.target.checked })}
                />
              }
              staticRow
            />
            <SettingRow
              title="Call ringtone"
              subtitle="Play a sound for incoming calls"
              trailing={
                <Toggle
                  label="Call tone"
                  checked={!!prefs.callTone}
                  onChange={(e) => patchPrefs({ callTone: e.target.checked })}
                />
              }
              staticRow
            />
          </div>
        </>
      );
    }

    if (view === "storage-autodownload") {
      return (
        <>
          <header className="cl-set-content-head">
            <h2>Auto-download media</h2>
            <p>Choose when media should download automatically</p>
          </header>
          <div className="cl-set-card">
            <SettingRow
              title="Photos"
              trailing={
                <Toggle
                  label="Auto-download photos"
                  checked={!!prefs.autoDownloadPhotos}
                  onChange={(e) => patchPrefs({ autoDownloadPhotos: e.target.checked })}
                />
              }
              staticRow
            />
            <SettingRow
              title="Audio"
              trailing={
                <Toggle
                  label="Auto-download audio"
                  checked={!!prefs.autoDownloadAudio}
                  onChange={(e) => patchPrefs({ autoDownloadAudio: e.target.checked })}
                />
              }
              staticRow
            />
            <SettingRow
              title="Videos"
              trailing={
                <Toggle
                  label="Auto-download videos"
                  checked={!!prefs.autoDownloadVideo}
                  onChange={(e) => patchPrefs({ autoDownloadVideo: e.target.checked })}
                />
              }
              staticRow
            />
            <SettingRow
              title="Documents"
              trailing={
                <Toggle
                  label="Auto-download documents"
                  checked={!!prefs.autoDownloadDocs}
                  onChange={(e) => patchPrefs({ autoDownloadDocs: e.target.checked })}
                />
              }
              staticRow
            />
          </div>
        </>
      );
    }

    if (category === "general") {
      return (
        <>
          <header className="cl-set-content-head">
            <h2>{meta.title}</h2>
            <p>{meta.subtitle}</p>
          </header>
          <SettingsHero category="general" />
          <div className="cl-set-card">
            <SettingRow
              icon={
                <Icon>
                  <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="1.6" />
                  <path
                    d="M4 12h16M12 4c2.2 2.4 3.3 5 3.3 8s-1.1 5.6-3.3 8c-2.2-2.4-3.3-5-3.3-8s1.1-5.6 3.3-8Z"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                  />
                </Icon>
              }
              title="Language"
              subtitle="Change the app language"
              value="English"
              onClick={() => setView("general-language")}
            />
            <SettingRow
              icon={<Icon d="M12 4.5v2.2M12 17.3v2.2M4.5 12h2.2M17.3 12h2.2M6.4 6.4l1.6 1.6M16 16l1.6 1.6M17.6 6.4 16 8M8 16l-1.6 1.6" />}
              title="Appearance"
              subtitle="Choose theme and visual style"
              value={themeLabel}
              onClick={() => setView("general-appearance")}
            />
            <SettingRow
              icon={<Icon d="M5 6.5h14v8.2a1.8 1.8 0 0 1-1.8 1.8H10l-3.4 2.6V16.5H6.8A1.8 1.8 0 0 1 5 14.7V6.5Z" />}
              title="Default chat screen"
              subtitle="Choose what you see when the app opens"
              value={defaultScreenLabel}
              onClick={() => setView("general-startup")}
            />
            <SettingRow
              icon={<Icon d="M6 10.5v-.8a6 6 0 0 1 12 0v.8l1.4 2.2H4.6L6 10.5ZM10 17a2 2 0 0 0 4 0" />}
              title="In-app sounds"
              subtitle="Play sounds for messages and calls"
              trailing={
                <Toggle
                  label="In-app sounds"
                  checked={!!prefs.inAppSounds}
                  onChange={(e) => {
                    const on = e.target.checked;
                    patchPrefs({
                      inAppSounds: on,
                      messageTone: on,
                      callTone: on,
                      groupTone: on,
                    });
                  }}
                />
              }
              staticRow
            />
          </div>
        </>
      );
    }

    if (category === "privacy") {
      return (
        <>
          <header className="cl-set-content-head">
            <h2>{meta.title}</h2>
            <p>{meta.subtitle}</p>
          </header>
          <SettingsHero category="privacy" />
          <div className="cl-set-card">
            <SettingRow
              title="Last seen & online"
              subtitle="Control who can see your online status"
              value={settings.show_last_seen ? "Everyone" : "Nobody"}
              onClick={() => setView("privacy-lastseen")}
            />
            <SettingRow
              title="Read receipts"
              subtitle="Show when messages have been read"
              trailing={
                <Toggle
                  label="Read receipts"
                  checked={!!settings.read_receipts}
                  onChange={(e) => saveServer({ read_receipts: e.target.checked })}
                />
              }
              staticRow
            />
            <SettingRow
              title="Blocked contacts"
              subtitle="Manage blocked users"
              onClick={() => setToast("Open a chat → menu → Block to manage blocked contacts")}
            />
            <SettingRow
              title="Profile photo visibility"
              subtitle="Choose who can see your profile photo"
              value={photoLabel}
              onClick={() => setView("privacy-photo")}
            />
          </div>
        </>
      );
    }

    if (category === "chats") {
      return (
        <>
          <header className="cl-set-content-head">
            <h2>{meta.title}</h2>
            <p>{meta.subtitle}</p>
          </header>
          <SettingsHero category="chats" />
          <div className="cl-set-card">
            <SettingRow
              title="Enter to send"
              subtitle="Press Enter to send messages"
              trailing={
                <Toggle
                  label="Enter to send"
                  checked={!!prefs.enterIsSend}
                  onChange={(e) => patchPrefs({ enterIsSend: e.target.checked })}
                />
              }
              staticRow
            />
            <SettingRow
              title="Chat wallpaper"
              subtitle="Choose your default chat wallpaper"
              value={wallpaperLabelText}
              onClick={() => setView("chats-wallpaper")}
            />
            <SettingRow
              title="Media visibility"
              subtitle="Show downloaded media in your device gallery"
              trailing={
                <Toggle
                  label="Media visibility"
                  checked={!!prefs.mediaVisibility}
                  onChange={(e) => patchPrefs({ mediaVisibility: e.target.checked })}
                />
              }
              staticRow
            />
            <SettingRow
              title="Chat history"
              subtitle="Manage or clear chat history"
              onClick={() => setToast("Use a chat menu → Clear chat to manage history")}
            />
          </div>
        </>
      );
    }

    if (category === "notifications") {
      return (
        <>
          <header className="cl-set-content-head">
            <h2>{meta.title}</h2>
            <p>{meta.subtitle}</p>
          </header>
          <SettingsHero category="notifications" />
          <div className="cl-set-card">
            <SettingRow
              title="Message notifications"
              subtitle="Notifications for new messages"
              trailing={
                <Toggle
                  label="Message notifications"
                  checked={!!prefs.messagePreview}
                  onChange={(e) => patchPrefs({ messagePreview: e.target.checked })}
                />
              }
              staticRow
            />
            <SettingRow
              title="Group notifications"
              subtitle="Notifications for group messages"
              trailing={
                <Toggle
                  label="Group notifications"
                  checked={!!prefs.groupTone}
                  onChange={(e) => patchPrefs({ groupTone: e.target.checked })}
                />
              }
              staticRow
            />
            <SettingRow
              title="Call notifications"
              subtitle="Notifications for incoming calls"
              trailing={
                <Toggle
                  label="Call notifications"
                  checked={!!prefs.callTone}
                  onChange={(e) => patchPrefs({ callTone: e.target.checked })}
                />
              }
              staticRow
            />
            <SettingRow
              title="Notification sounds"
              subtitle="Choose notification sound"
              onClick={() => setView("notifications-sounds")}
            />
          </div>
        </>
      );
    }

    if (category === "storage") {
      return (
        <>
          <header className="cl-set-content-head">
            <h2>{meta.title}</h2>
            <p>{meta.subtitle}</p>
          </header>
          <SettingsHero category="storage" />
          <div className="cl-set-card">
            <SettingRow
              title="Storage usage"
              subtitle="See how much storage CipherLink is using"
              onClick={() => setToast("Open Media from the rail to review shared files")}
            />
            <SettingRow
              title="Auto-download media"
              subtitle="Choose when media should download automatically"
              onClick={() => setView("storage-autodownload")}
            />
            <SettingRow
              title="Network usage"
              subtitle={prefs.useLessData ? "Using less data" : "Standard"}
              trailing={
                <Toggle
                  label="Use less data"
                  checked={!!prefs.useLessData}
                  onChange={(e) => patchPrefs({ useLessData: e.target.checked })}
                />
              }
              staticRow
            />
          </div>
        </>
      );
    }

    if (category === "help") {
      return (
        <>
          <header className="cl-set-content-head">
            <h2>{meta.title}</h2>
            <p>{meta.subtitle}</p>
          </header>
          <SettingsHero category="help" />
          <div className="cl-set-card">
            <SettingRow
              title="Help centre"
              subtitle="Get help with CipherLink"
              onClick={() => setToast("Tip: chats use AES-256-GCM + RSA-OAEP encryption")}
            />
            <SettingRow
              title="Contact us"
              subtitle="Contact the CipherLink team"
              onClick={() => setToast("Contact your CipherLink administrator")}
            />
            <SettingRow
              title="Privacy policy"
              subtitle="Read our privacy policy"
              onClick={() =>
                setToast("Messages are stored as ciphertext — only you and the recipient unlock them")
              }
            />
            <SettingRow title="App version" subtitle="CipherLink v1.0.0" staticRow />
          </div>
        </>
      );
    }

    return (
      <p className="cl-set-loading" role="status">
        Unknown settings section.
      </p>
    );
  }

  return (
    <section className={`cl-settings-shell${mobileDetail ? " detail-open" : ""}`} aria-label="Settings">
      <div className="cl-set-glow" aria-hidden="true" />

      <aside className="cl-set-nav" aria-label="Settings categories">
        <header className="cl-set-nav-top">
          <button type="button" className="cl-set-close" onClick={onClose} aria-label="Close settings">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 6 9 12l6 6" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
            </svg>
          </button>
          <h1>Settings</h1>
        </header>

        <label className="cl-set-search">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.7" />
            <path d="M16.2 16.2 20 20" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          </svg>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search settings"
            aria-label="Search settings"
          />
        </label>

        <nav className="cl-set-nav-list">
          {filteredNav.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`cl-set-nav-item${category === item.id ? " active" : ""}`}
              onClick={() => selectCategory(item.id)}
            >
              <span className="cl-set-nav-ico" aria-hidden="true">
                <NavIcon id={item.id} />
              </span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <button type="button" className="cl-set-logout" onClick={() => setLogoutOpen(true)}>
          <span className="cl-set-nav-ico" aria-hidden="true">
            <Icon d="M10 5H7.5A2.5 2.5 0 0 0 5 7.5v9A2.5 2.5 0 0 0 7.5 19H10M14 8l4 4-4 4M9.5 12H18" />
          </span>
          <span className="cl-set-logout-text">
            <strong>Log out</strong>
            <small>Log out from this device</small>
          </span>
        </button>
      </aside>

      <div className="cl-set-main">
        <header className="cl-set-main-bar">
          <button type="button" className="cl-set-back" onClick={back} aria-label="Back">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 6 9 12l6 6" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
            </svg>
          </button>
          <h2>{SECTION_META[category]?.title || "Settings"}</h2>
        </header>

        {error ? (
          <p className="cl-set-error" role="alert">
            {error}
          </p>
        ) : null}
        {toast ? <div className="cl-set-toast">{toast}</div> : null}

        <div className="cl-set-content" ref={contentRef}>
          {renderContent()}
        </div>
      </div>

      {logoutOpen ? (
        <LogoutDialog
          busy={logoutBusy}
          onCancel={() => setLogoutOpen(false)}
          onConfirm={confirmLogout}
        />
      ) : null}
    </section>
  );
}
