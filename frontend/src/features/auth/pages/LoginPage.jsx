import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { api } from "@/shared/api/client";
import { chatPathWithContact, registerPathWithContact } from "@/shared/lib/contactLink";
import { usePreviewSandbox } from "@/features/chat/components/ai-theme/preview/PreviewSandbox.jsx";
import SecurityHero from "@/features/auth/components/SecurityHero.jsx";
import LoginCard from "@/features/auth/components/LoginCard.jsx";
import SecurityFooter from "@/shared/components/brand/SecurityFooter.jsx";
import CipherLinkBrand from "@/shared/components/brand/CipherLinkBrand.jsx";
import "@/shared/styles/auth.css";

const REMEMBER_KEY = "cipherlink-remember-username";

export default function LoginPage({ onAuth }) {
  const preview = usePreviewSandbox();
  const navigate = useNavigate();
  const location = useLocation();
  const afterAuthPath = chatPathWithContact(location.search);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (preview?.enabled) {
      setUsername("alice");
      setPassword("••••••••");
      return;
    }
    try {
      const saved = localStorage.getItem(REMEMBER_KEY);
      if (saved) setUsername(saved);
    } catch {
      /* ignore */
    }
  }, [preview?.enabled]);

  function validate() {
    const next = {};
    const trimmed = username.trim();
    if (!trimmed) next.username = "Username is required.";
    if (!password) next.password = "Password is required.";
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");
    if (!validate()) return;
    if (preview?.enabled) {
      setFormError("Preview only — sign-in is mocked.");
      return;
    }

    setBusy(true);
    try {
      const data = await api.login(username.trim(), password);
      try {
        localStorage.setItem(REMEMBER_KEY, username.trim());
      } catch {
        /* ignore */
      }
      onAuth({ username: data.username });
      navigate(afterAuthPath);
    } catch {
      setFormError("Invalid username or password.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-bg" aria-hidden="true">
        <div className="bg-glow purple" />
        <div className="bg-glow blue" />
        <div className="bg-glow pink" />
        <div className="bg-circuit" />
        <div className="bg-particles" />
        <div className="bg-dots" />
        <div className="bg-watermark" />
        <svg className="login-waves" viewBox="0 0 1440 280" preserveAspectRatio="none">
          <path className="login-wave login-wave-a" d="M0 180 C 180 120, 320 240, 520 170 C 740 90, 900 230, 1120 150 C 1260 100, 1360 160, 1440 130 L 1440 280 L 0 280 Z" />
          <path className="login-wave login-wave-b" d="M0 210 C 220 150, 380 250, 560 190 C 760 120, 940 240, 1160 180 C 1280 150, 1380 190, 1440 170 L 1440 280 L 0 280 Z" />
          <path className="login-wave login-wave-c" d="M0 230 C 160 200, 340 260, 540 220 C 760 170, 980 250, 1200 210 C 1320 190, 1400 210, 1440 200 L 1440 280 L 0 280 Z" />
        </svg>
      </div>

      <header className="login-topbar">
        <div className="mobile-brand">
          <CipherLinkBrand size={40} />
        </div>
      </header>

      <main className="login-layout">
        <SecurityHero />
        <div className="login-panel">
          <p className="mobile-headline">
            Your words. Locked to the right eyes.
          </p>
          <LoginCard
            username={username}
            password={password}
            fieldErrors={fieldErrors}
            formError={formError}
            busy={busy}
            onUsernameChange={(e) => {
              setUsername(e.target.value);
              if (fieldErrors.username) {
                setFieldErrors((prev) => ({ ...prev, username: "" }));
              }
            }}
            onPasswordChange={(e) => {
              setPassword(e.target.value);
              if (fieldErrors.password) {
                setFieldErrors((prev) => ({ ...prev, password: "" }));
              }
            }}
            onSubmit={handleSubmit}
            onCreateAccount={() => navigate(registerPathWithContact(location.search))}
            onGoogleSuccess={(data) => {
              if (preview?.enabled) {
                setFormError("Preview only — sign-in is mocked.");
                return;
              }
              onAuth({ username: data.username });
              navigate(afterAuthPath);
            }}
            onGoogleError={(message) => setFormError(message)}
          />
        </div>
      </main>

      <SecurityFooter />
    </div>
  );
}
