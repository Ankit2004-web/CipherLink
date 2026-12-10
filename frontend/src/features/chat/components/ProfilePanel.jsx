import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/shared/api/client";
import { useTheme } from "@/app/providers/ThemeProvider.jsx";
import { usePreviewSandbox } from "@/features/chat/components/ai-theme/preview/PreviewSandbox.jsx";
import { LogoutIcon } from "@/shared/icons";
import { avatarHue, initials } from "../utils";
import { makeContactQrDataUrl } from "@/shared/lib/qrcode";
import { makeContactShareUrl } from "@/shared/lib/contactLink";

const PREFS_KEY = "cipherlink-prefs";
const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const AVATAR_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

function loadTwoStep() {
  try {
    const p = JSON.parse(localStorage.getItem(PREFS_KEY) || "{}");
    return !!p.twoStepHint;
  } catch {
    return false;
  }
}

function Chevron() {
  return (
    <svg className="cl-prof-chevron" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Row({ icon, title, value, subtitle, onClick, trailing, danger = false, button = true }) {
  const className = `cl-prof-row${danger ? " danger" : ""}${onClick ? " clickable" : ""}`;
  const body = (
    <>
      <span className={`cl-prof-row-ico${danger ? " danger" : ""}`} aria-hidden="true">
        {icon}
      </span>
      <span className="cl-prof-row-text">
        <strong>{title}</strong>
        {value ? <em>{value}</em> : null}
        {subtitle ? <small>{subtitle}</small> : null}
      </span>
      {trailing || (onClick ? <Chevron /> : null)}
    </>
  );
  if (button && onClick) {
    return (
      <button type="button" className={className} onClick={onClick}>
        {body}
      </button>
    );
  }
  return <div className={className}>{body}</div>;
}

function EditDialog({ title, label, value, maxLength, onClose, onSave }) {
  const [text, setText] = useState(value || "");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setErr("");
    try {
      await onSave(text.trim());
      onClose();
    } catch (ex) {
      setErr(ex.message || "Could not save");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="cl-prof-dialog" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" className="cl-menu-scrim" aria-label="Close" onClick={onClose} />
      <form className="cl-prof-dialog-card" onSubmit={submit}>
        <h3>{title}</h3>
        <label>
          {label}
          <input
            ref={inputRef}
            value={text}
            maxLength={maxLength}
            onChange={(e) => setText(e.target.value)}
          />
        </label>
        {err ? <p className="cl-prof-error">{err}</p> : null}
        <div className="cl-prof-dialog-actions">
          <button type="button" className="ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}

function InfoDialog({ title, body, onClose }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="cl-prof-dialog" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" className="cl-menu-scrim" aria-label="Close" onClick={onClose} />
      <div className="cl-prof-dialog-card">
        <h3>{title}</h3>
        <p className="cl-prof-dialog-body">{body}</p>
        <div className="cl-prof-dialog-actions">
          <button type="button" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

function QrDialog({ username, displayName, onClose }) {
  const fallbackUrl = makeContactShareUrl(
    username,
    typeof window !== "undefined" ? window.location.origin : ""
  );
  const [qr, setQr] = useState({ url: fallbackUrl, dataUrl: "", local: true });

  useEffect(() => {
    let cancelled = false;
    makeContactQrDataUrl(username)
      .then((next) => {
        if (!cancelled) setQr(next);
      })
      .catch(() => {
        if (!cancelled) setQr({ url: fallbackUrl, dataUrl: "", local: true });
      });
    return () => {
      cancelled = true;
    };
  }, [username, fallbackUrl]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(qr.url);
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="cl-prof-dialog" role="dialog" aria-modal="true" aria-label="My QR code">
      <button type="button" className="cl-menu-scrim" aria-label="Close" onClick={onClose} />
      <div className="cl-prof-dialog-card cl-prof-qr-card">
        <h3>My QR code</h3>
        <p className="cl-prof-dialog-body">
          Others can scan this to open a chat with <strong>{displayName || username}</strong>.
        </p>
        {qr.dataUrl ? (
          <img className="cl-prof-qr-img" src={qr.dataUrl} alt={`QR code for @${username}`} />
        ) : (
          <div className="cl-prof-qr-img" aria-hidden="true" />
        )}
        <p className="cl-prof-qr-user">@{username}</p>
        {qr.local ? (
          <p className="cl-prof-qr-hint">Phones must be on the same Wi‑Fi as this computer.</p>
        ) : null}
        <div className="cl-prof-dialog-actions">
          <button type="button" className="ghost" onClick={copyLink} disabled={!qr.url}>
            Copy link
          </button>
          <button type="button" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

function LogoutDialog({ onCancel, onConfirm, busy }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  return (
    <div className="cl-prof-dialog" role="dialog" aria-modal="true" aria-label="Log out">
      <button type="button" className="cl-menu-scrim" aria-label="Close" onClick={onCancel} />
      <div className="cl-prof-dialog-card">
        <h3>Log out?</h3>
        <p className="cl-prof-dialog-body">You will need to sign in again to access your account.</p>
        <div className="cl-prof-dialog-actions">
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

export default function ProfilePanel({
  user,
  onClose,
  onLogout,
  onToast,
  onNavigateSettings,
  onProfileSaved,
}) {
  const { preference, resolved } = useTheme();
  const preview = usePreviewSandbox();
  const fileRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [baseline, setBaseline] = useState(null);
  const [displayName, setDisplayName] = useState("");
  const [about, setAbout] = useState("");
  const [avatarMediaId, setAvatarMediaId] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [username, setUsername] = useState(user?.username || "");
  const [email, setEmail] = useState(null);
  const [dialog, setDialog] = useState(null); // name | about | username | email | qr | logout
  const [logoutBusy, setLogoutBusy] = useState(false);
  const twoStepOn = loadTwoStep();
  const themeLabel =
    preference === "ai"
      ? "Infinite Palette"
      : preference === "system"
        ? `System (${resolved === "dark" ? "Dark" : "Light"})`
        : preference === "dark"
          ? "Dark theme"
          : "Light theme";

  const dirty = useMemo(() => {
    if (!baseline) return false;
    return (
      displayName.trim() !== (baseline.display_name || "") ||
      about.trim() !== (baseline.about || "") ||
      avatarMediaId !== (baseline.avatar_media_id || null) ||
      !!avatarPreview
    );
  }, [baseline, displayName, about, avatarMediaId, avatarPreview]);

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      setError("");
      try {
        const data = preview?.enabled
          ? { profile: preview.profile || { username: user?.username, display_name: user?.display_name || user?.username, about: "Available · Encrypted profile" } }
          : await api.profile();
        if (!alive) return;
        const p = data.profile;
        setBaseline({
          display_name: p.display_name || p.username,
          about: p.about || "",
          avatar_media_id: p.avatar_media_id || null,
        });
        setDisplayName(p.display_name || p.username);
        setAbout(p.about || "");
        setAvatarMediaId(p.avatar_media_id || null);
        setUsername(p.username);
        setEmail(p.email || null);
        setAvatarPreview(null);
      } catch (err) {
        if (alive) setError(err.message || "Could not load profile");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && !dialog) {
        if (dirty && !window.confirm("Discard unsaved changes?")) return;
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dialog, dirty, onClose]);

  function requestClose() {
    if (dirty && !window.confirm("Discard unsaved changes?")) return;
    onClose();
  }

  async function saveChanges() {
    if (preview?.enabled) {
      onToast?.("Preview only — profile changes are mocked.");
      return;
    }
    if (!dirty || saving) return;
    setSaving(true);
    setError("");
    try {
      let nextAvatar = avatarMediaId;
      if (avatarPreview?.file) {
        const file = avatarPreview.file;
        if (!AVATAR_TYPES.has(file.type)) {
          throw new Error("Use JPG, PNG, WEBP, or GIF.");
        }
        if (file.size > MAX_AVATAR_BYTES) {
          throw new Error("Image must be 5MB or smaller.");
        }
        const uploaded = await api.uploadMedia(file);
        nextAvatar = uploaded.media?.id ?? uploaded.id;
        setAvatarMediaId(nextAvatar);
      }
      const updated = await api.updateProfile({
        display_name: displayName.trim().slice(0, 80),
        about: about.trim().slice(0, 200),
        avatar_media_id: nextAvatar,
      });
      const p = updated.profile;
      setBaseline({
        display_name: p.display_name || p.username,
        about: p.about || "",
        avatar_media_id: p.avatar_media_id || null,
      });
      setDisplayName(p.display_name || p.username);
      setAbout(p.about || "");
      setAvatarMediaId(p.avatar_media_id || null);
      if (avatarPreview?.url) URL.revokeObjectURL(avatarPreview.url);
      setAvatarPreview(null);
      onToast?.("Profile updated");
      onProfileSaved?.(p);
    } catch (err) {
      setError(err.message || "Could not save profile");
    } finally {
      setSaving(false);
    }
  }

  function onPickAvatar(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!AVATAR_TYPES.has(file.type)) {
      setError("Use JPG, PNG, WEBP, or GIF.");
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setError("Image must be 5MB or smaller.");
      return;
    }
    if (avatarPreview?.url) URL.revokeObjectURL(avatarPreview.url);
    setAvatarPreview({ file, url: URL.createObjectURL(file) });
    setError("");
  }

  async function confirmLogout() {
    setLogoutBusy(true);
    try {
      await onLogout?.();
    } finally {
      setLogoutBusy(false);
      setDialog(null);
    }
  }

  const avatarSrc =
    avatarPreview?.url ||
    (avatarMediaId ? api.mediaUrl(avatarMediaId) : null);

  return (
    <section className="cl-profile-page" aria-label="Profile">
      <div className="cl-profile-glow" aria-hidden="true">
        <span className="cl-profile-orb o1" />
        <span className="cl-profile-orb o2" />
        <span className="cl-profile-orb o3" />
        <span className="cl-profile-curve c1" />
        <span className="cl-profile-curve c2" />
        <span className="cl-profile-spark s1" />
        <span className="cl-profile-spark s2" />
      </div>

      <header className="cl-profile-top">
        <div className="cl-profile-top-left">
          <button type="button" className="cl-profile-close" aria-label="Close profile" onClick={requestClose}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M7 7l10 10M17 7 7 17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
          <h1>Profile</h1>
        </div>
        <button
          type="button"
          className="cl-profile-save"
          disabled={!dirty || saving || loading}
          onClick={saveChanges}
        >
          {saving ? "Saving…" : "Save changes"}
        </button>
      </header>

      {loading ? (
        <p className="cl-prof-loading">Loading profile…</p>
      ) : (
        <div className="cl-profile-scroll">
          <div className="cl-profile-column">
            {error ? (
              <p className="cl-prof-error banner" role="alert">
                {error}
              </p>
            ) : null}

            <div className="cl-profile-hero">
              <div className="cl-profile-hero-frame">
                <div className="cl-profile-hero-art" aria-hidden="true">
                  <span className="cl-ph-glow" />
                  <span className="cl-ph-orb o1" />
                  <span className="cl-ph-orb o2" />
                  <span className="cl-ph-orb o3" />
                  <span className="cl-ph-orb o4" />
                  <span className="cl-ph-spark s1" />
                  <span className="cl-ph-spark s2" />
                  <span className="cl-ph-spark s3" />
                </div>

                <p className="cl-ph-quote left" aria-hidden="true">
                  Your
                  <br />
                  Person
                  <br />
                  Brightest
                  <br />
                  Conversations ♡
                </p>
                <svg className="cl-ph-arrow left" viewBox="0 0 64 48" aria-hidden="true">
                  <path
                    d="M8 36c10-18 22-26 40-28"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                  />
                  <path
                    d="M40 4c4 2 8 4 10 8M40 4c2 5 3 9 2 14"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                  />
                </svg>

                <div className="cl-profile-avatar-wrap">
                  <button
                    type="button"
                    className="cl-profile-avatar"
                    style={
                      avatarSrc
                        ? undefined
                        : { background: `hsl(${avatarHue(username)} 55% 42%)` }
                    }
                    onClick={() => fileRef.current?.click()}
                    aria-label="Change profile photo"
                  >
                    {avatarSrc ? (
                      <img src={avatarSrc} alt="" />
                    ) : (
                      <span>{initials(displayName || username)}</span>
                    )}
                  </button>
                  <button
                    type="button"
                    className="cl-profile-avatar-edit"
                    onClick={() => fileRef.current?.click()}
                    aria-label="Edit profile photo"
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        d="M5 16.5 14.8 6.7a1.8 1.8 0 0 1 2.5 0l1.5 1.5a1.8 1.8 0 0 1 0 2.5L9 20.5H5v-4Z"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    hidden
                    onChange={onPickAvatar}
                  />
                </div>

                <svg className="cl-ph-arrow right" viewBox="0 0 64 48" aria-hidden="true">
                  <path
                    d="M56 36C46 18 34 10 16 8"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                  />
                  <path
                    d="M24 4c-4 2-8 4-10 8M24 4c-2 5-3 9-2 14"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                  />
                </svg>
                <p className="cl-ph-quote right" aria-hidden="true">
                  A better you
                  <br />
                  for bigger
                  <br />
                  chats ♡
                </p>
              </div>

              <button
                type="button"
                className="cl-profile-name"
                onClick={() => setDialog("name")}
                aria-label="Edit display name"
              >
                {displayName || username}
              </button>
              <p className="cl-profile-handle">@{username}</p>
              {about ? <p className="cl-profile-about-line">{about}</p> : null}

              <button type="button" className="cl-profile-qr-btn" onClick={() => setDialog("qr")}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    d="M5 5h5v5H5V5Zm9 0h5v5h-5V5ZM5 14h5v5H5v-5Zm9 2h2v2h-2v-2Zm3-2h2v2h-2v-2Zm-3 5h2v2h-2v-2Zm3 0h2v2h-2v-2Zm-5-3h2v2h-2v-2Z"
                    fill="currentColor"
                  />
                </svg>
                My QR code
              </button>
            </div>

            <p className="cl-prof-section-title">Account</p>
            <div className="cl-prof-card">
              <Row
                icon={
                  <svg viewBox="0 0 24 24">
                    <circle cx="12" cy="9" r="3.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
                    <path d="M6.5 18.2c1.4-2.2 3.3-3.3 5.5-3.3s4.1 1.1 5.5 3.3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                }
                title="Username"
                value={`@${username}`}
                onClick={() => setDialog("username")}
              />
              <Row
                icon={
                  <svg viewBox="0 0 24 24">
                    <rect x="4" y="6.5" width="16" height="11" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6" />
                    <path d="m5.5 8.2 6.5 4.4 6.5-4.4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                }
                title="Email"
                value={email || "Not linked"}
                onClick={() => setDialog("email")}
              />
            </div>

            <p className="cl-prof-section-title">About</p>
            <div className="cl-prof-card">
              <Row
                icon={
                  <svg viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="1.6" />
                    <path d="M12 10.5V17M12 7.5h.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                  </svg>
                }
                title="About me"
                value={about || "Add a short bio"}
                onClick={() => setDialog("about")}
                trailing={
                  <span className="cl-prof-edit-pill" aria-hidden="true">
                    Edit
                  </span>
                }
              />
            </div>

            <p className="cl-prof-section-title">Security</p>
            <div className="cl-prof-card">
              <Row
                icon={
                  <svg viewBox="0 0 24 24">
                    <path d="M8 10.5V8.4a4 4 0 0 1 8 0v2.1" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                    <rect x="6" y="10.5" width="12" height="9" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6" />
                  </svg>
                }
                title="Two-step verification"
                value={twoStepOn ? "On" : "Off"}
                onClick={() => onNavigateSettings?.("privacy")}
              />
              <Row
                icon={
                  <svg viewBox="0 0 24 24">
                    <path
                      d="M12 4.5c4.2 1.2 7.2 2.1 9 2.7v7.5c0 5.4-3.6 9.9-9 12.2-5.4-2.3-9-6.8-9-12.2V7.2c1.8-.6 4.8-1.5 9-2.7Z"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinejoin="round"
                    />
                  </svg>
                }
                title="Message encryption"
                subtitle="AES-256-GCM + RSA-OAEP for private chats"
                onClick={() => onNavigateSettings?.("help")}
              />
            </div>

            <p className="cl-prof-section-title">Preferences</p>
            <div className="cl-prof-card">
              <Row
                icon={
                  <svg viewBox="0 0 24 24">
                    <path d="M6.5 16.5h11M8 16.5V10a4 4 0 1 1 8 0v6.5M10.2 18.5a1.8 1.8 0 0 0 3.6 0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                }
                title="Notifications"
                subtitle="Manage message, group & call notifications"
                onClick={() => onNavigateSettings?.("notifications")}
              />
              <Row
                icon={
                  <svg viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
                    <path d="M12 4.5v2.2M12 17.3v2.2M4.5 12h2.2M17.3 12h2.2M6.4 6.4l1.6 1.6M16 16l1.6 1.6M17.6 6.4 16 8M8 16l-1.6 1.6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                }
                title="Appearance"
                value={themeLabel}
                onClick={() => onNavigateSettings?.("general-appearance")}
              />
            </div>

            <p className="cl-prof-section-title">Data</p>
            <div className="cl-prof-card">
              <Row
                icon={
                  <svg viewBox="0 0 24 24">
                    <ellipse cx="12" cy="6.5" rx="6.5" ry="2.4" fill="none" stroke="currentColor" strokeWidth="1.6" />
                    <path d="M5.5 6.5v5c0 1.3 2.9 2.4 6.5 2.4s6.5-1.1 6.5-2.4v-5M5.5 11.5v5c0 1.3 2.9 2.4 6.5 2.4s6.5-1.1 6.5-2.4v-5" fill="none" stroke="currentColor" strokeWidth="1.6" />
                  </svg>
                }
                title="Storage and data"
                subtitle="Manage storage usage and network"
                onClick={() => onNavigateSettings?.("storage")}
              />
            </div>

            <div className="cl-prof-card danger">
              <Row
                danger
                icon={<LogoutIcon />}
                title="Log out"
                subtitle="Log out from this device"
                onClick={() => setDialog("logout")}
              />
            </div>
          </div>
        </div>
      )}

      {dialog === "name" ? (
        <EditDialog
          title="Display name"
          label="Name"
          value={displayName}
          maxLength={80}
          onClose={() => setDialog(null)}
          onSave={async (v) => {
            if (!v) throw new Error("Name cannot be empty.");
            setDisplayName(v);
          }}
        />
      ) : null}
      {dialog === "about" ? (
        <EditDialog
          title="About me"
          label="About"
          value={about}
          maxLength={200}
          onClose={() => setDialog(null)}
          onSave={async (v) => setAbout(v)}
        />
      ) : null}
      {dialog === "username" ? (
        <InfoDialog
          title="Username"
          body={`Your username is @${username}. Usernames can't be changed after account creation.`}
          onClose={() => setDialog(null)}
        />
      ) : null}
      {dialog === "email" ? (
        <InfoDialog
          title="Email"
          body={
            email
              ? `Signed in with ${email}. Email is managed by your sign-in method and can't be edited here.`
              : "No email is linked to this account. Sign in with Google to associate an email."
          }
          onClose={() => setDialog(null)}
        />
      ) : null}
      {dialog === "qr" ? (
        <QrDialog username={username} displayName={displayName} onClose={() => setDialog(null)} />
      ) : null}
      {dialog === "logout" ? (
        <LogoutDialog
          busy={logoutBusy}
          onCancel={() => setDialog(null)}
          onConfirm={confirmLogout}
        />
      ) : null}
    </section>
  );
}
