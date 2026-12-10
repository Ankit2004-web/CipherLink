import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  AI_THEME_PREV_KEY,
  AI_THEME_STORAGE_KEY,
  applyAiThemeVars,
  applyOverridesToTokens,
  clearAiThemeVars,
  DEFAULT_AI_THEME,
  deriveAiThemeTokens,
  loadAiTheme,
  saveAiTheme,
  sanitizeAiTheme,
} from "@/shared/theme/aiTheme.js";

const ThemeContext = createContext(null);
const STORAGE_KEY = "cipherlink-theme";

function isStandardPreference(value) {
  return value === "light" || value === "dark" || value === "system";
}

function isPreference(value) {
  return isStandardPreference(value) || value === "ai";
}

function resolveBaseTheme(preference, aiBaseMode = "dark") {
  if (preference === "ai") return aiBaseMode === "light" ? "light" : "dark";
  if (preference === "light" || preference === "dark") return preference;
  if (typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: light)").matches) {
    return "light";
  }
  return "dark";
}

function readStoredPreference() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || "dark";
    return isPreference(raw) ? raw : "dark";
  } catch {
    return "dark";
  }
}

function rememberPreviousStandard(preference) {
  if (!isStandardPreference(preference)) return;
  try {
    localStorage.setItem(AI_THEME_PREV_KEY, preference);
  } catch {
    /* ignore */
  }
}

function readPreviousStandard() {
  try {
    const raw = localStorage.getItem(AI_THEME_PREV_KEY);
    return isStandardPreference(raw) ? raw : "dark";
  } catch {
    return "dark";
  }
}

export function ThemeProvider({ children, isolated = false, forcedScheme = null }) {
  const [preference, setPreferenceState] = useState(() => {
    if (isolated) return forcedScheme === "light" ? "light" : "dark";
    return readStoredPreference();
  });
  const [aiTheme, setAiThemeState] = useState(() => loadAiTheme());

  const aiDerived = useMemo(() => {
    try {
      return deriveAiThemeTokens(aiTheme);
    } catch {
      return deriveAiThemeTokens(DEFAULT_AI_THEME);
    }
  }, [aiTheme]);
  const resolved = useMemo(
    () => resolveBaseTheme(preference, aiDerived.baseMode),
    [preference, aiDerived.baseMode]
  );

  const setPreference = useCallback((next) => {
    setPreferenceState((prev) => {
      const value = typeof next === "function" ? next(prev) : next;
      if (!isPreference(value)) return prev;
      if (isolated) return value === "light" || value === "dark" ? value : prev;
      if (isStandardPreference(prev) && value === "ai") rememberPreviousStandard(prev);
      if (isStandardPreference(value)) rememberPreviousStandard(value);
      return value;
    });
  }, [isolated]);

  const setAiTheme = useCallback((next) => {
    setAiThemeState((prev) => {
      const value = typeof next === "function" ? next(prev) : next;
      return sanitizeAiTheme(value) || prev;
    });
  }, []);

  const applyAiTheme = useCallback(
    (draft) => {
      const clean = sanitizeAiTheme(draft) || sanitizeAiTheme(aiTheme);
      if (!clean) return { ok: false, error: "Invalid theme configuration." };
      if (isolated) return { ok: true, theme: clean };
      saveAiTheme(clean);
      setAiThemeState(clean);
      if (isStandardPreference(preference)) rememberPreviousStandard(preference);
      setPreferenceState("ai");
      return { ok: true, theme: clean };
    },
    [aiTheme, preference, isolated]
  );

  const resetAiTheme = useCallback(() => {
    const prev = readPreviousStandard();
    setPreferenceState(prev);
    return prev;
  }, []);

  useEffect(() => {
    if (!isolated || !forcedScheme) return;
    setPreferenceState(forcedScheme === "light" ? "light" : "dark");
  }, [isolated, forcedScheme]);

  useEffect(() => {
    const theme = isolated
      ? forcedScheme === "light"
        ? "light"
        : "dark"
      : resolved;
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.setAttribute("data-theme-preference", isolated ? "preview" : preference);
    if (isolated) return;
    try {
      localStorage.setItem(STORAGE_KEY, preference);
    } catch {
      /* ignore */
    }
    try {
      if (preference === "ai") {
        applyAiThemeVars(applyOverridesToTokens(aiDerived.tokens, aiTheme.overrides).tokens);
      } else {
        clearAiThemeVars();
      }
    } catch {
      clearAiThemeVars();
    }
  }, [preference, resolved, aiDerived.tokens, aiTheme.overrides, isolated, forcedScheme]);

  useEffect(() => {
    if (isolated || preference !== "system") return undefined;
    const mq = window.matchMedia("(prefers-color-scheme: light)");
    const onChange = () => {
      document.documentElement.setAttribute("data-theme", mq.matches ? "light" : "dark");
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [preference, isolated]);

  useEffect(() => {
    if (isolated) return;
    try {
      if (!localStorage.getItem(AI_THEME_STORAGE_KEY)) saveAiTheme(aiTheme);
    } catch {
      /* ignore */
    }
  }, [aiTheme, isolated]);

  const value = useMemo(
    () => ({
      preference,
      resolved,
      setPreference,
      aiTheme,
      setAiTheme,
      aiDerived,
      applyAiTheme,
      resetAiTheme,
      cyclePreference: () => {
        setPreference((prev) => {
          if (prev === "dark") return "light";
          if (prev === "light") return "system";
          if (prev === "system") return "ai";
          if (prev === "ai") return "dark";
          return "dark";
        });
      },
    }),
    [preference, resolved, setPreference, aiTheme, setAiTheme, aiDerived, applyAiTheme, resetAiTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
