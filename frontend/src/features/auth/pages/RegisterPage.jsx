import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { api } from "@/shared/api/client";
import { chatPathWithContact } from "@/shared/lib/contactLink";
import { usePreviewSandbox } from "@/features/chat/components/ai-theme/preview/PreviewSandbox.jsx";
import RegisterBackground from "@/features/auth/components/register/RegisterBackground.jsx";
import RegisterHeader from "@/features/auth/components/register/RegisterHeader.jsx";
import EncryptionHero from "@/features/auth/components/register/EncryptionHero.jsx";
import RegistrationCard from "@/features/auth/components/register/RegistrationCard.jsx";
import RegistrationForm from "@/features/auth/components/register/RegistrationForm.jsx";
import "@/shared/styles/auth.css";
import "@/shared/styles/register.css";

export default function RegisterPage({ onAuth }) {
  const preview = usePreviewSandbox();
  const navigate = useNavigate();
  const location = useLocation();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  function clearField(name) {
    setFieldErrors((prev) => (prev[name] ? { ...prev, [name]: "" } : prev));
  }

  function validate() {
    const next = {};
    const trimmed = username.trim();
    if (!trimmed) next.username = "Username is required.";
    else if (trimmed.length < 3) next.username = "Username must be at least 3 characters.";
    if (!password) next.password = "Password is required.";
    else if (password.length < 6) next.password = "Password must be at least 6 characters.";
    if (!confirm) next.confirm = "Confirm your password.";
    else if (password !== confirm) next.confirm = "Passwords do not match.";
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (busy) return;
    setFormError("");
    if (!validate()) return;
    if (preview?.enabled) {
      setFormError("Preview only — account creation is mocked.");
      return;
    }

    setBusy(true);
    try {
      const data = await api.register(username.trim(), password, confirm);
      onAuth({ username: data.username });
      navigate(chatPathWithContact(location.search));
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="register-page">
      <RegisterBackground />
      <RegisterHeader />
      <main className="cl-reg-layout">
        <EncryptionHero />
        <div className="cl-reg-panel">
          <RegistrationCard
            heading="Create Account"
            subtitle="Generate your RSA key pair and lock it with your password."
          >
            <RegistrationForm
              username={username}
              password={password}
              confirm={confirm}
              fieldErrors={fieldErrors}
              formError={formError}
              busy={busy}
              onUsernameChange={(e) => {
                setUsername(e.target.value);
                clearField("username");
              }}
              onPasswordChange={(e) => {
                setPassword(e.target.value);
                clearField("password");
              }}
              onConfirmChange={(e) => {
                setConfirm(e.target.value);
                clearField("confirm");
              }}
              onSubmit={handleSubmit}
            />
          </RegistrationCard>
        </div>
      </main>
    </div>
  );
}
