import { useEffect, useId, useRef, useState } from "react";
import { api } from "@/shared/api/client";
import {
  WALLPAPER_ACCEPT,
  WALLPAPER_PRESETS,
  WALLPAPER_PROMPT_MAX,
  customWallpaperValue,
  parseCustomWallpaperId,
  sanitizeWallpaperValue,
  validateWallpaperFile,
  validateWallpaperPrompt,
  wallpaperLabel,
} from "@/shared/wallpaper/wallpaperUtils.js";

const PRESET_META = {
  default: {
    hint: "Subtle pattern",
    swatch: "linear-gradient(145deg, #1a1228 0%, #2d2248 45%, #1a1228 100%)",
  },
  aurora: {
    hint: "Soft light wash",
    swatch: "linear-gradient(135deg, #F7F5FF 0%, #EEE9FF 40%, #B6FF3B 100%)",
  },
  night: {
    hint: "Deep dark tones",
    swatch: "linear-gradient(135deg, #0B0812 0%, #281B3D 100%)",
  },
  mint: {
    hint: "Fresh green tint",
    swatch: "linear-gradient(135deg, #ECFDF5 0%, #A7F3D0 100%)",
  },
  ember: {
    hint: "Warm amber glow",
    swatch: "linear-gradient(135deg, #FFF7ED 0%, #FDBA74 100%)",
  },
};

const PROMPT_IDEAS = [
  "Soft aurora over a dark violet sky",
  "Warm paper texture with faint geometric lines",
  "Misty mint gradient with subtle noise",
  "Ember sunset haze for evening chats",
];

function resolvePreviewUrl(wallpaper) {
  const id = parseCustomWallpaperId(wallpaper);
  return id != null ? api.mediaUrl(id) : null;
}

export default function WallpaperStudio({ wallpaper = "default", onApply, onToast, previewOnly = false }) {
  const promptId = useId();
  const fileRef = useRef(null);
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [preview, setPreview] = useState(null);

  const active = sanitizeWallpaperValue(wallpaper);
  const customUrl = resolvePreviewUrl(active);
  const isCustom = customUrl != null;
  const promptLen = prompt.length;
  const nearLimit = promptLen > WALLPAPER_PROMPT_MAX * 0.9;
  const isBusy = Boolean(busy);

  useEffect(() => {
    setError("");
  }, [active]);

  const toast = (message) => {
    if (typeof onToast === "function") onToast(message);
  };

  const applyWallpaper = async (next) => {
    const value = sanitizeWallpaperValue(next);
    setBusy("apply");
    setError("");
    try {
      if (typeof onApply === "function") {
        await onApply(value);
      } else {
        await api.updateSettings({ wallpaper: value });
      }
      setPreview(null);
      toast(`Wallpaper set to ${wallpaperLabel(value)}.`);
    } catch (err) {
      const msg = err?.message || "Could not update wallpaper.";
      setError(msg);
      toast(msg);
    } finally {
      setBusy("");
    }
  };

  const handleGenerate = async () => {
    const check = validateWallpaperPrompt(prompt);
    if (!check.ok) {
      setError(check.error);
      return;
    }
    if (previewOnly) {
      toast("Preview only — wallpaper generation is mocked.");
      return;
    }
    setBusy("generate");
    setError("");
    setPreview(null);
    try {
      const data = await api.generateWallpaper(check.prompt);
      const mediaId = Number(data?.media_id);
      const previewUrl = data?.preview_url || (mediaId ? api.mediaUrl(mediaId) : "");
      if (!mediaId || !previewUrl) {
        throw new Error("Wallpaper generation returned an incomplete result.");
      }
      setPreview({
        mediaId,
        previewUrl,
        prompt: data?.prompt || check.prompt,
      });
      toast("Wallpaper ready — preview and apply when you like it.");
    } catch (err) {
      const msg = err?.message || "Could not generate wallpaper.";
      setError(msg);
      toast(msg);
    } finally {
      setBusy("");
    }
  };

  const handleFile = async (file) => {
    const check = validateWallpaperFile(file);
    if (!check.ok) {
      setError(check.error);
      toast(check.error);
      return;
    }
    if (previewOnly) {
      toast("Preview only — wallpaper upload is mocked.");
      return;
    }
    setBusy("upload");
    setError("");
    setPreview(null);
    try {
      const data = await api.uploadMedia(file);
      const mediaId = Number(data?.media_id ?? data?.id);
      if (!mediaId) throw new Error("Upload did not return a media id.");
      const value = customWallpaperValue(mediaId);
      if (!value) throw new Error("Could not build wallpaper value.");
      if (typeof onApply === "function") {
        await onApply(value);
      } else {
        await api.updateSettings({ wallpaper: value });
      }
      toast("Gallery wallpaper applied.");
    } catch (err) {
      const msg = err?.message || "Could not upload wallpaper.";
      setError(msg);
      toast(msg);
    } finally {
      setBusy("");
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const onDrop = (event) => {
    event.preventDefault();
    setDragOver(false);
    if (isBusy) return;
    const file = event.dataTransfer?.files?.[0];
    if (file) void handleFile(file);
  };

  return (
    <div className="cl-set-card cl-set-wallpaper" data-testid="wallpaper-studio">
      <div className="cl-set-wp-head">
        <div>
          <h3 className="cl-set-card-title">Chat wallpaper</h3>
          <p className="cl-set-card-desc">
            Background for chat only — independent of Infinite Palette and light/dark theme.
          </p>
        </div>
        <span className="cl-set-wp-badge" data-testid="wallpaper-active-label">
          {isCustom ? "Custom" : wallpaperLabel(active)}
        </span>
      </div>

      <section className="cl-set-wp-section" aria-labelledby="wp-presets-heading">
        <div className="cl-set-wp-section-head">
          <h4 id="wp-presets-heading">Presets</h4>
          <span className="cl-set-wp-section-hint">Tap to apply instantly</span>
        </div>
        <div className="cl-set-wp-presets" role="listbox" aria-label="Wallpaper presets">
          {WALLPAPER_PRESETS.map((item) => {
            const meta = PRESET_META[item.id] || PRESET_META.default;
            const selected = !isCustom && active === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={selected}
                className={`cl-set-wp-preset${selected ? " is-active" : ""}`}
                disabled={isBusy}
                onClick={() => void applyWallpaper(item.id)}
                data-testid={`wallpaper-preset-${item.id}`}
              >
                <span
                  className="cl-set-wp-swatch"
                  style={{ background: meta.swatch }}
                  aria-hidden="true"
                />
                <span className="cl-set-wp-preset-meta">
                  <span className="cl-set-wp-preset-label">{item.label}</span>
                  <span className="cl-set-wp-preset-hint">{meta.hint}</span>
                </span>
                {selected ? (
                  <span className="cl-set-wp-check" aria-hidden="true">
                    ✓
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </section>

      <section className="cl-set-wp-section" aria-labelledby="wp-ai-heading">
        <div className="cl-set-wp-section-head">
          <h4 id="wp-ai-heading">Generate with AI</h4>
          <span className="cl-set-wp-section-hint">gpt-image-1-mini</span>
        </div>
        <label className="cl-set-wp-label" htmlFor={promptId}>
          Describe the wallpaper
        </label>
        <div className="cl-set-wp-prompt-wrap">
          <textarea
            id={promptId}
            className="cl-set-wp-prompt"
            rows={3}
            maxLength={WALLPAPER_PROMPT_MAX}
            value={prompt}
            disabled={isBusy}
            placeholder="e.g. Soft aurora over a dark violet sky with gentle grain…"
            onChange={(e) => {
              setPrompt(e.target.value);
              if (error) setError("");
            }}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                e.preventDefault();
                void handleGenerate();
              }
            }}
            data-testid="wallpaper-prompt"
          />
          <span className={`cl-set-wp-char${nearLimit ? " is-warn" : ""}`} aria-live="polite">
            {promptLen}/{WALLPAPER_PROMPT_MAX}
          </span>
        </div>
        <div className="cl-set-wp-ideas" aria-label="Prompt ideas">
          {PROMPT_IDEAS.map((idea) => (
            <button
              key={idea}
              type="button"
              className="cl-set-wp-idea"
              disabled={isBusy}
              onClick={() => {
                setPrompt(idea);
                setError("");
              }}
            >
              {idea}
            </button>
          ))}
        </div>
        <div className="cl-set-wp-actions">
          <button
            type="button"
            className="cl-set-btn primary"
            disabled={isBusy || !prompt.trim()}
            onClick={() => void handleGenerate()}
            data-testid="wallpaper-generate"
          >
            {busy === "generate" ? (
              <>
                <span className="cl-set-wp-spinner" aria-hidden="true" />
                Generating…
              </>
            ) : (
              "Generate wallpaper"
            )}
          </button>
        </div>
      </section>

      {preview ? (
        <section
          className="cl-set-wp-preview-card"
          aria-label="Generated wallpaper preview"
          data-testid="wallpaper-preview"
        >
          <div className="cl-set-wp-preview-frame">
            <img src={preview.previewUrl} alt="Generated wallpaper preview" />
            <div className="cl-set-wp-preview-overlay">
              <span className="cl-set-wp-preview-tag">Preview</span>
            </div>
          </div>
          <div className="cl-set-wp-preview-body">
            <p className="cl-set-wp-preview-prompt">{preview.prompt}</p>
            <div className="cl-set-wp-preview-actions">
              <button
                type="button"
                className="cl-set-btn"
                disabled={isBusy}
                onClick={() => setPreview(null)}
              >
                Discard
              </button>
              <button
                type="button"
                className="cl-set-btn primary"
                disabled={isBusy}
                onClick={() => void applyWallpaper(customWallpaperValue(preview.mediaId))}
                data-testid="wallpaper-apply-preview"
              >
                {busy === "apply" ? "Applying…" : "Apply wallpaper"}
              </button>
            </div>
          </div>
        </section>
      ) : null}

      <section className="cl-set-wp-section" aria-labelledby="wp-gallery-heading">
        <div className="cl-set-wp-section-head">
          <h4 id="wp-gallery-heading">From gallery</h4>
          <span className="cl-set-wp-section-hint">JPG, PNG, or WebP · max 8 MB</span>
        </div>
        <div
          className={`cl-set-wp-drop${dragOver ? " is-drag" : ""}${busy === "upload" ? " is-busy" : ""}`}
          onDragEnter={(e) => {
            e.preventDefault();
            if (!isBusy) setDragOver(true);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            if (!isBusy) setDragOver(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            setDragOver(false);
          }}
          onDrop={onDrop}
        >
          <input
            ref={fileRef}
            type="file"
            accept={WALLPAPER_ACCEPT}
            className="cl-set-wp-file"
            disabled={isBusy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFile(file);
            }}
            data-testid="wallpaper-file"
          />
          <div className="cl-set-wp-drop-inner">
            {busy === "upload" ? (
              <>
                <span className="cl-set-wp-spinner lg" aria-hidden="true" />
                <p>Uploading…</p>
              </>
            ) : (
              <>
                <span className="cl-set-wp-drop-icon" aria-hidden="true">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M12 16V4m0 0l-4 4m4-4l4 4"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M4 16.5V18a2 2 0 002 2h12a2 2 0 002-2v-1.5"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
                <p>
                  <button
                    type="button"
                    className="cl-set-wp-browse"
                    disabled={isBusy}
                    onClick={() => fileRef.current?.click()}
                  >
                    Choose image
                  </button>{" "}
                  or drag and drop
                </p>
                <span className="cl-set-wp-drop-hint">Applied immediately after upload</span>
              </>
            )}
          </div>
        </div>
      </section>

      {isCustom && customUrl ? (
        <section className="cl-set-wp-current" aria-label="Current custom wallpaper">
          <div className="cl-set-wp-current-frame">
            <img src={customUrl} alt="Current custom wallpaper" />
          </div>
          <div className="cl-set-wp-current-meta">
            <strong>Custom wallpaper active</strong>
            <span>Shown only in the chat conversation area.</span>
            <button
              type="button"
              className="cl-set-btn"
              disabled={isBusy}
              onClick={() => void applyWallpaper("default")}
              data-testid="wallpaper-reset-default"
            >
              Reset to Default
            </button>
          </div>
        </section>
      ) : null}

      {error ? (
        <p className="cl-set-wp-error" role="alert" data-testid="wallpaper-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}
