import { useEffect, useCallback, useState } from "react";
import { api } from "@/shared/api/client";
import { GoogleIcon } from "@/shared/icons";
import { usePreviewSandbox } from "@/features/chat/components/ai-theme/preview/PreviewSandbox.jsx";

function loadGoogleScript() {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) {
      resolve();
      return;
    }
    const existing = document.getElementById("google-gsi");
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("Failed to load Google script")));
      return;
    }
    const script = document.createElement("script");
    script.id = "google-gsi";
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Google script"));
    document.head.appendChild(script);
  });
}

export default function GoogleSignInButton({ onSuccess, onError, disabled = false }) {
  const preview = usePreviewSandbox();
  const [enabled, setEnabled] = useState(false);
  const [clientId, setClientId] = useState("");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .googleConfig()
      .then(async (cfg) => {
        if (cancelled) return;
        if (!cfg.enabled || !cfg.client_id) {
          setEnabled(false);
          return;
        }
        setClientId(cfg.client_id);
        setEnabled(true);
        await loadGoogleScript();
        if (!cancelled) setReady(true);
      })
      .catch(() => {
        if (!cancelled) setEnabled(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleCredential = useCallback(
    async (response) => {
      if (!response?.credential) {
        onError?.("Google sign-in was cancelled.");
        return;
      }
      setBusy(true);
      try {
        const data = await api.googleLogin(response.credential);
        onSuccess?.(data);
      } catch (err) {
        onError?.(err.message || "Google sign-in failed.");
      } finally {
        setBusy(false);
      }
    },
    [onSuccess, onError]
  );

  useEffect(() => {
    if (!ready || !enabled || !clientId) return;
    window.google.accounts.id.initialize({
      client_id: clientId,
      callback: handleCredential,
      auto_select: false,
      cancel_on_tap_outside: true,
      use_fedcm_for_prompt: true,
    });
  }, [ready, enabled, clientId, handleCredential]);

  async function handleClick() {
    if (preview?.enabled) {
      onError?.("Preview only — sign-in is mocked.");
      return;
    }
    if (!ready || !enabled || busy || disabled) return;
    setBusy(true);
    try {
      await loadGoogleScript();
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: handleCredential,
        auto_select: false,
        cancel_on_tap_outside: true,
        use_fedcm_for_prompt: true,
      });

      window.google.accounts.id.prompt((notification) => {
        if (
          notification.isNotDisplayed?.() ||
          notification.isSkippedMoment?.() ||
          notification.isDismissedMoment?.()
        ) {
          // Fallback: open Google account chooser via a temporary official button click target
          const host = document.createElement("div");
          host.style.position = "fixed";
          host.style.left = "-9999px";
          host.style.width = "320px";
          document.body.appendChild(host);
          window.google.accounts.id.renderButton(host, {
            type: "standard",
            theme: "outline",
            size: "large",
            text: "continue_with",
            shape: "rectangular",
            width: 320,
          });
          const btn = host.querySelector("div[role='button']");
          if (btn) btn.click();
          setTimeout(() => host.remove(), 2000);
        }
        setBusy(false);
      });
    } catch (err) {
      setBusy(false);
      onError?.(err.message || "Google sign-in failed.");
    }
  }

  if (!enabled) {
    return (
      <button
        type="button"
        className="btn google"
        disabled
        title="Set GOOGLE_CLIENT_ID on the server to enable Google Sign-In"
      >
        <GoogleIcon />
        Continue with Google
      </button>
    );
  }

  return (
    <button
      type="button"
      className="btn google"
      onClick={handleClick}
      disabled={!ready || busy || disabled}
      aria-label="Continue with Google"
    >
      <GoogleIcon />
      {busy ? "Connecting to Google…" : "Continue with Google"}
    </button>
  );
}
