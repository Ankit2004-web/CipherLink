import { Link, Navigate, useParams } from "react-router-dom";
import CipherLinkBrand from "@/shared/components/brand/CipherLinkBrand.jsx";
import SecurityFooter from "@/shared/components/brand/SecurityFooter.jsx";
import {
  getTechniqueBySlug,
  SECURITY_TECHNIQUE_LIST,
} from "@/features/learn/data/securityTechniques.js";
import "@/shared/styles/auth.css";

export default function TechniquePage() {
  const { slug } = useParams();
  const technique = getTechniqueBySlug(slug);

  if (!technique) {
    return <Navigate to="/login" replace />;
  }

  const related = SECURITY_TECHNIQUE_LIST.filter((item) => item.id !== technique.id);

  return (
    <div className="login-page technique-page">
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

      <header className="technique-topbar cl-motion-in">
        <CipherLinkBrand size={40} />
        <Link className="technique-back cl-pressable" to="/login">
          ← Back to Sign In
        </Link>
      </header>

      <main className="technique-main">
        <article className="technique-card cl-motion-scale-in cl-stagger">
          <p className="technique-kicker">{technique.label}</p>
          <h1>{technique.title}</h1>
          <p className="technique-summary">{technique.summary}</p>

          <div className="technique-badge" aria-label="Technique">
            <span>Name you will see</span>
            <strong>{technique.value}</strong>
          </div>

          <section className="technique-section">
            <h2>In simple words</h2>
            <p>{technique.body}</p>
          </section>

          <section className="technique-section">
            <h2>Why this matters for you</h2>
            <ul>
              {technique.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </section>

          <section className="technique-section">
            <h2>What happens step by step</h2>
            <ol>
              {technique.howItWorks.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </section>

          <section className="technique-related" aria-label="Related techniques">
            <h2>Learn the other ideas</h2>
            <div className="technique-related-grid cl-stagger">
              {related.map((item) => (
                <Link
                  key={item.id}
                  className="technique-related-card cl-pressable"
                  to={`/learn/${item.slug}`}
                >
                  <span>{item.label}</span>
                  <strong>{item.value}</strong>
                </Link>
              ))}
            </div>
          </section>
        </article>
      </main>

      <SecurityFooter />
    </div>
  );
}
