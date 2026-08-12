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
        <div className="bg-circuit" />
        <div className="bg-particles" />
      </div>

      <header className="technique-topbar">
        <CipherLinkBrand size={40} />
        <Link className="technique-back" to="/login">
          ← Back to Sign In
        </Link>
      </header>

      <main className="technique-main">
        <article className="technique-card">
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
            <div className="technique-related-grid">
              {related.map((item) => (
                <Link
                  key={item.id}
                  className="technique-related-card"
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
