import { useEffect, useState } from "react";
import { api } from "@/shared/api/client";

const WALLPAPERS = [
  { id: "default", label: "Default" },
  { id: "aurora", label: "Aurora" },
  { id: "night", label: "Night" },
  { id: "mint", label: "Mint" },
  { id: "ember", label: "Ember" },
];

export default function SettingsPanel({ onClose, onSaved }) {
  const [settings, setSettings] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.settings().then((d) => setSettings(d.settings)).catch((e) => setError(e.message));
  }, []);

  async function save(patch) {
    try {
      const d = await api.updateSettings(patch);
      setSettings(d.settings);
      onSaved?.(d.settings);
    } catch (e) {
      setError(e.message);
    }
  }

  if (!settings) {
    return (
      <div className="cl-settings-panel">
        <header className="cl-panel-header">
          <h2>Settings</h2>
          <button type="button" className="cl-icon-btn" onClick={onClose}>✕</button>
        </header>
        <p className="cl-empty-hint">{error || "Loading…"}</p>
      </div>
    );
  }

  return (
    <div className="cl-settings-panel">
      <header className="cl-panel-header row">
        <div>
          <h2>Settings</h2>
          <p>Privacy & chat appearance</p>
        </div>
        <button type="button" className="cl-icon-btn" onClick={onClose}>✕</button>
      </header>

      {error ? <p className="cl-error">{error}</p> : null}

      <label className="cl-switch-row">
        <span>Last seen</span>
        <input
          type="checkbox"
          checked={!!settings.show_last_seen}
          onChange={(e) => save({ show_last_seen: e.target.checked })}
        />
      </label>
      <label className="cl-switch-row">
        <span>Read receipts</span>
        <input
          type="checkbox"
          checked={!!settings.read_receipts}
          onChange={(e) => save({ read_receipts: e.target.checked })}
        />
      </label>

      <h3 className="cl-section-label">Chat wallpaper</h3>
      <div className="cl-wallpaper-pick">
        {WALLPAPERS.map((w) => (
          <button
            key={w.id}
            type="button"
            className={`wp ${w.id}${settings.wallpaper === w.id ? " active" : ""}`}
            onClick={() => save({ wallpaper: w.id })}
          >
            {w.label}
          </button>
        ))}
      </div>
    </div>
  );
}
