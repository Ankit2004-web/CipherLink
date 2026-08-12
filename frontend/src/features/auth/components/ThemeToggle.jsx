import { useTheme } from "@/app/providers/ThemeProvider.jsx";

const LABELS = {
  dark: "Dark",
  light: "Light",
  system: "System",
};

export default function ThemeToggle() {
  const { preference, cyclePreference } = useTheme();

  return (
    <button
      type="button"
      className="header-chip"
      onClick={cyclePreference}
      aria-label={`Theme: ${LABELS[preference]}. Click to change.`}
      title="Cycle theme: Dark → Light → System"
    >
      <span aria-hidden="true">◐</span>
      {LABELS[preference]}
    </button>
  );
}
