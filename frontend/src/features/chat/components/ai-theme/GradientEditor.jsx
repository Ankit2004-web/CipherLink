import { buildGradientCss } from "@/shared/theme/colorUtils.js";
import { GRADIENT_PRESETS } from "@/shared/theme/colorLibrary.js";
import { paletteFitsMode, rankPresets } from "@/shared/theme/colorSuggestions.js";
import { canAddColor, canRemoveColor } from "@/shared/theme/aiTheme.js";
import ProColorPicker from "./ProColorPicker.jsx";

const TYPE_OPTIONS = [
  { id: "linear", label: "Linear" },
  { id: "radial", label: "Radial" },
  { id: "conic", label: "Angular" },
];

const ANGLE_PRESETS = [
  { label: "→", angle: 90 },
  { label: "↘", angle: 135 },
  { label: "↓", angle: 180 },
  { label: "↙", angle: 225 },
  { label: "←", angle: 270 },
  { label: "↖", angle: 315 },
  { label: "↑", angle: 0 },
  { label: "↗", angle: 45 },
];

export default function GradientEditor({
  colors,
  gradientType,
  gradientAngle,
  gradientRadialPosition = "center",
  onColorChange,
  onAddColor,
  onRemoveColor,
  onTypeChange,
  onAngleChange,
  onRadialPositionChange,
  onApplyPreset,
  appearanceMode = "dark",
}) {
  const preview = buildGradientCss({
    colors,
    type: gradientType,
    angle: gradientAngle,
    position: gradientRadialPosition,
  });

  return (
    <div className="cl-ai-gradient-editor">
      <div className="cl-ai-gradient-block-head">
        <p className="cl-ai-block-title">Gradient</p>
        <p className="cl-ai-block-sub">Blend 2–5 colors with linear, radial, or angular styles</p>
      </div>

      <div className="cl-ai-gradient-preview cl-ai-gradient-preview-lg" style={{ background: preview }} aria-label="Gradient preview" />

      <div className="cl-ai-gradient-toolbar">
        <div className="cl-ai-segmented" role="radiogroup" aria-label="Gradient type">
          {TYPE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`cl-ai-segment${gradientType === opt.id ? " on" : ""}`}
              aria-pressed={gradientType === opt.id}
              onClick={() => onTypeChange(opt.id)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {gradientType === "linear" || gradientType === "conic" ? (
          <div className="cl-ai-angle-block">
            <label className="cl-ai-angle-label">
              {gradientType === "conic" ? "Angular rotation" : "Linear angle"}
              <input
                type="range"
                min={0}
                max={360}
                value={gradientAngle}
                onChange={(e) => onAngleChange(Number(e.target.value))}
                className="cl-ai-angle-range"
                aria-label="Gradient angle"
              />
              <span className="cl-ai-angle-value">{gradientAngle}°</span>
            </label>
            {gradientType === "linear" ? (
              <div className="cl-ai-angle-presets">
                {ANGLE_PRESETS.map((p) => (
                  <button
                    key={p.angle}
                    type="button"
                    className={`cl-ai-angle-btn${gradientAngle === p.angle ? " on" : ""}`}
                    onClick={() => onAngleChange(p.angle)}
                    title={`${p.angle}°`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}

        {gradientType === "radial" ? (
          <div className="cl-ai-radial-controls">
            <p className="cl-ai-mini-label">Radial position</p>
            <div className="cl-ai-segmented cl-ai-segmented-2">
              <button
                type="button"
                className={`cl-ai-segment${gradientRadialPosition === "center" ? " on" : ""}`}
                onClick={() => onRadialPositionChange?.("center")}
              >
                Center
              </button>
              <button
                type="button"
                className={`cl-ai-segment${gradientRadialPosition === "corner" ? " on" : ""}`}
                onClick={() => onRadialPositionChange?.("corner")}
              >
                Top left
              </button>
            </div>
            <p className="cl-ai-hint">Shape: circle (even spread from focal point)</p>
          </div>
        ) : null}
      </div>

      <div className="cl-ai-gradient-stops">
        {colors.map((color, index) => (
          <div key={`stop-${index}`} className="cl-ai-stop-card">
            <div className="cl-ai-stop-head">
              <span>Stop {index + 1}</span>
              {canRemoveColor("gradient", colors) ? (
                <button type="button" className="cl-ai-text-btn" onClick={() => onRemoveColor(index)}>
                  Remove
                </button>
              ) : null}
            </div>
            <ProColorPicker compact showOpacity value={color} onChange={(hex) => onColorChange(index, hex)} />
          </div>
        ))}
      </div>

      {canAddColor("gradient", colors) ? (
        <button type="button" className="cl-ai-outline-btn" onClick={onAddColor}>
          + Add color stop
        </button>
      ) : (
        <p className="cl-ai-hint">Maximum of 5 color stops.</p>
      )}

      <div className="cl-ai-gradient-presets-section">
        <p className="cl-ai-block-title">Gradient presets</p>
        <p className="cl-ai-block-sub">
          {appearanceMode === "light" ? "Light-friendly presets first" : "Dark-friendly presets first"}
        </p>
        <div className="cl-ai-preset-grid">
          {rankPresets(GRADIENT_PRESETS, appearanceMode).map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={`cl-ai-preset-card${paletteFitsMode(preset.colors, appearanceMode) ? " recommended" : ""}`}
              onClick={() => onApplyPreset(preset)}
            >
              <span
                className="cl-ai-preset-strip"
                style={{
                  background: buildGradientCss({
                    colors: preset.colors,
                    type: preset.type,
                    angle: preset.angle,
                    position: preset.type === "radial" ? "center" : "center",
                  }),
                }}
              />
              <span className="cl-ai-preset-name">
                {preset.label}
                {paletteFitsMode(preset.colors, appearanceMode) ? <em> · rec</em> : null}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
