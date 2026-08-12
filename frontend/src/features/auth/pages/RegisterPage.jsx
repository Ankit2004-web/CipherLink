import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "@/shared/api/client";
import AuthShell from "@/shared/components/AuthShell.jsx";

export default function RegisterPage({ onAuth }) {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const data = await api.register(username.trim(), password, confirm);
      onAuth({ username: data.username });
      navigate("/chat");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Create account"
      subtitle="We generate your RSA key pair and lock it with your password."
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        {error ? <div className="alert">{error}</div> : null}
        <label>
          <span>Username</span>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            minLength={3}
            autoComplete="username"
            placeholder="Choose a username"
            required
          />
        </label>
        <label>
          <span>Password</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={6}
            autoComplete="new-password"
            placeholder="Create a password"
            required
          />
        </label>
        <label>
          <span>Confirm password</span>
          <input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            minLength={6}
            autoComplete="new-password"
            placeholder="Repeat password"
            required
          />
        </label>
        <button className="btn primary" type="submit" disabled={busy}>
          {busy ? "Creating…" : "Create secure account"}
        </button>
      </form>
      <p className="switch">
        Already registered? <Link to="/login">Sign in</Link>
      </p>
    </AuthShell>
  );
}
