import { useCallback, useEffect, useRef, useState } from "react";
import {
  formatHsl,
  formatRgb,
  hexToHsl,
  hexToRgb,
  hslToHex,
  normalizeHex,
  parseColor,
  rgbToHex,
} from "@/shared/theme/aiTheme.js";
import { compositeOver, hexToHsv, hsvToHex } from "@/shared/theme/colorUtils.js";
import { describeContrast } from "@/shared/theme/colorSuggestions.js";

const PICKER_BG = "#141820";

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

async function copyText(value) {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    return false;
  }
}

function CopyButton({ value, label }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="cl-ai-copy-btn"
      title={`Copy ${label}`}
      onClick={async () => {
        const ok = await copyText(value);
        if (ok) {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1200);
        }
      }}
    >
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

export default function ProColorPicker({ value, onChange, label, compact = false, showOpacity = true, contrastAgainst }) {
  const hex = normalizeHex(value) || parseColor(value) || "#6C63FF";
  const [hexText, setHexText] = useState(hex);
  const [rgb, setRgb] = useState(() => hexToRgb(hex) || { r: 108, g: 99, b: 255 });
  const [hsl, setHsl] = useState(() => hexToHsl(hex) || { h: 244, s: 100, l: 69 });
  const [hsv, setHsv] = useState(() => hexToHsv(hex) || { h: 244, s: 100, v: 100 });
  const [alpha, setAlpha] = useState(100);
  const svRef = useRef(null);
  const hueRef = useRef(null);
  const alphaRef = useRef(null);

  useEffect(() => {
    const next = normalizeHex(value) || parseColor(value) || "#6C63FF";
    setHexText(next);
    setRgb(hexToRgb(next) || { r: 108, g: 99, b: 255 });
    setHsl(hexToHsl(next) || { h: 244, s: 100, l: 69 });
    setHsv(hexToHsv(next) || { h: 244, s: 100, v: 100 });
  }, [value]);

  const commit = useCallback(
    (nextHex, nextAlpha = alpha) => {
      const clean = normalizeHex(nextHex) || parseColor(nextHex);
      if (!clean) return;
      const out = nextAlpha >= 100 ? clean : compositeOver(clean, PICKER_BG, nextAlpha / 100);
      onChange(out);
    },
    [alpha, onChange]
  );

  function syncFromHex(nextHex) {
    const clean = normalizeHex(nextHex) || parseColor(nextHex);
    if (!clean) return;
    setHexText(clean);
    setHsv(hexToHsv(clean) || hsv);
    setHsl(hexToHsl(clean) || hsl);
    setRgb(hexToRgb(clean) || rgb);
    commit(clean);
  }

  function onHsvChange(nextHsv) {
    setHsv(nextHsv);
    syncFromHex(hsvToHex(nextHsv.h, nextHsv.s, nextHsv.v));
  }

  function onHexInput(raw) {
    setHexText(raw);
    const parsed = parseColor(raw);
    if (parsed) commit(parsed);
  }

  function onRgbChannel(channel, raw) {
    const n = clamp(Number(raw) || 0, 0, 255);
    const next = { ...rgb, [channel]: n };
    setRgb(next);
    commit(rgbToHex(next.r, next.g, next.b));
  }

  function onHslChannel(channel, raw) {
    const max = channel === "h" ? 360 : 100;
    const n = clamp(Number(raw) || 0, 0, max);
    const next = { ...hsl, [channel]: n };
    setHsl(next);
    commit(hslToHex(next.h, next.s, next.l));
  }

  function bindPlane(ref, onPick) {
    return (e) => {
      e.preventDefault();
      const el = ref.current;
      if (!el) return;
      const move = (ev) => {
        const rect = el.getBoundingClientRect();
        const x = clamp((ev.clientX - rect.left) / rect.width, 0, 1);
        const y = clamp((ev.clientY - rect.top) / rect.height, 0, 1);
        onPick(x, y);
      };
      move(e);
      const up = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
    };
  }

  function bindSlider(ref, onPick, vertical = false) {
    return bindPlane(ref, (x, y) => onPick(vertical ? y : x));
  }

  const svX = hsv.s / 100;
  const svY = 1 - hsv.v / 100;
  const huePct = (hsv.h / 360) * 100;
  const alphaPct = alpha;

  const rgbStr = formatRgb(hex);
  const hslStr = formatHsl(hex);
  const contrast = contrastAgainst ? describeContrast(hex, contrastAgainst) : null;

  return (
    <div className={`cl-ai-picker${compact ? " cl-ai-picker-compact" : ""}`}>
      {label ? <p className="cl-ai-picker-label">{label}</p> : null}

      <div className="cl-ai-picker-canvas-row">
        <div
          className="cl-ai-sv-plane"
          ref={svRef}
          style={{
            background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, hsl(${hsv.h} 100% 50%))`,
          }}
          onPointerDown={bindPlane(svRef, (x, y) => {
            onHsvChange({
              ...hsv,
              s: Math.round(x * 100),
              v: Math.round((1 - y) * 100),
            });
          })}
          role="application"
          aria-label={`${label || "Color"} saturation and brightness`}
        >
          <span className="cl-ai-sv-thumb" style={{ left: `${svX * 100}%`, top: `${svY * 100}%` }} />
        </div>

        <div
          className="cl-ai-hue-slider cl-ai-hue-vertical"
          ref={hueRef}
          onPointerDown={bindSlider(hueRef, (t) => {
            onHsvChange({ ...hsv, h: Math.round(t * 360) });
          }, true)}
          aria-label="Hue"
        >
          <span className="cl-ai-slider-thumb cl-ai-slider-thumb-vertical" style={{ top: `${huePct}%` }} />
        </div>
      </div>

      <div className="cl-ai-picker-sliders">
        {showOpacity ? (
          <div className="cl-ai-opacity-row">
            <span className="cl-ai-opacity-label">Opacity</span>
            <div
              className="cl-ai-alpha-slider"
              ref={alphaRef}
              style={{ "--cl-ai-alpha-color": hex }}
              onPointerDown={bindSlider(alphaRef, (x) => {
                const next = Math.round(x * 100);
                setAlpha(next);
                commit(hex, next);
              })}
              aria-label="Opacity"
            >
              <span className="cl-ai-slider-thumb" style={{ left: `${alphaPct}%` }} />
            </div>
            <span className="cl-ai-opacity-value">{alpha}%</span>
          </div>
        ) : null}
      </div>

      <div className="cl-ai-picker-swatch-row">
        <span className="cl-ai-picker-preview cl-ai-picker-preview-lg" style={{ background: hex }} aria-hidden="true" />
        <div className="cl-ai-picker-selected-meta">
          <span className="cl-ai-picker-selected-label">Selected color</span>
          <span className="cl-ai-picker-selected-hex">{hex}</span>
          {contrast ? (
            <span className={`cl-ai-picker-contrast${contrast.ok ? " ok" : " bad"}`}>
              Contrast {contrast.ratio.toFixed(1)}:1 · {contrast.ok ? "✓ Readable" : "⚠ Low contrast"}
            </span>
          ) : null}
        </div>
      </div>

      <div className="cl-ai-picker-input-stack">
        <label className="cl-ai-input-row">
          <span>HEX</span>
          <input
            type="text"
            className="cl-ai-field-input"
            value={hexText}
            onChange={(e) => onHexInput(e.target.value)}
            spellCheck={false}
            aria-label={`${label || "Color"} HEX`}
          />
          <CopyButton value={hexText} label="HEX" />
        </label>

        <div className="cl-ai-input-row cl-ai-input-row-multi">
          <span>RGB</span>
          <div className="cl-ai-channel-row">
            {["r", "g", "b"].map((channel) => (
              <label key={channel} className="cl-ai-channel">
                <span>{channel.toUpperCase()}</span>
                <input
                  type="number"
                  min={0}
                  max={255}
                  value={rgb[channel]}
                  onChange={(e) => onRgbChannel(channel, e.target.value)}
                />
              </label>
            ))}
          </div>
          <CopyButton value={rgbStr} label="RGB" />
        </div>

        <div className="cl-ai-input-row cl-ai-input-row-multi">
          <span>HSL</span>
          <div className="cl-ai-channel-row">
            {["h", "s", "l"].map((channel) => (
              <label key={channel} className="cl-ai-channel">
                <span>{channel.toUpperCase()}</span>
                <input
                  type="number"
                  min={0}
                  max={channel === "h" ? 360 : 100}
                  value={hsl[channel]}
                  onChange={(e) => onHslChannel(channel, e.target.value)}
                />
              </label>
            ))}
          </div>
          <CopyButton value={hslStr} label="HSL" />
        </div>
      </div>
    </div>
  );
}
