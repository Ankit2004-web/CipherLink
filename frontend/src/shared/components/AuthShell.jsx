import { Link } from "react-router-dom";
import CipherLinkBrand from "@/shared/components/brand/CipherLinkBrand.jsx";

export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="auth-page">
      <div className="mesh" />
      <nav className="topnav cl-motion-in">
        <Link to="/login" className="topnav-brand cl-pressable cl-focus-ring">
          <CipherLinkBrand size={36} />
        </Link>
        <div className="topnav-meta">AES-256-GCM · RSA-OAEP</div>
      </nav>

      <main className="auth-stage">
        <header className="auth-hero cl-motion-in">
          <p className="kicker">Encryption System</p>
          <h1>CipherLink</h1>
          <p className="tagline">
            Production-style encrypted messaging for private conversations.
          </p>
        </header>

        <section className="auth-card cl-motion-scale-in">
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
