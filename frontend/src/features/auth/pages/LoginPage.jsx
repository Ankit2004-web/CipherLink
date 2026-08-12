import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/shared/api/client";
import SecurityHero from "@/features/auth/components/SecurityHero.jsx";
import LoginCard from "@/features/auth/components/LoginCard.jsx";
import SecurityFooter from "@/shared/components/brand/SecurityFooter.jsx";
import CipherLinkBrand from "@/shared/components/brand/CipherLinkBrand.jsx";
import "@/shared/styles/auth.css";

const REMEMBER_KEY = "cipherlink-remember-username";

export default function LoginPage({ onAuth }) {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(REMEMBER_KEY);
      if (saved) setUsername(saved);
    } catch {
      /* ignore */
    }
  }, []);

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

    setBusy(true);
    try {
      const data = await api.login(username.trim(), password);
      try {
        localStorage.setItem(REMEMBER_KEY, username.trim());
      } catch {
        /* ignore */
      }
      onAuth({ username: data.username });
      navigate("/chat");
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
        <div className="bg-circuit" />
        <div className="bg-particles" />
        <div className="bg-watermark" />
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
            onCreateAccount={() => navigate("/register")}
            onGoogleSuccess={(data) => {
              onAuth({ username: data.username });
              navigate("/chat");
            }}
            onGoogleError={(message) => setFormError(message)}
          />
        </div>
      </main>

      <SecurityFooter />
    </div>
  );
}
