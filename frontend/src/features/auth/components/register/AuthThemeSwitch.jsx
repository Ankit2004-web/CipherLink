import { useTheme } from "@/app/providers/ThemeProvider.jsx";
import { MoonIcon, SunIcon } from "@/shared/icons";

export default function AuthThemeSwitch() {
  const { resolved, setPreference } = useTheme();
  const isLight = resolved === "light";

  return (
    <div className="cl-reg-theme" role="group" aria-label="Color theme">
      <button
        type="button"
        className={`cl-reg-theme-btn cl-focus-ring${isLight ? " on" : ""}`}
        aria-pressed={isLight}
        aria-label="Light theme"
        onClick={() => setPreference("light")}
      >
        <SunIcon />
      </button>
      <button
        type="button"
        className={`cl-reg-theme-btn cl-focus-ring${!isLight ? " on" : ""}`}
        aria-pressed={!isLight}
        aria-label="Dark theme"
        onClick={() => setPreference("dark")}
      >
        <MoonIcon />
      </button>
    </div>
  );
}
