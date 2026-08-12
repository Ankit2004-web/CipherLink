import { Link } from "react-router-dom";

export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="auth-page">
      <div className="mesh" />
      <nav className="topnav">
        <Link to="/login" className="topnav-brand">
          <span className="logo-mark" aria-hidden="true">
            CL
          </span>
          <span>CipherLink</span>
        </Link>
        <div className="topnav-meta">AES-256-GCM · RSA-OAEP</div>
      </nav>

      <main className="auth-stage">
        <header className="auth-hero">
          <p className="kicker">Encryption System</p>
          <h1>CipherLink</h1>
          <p className="tagline">
            Production-style encrypted messaging for private conversations.
          </p>
        </header>

        <section className="auth-card">
          <div className="auth-card-head">
            <h2>{title}</h2>
            <p>{subtitle}</p>
          </div>
          {children}
        </section>
      </main>
    </div>
  );
}
