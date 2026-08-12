import { Link } from "react-router-dom";
import CipherLinkBrand from "@/shared/components/brand/CipherLinkBrand.jsx";
import ChannelPreview from "@/features/auth/components/ChannelPreview.jsx";
import { SECURITY_TECHNIQUE_LIST } from "@/features/learn/data/securityTechniques.js";

export default function SecurityHero() {
  return (
    <section className="login-hero" aria-labelledby="login-hero-title">
      <CipherLinkBrand size={42} />

      <h1 id="login-hero-title" className="hero-title">
        Your words.
        <br />
        Locked to the right eyes.
      </h1>

      <p className="hero-copy">
        CipherLink keeps every conversation private by design — modern
        encryption, verified delivery, and chats that stay between you and the
        people you choose.
      </p>

      <ChannelPreview />

      <div className="hero-specs" role="group" aria-label="Security techniques">
        {SECURITY_TECHNIQUE_LIST.map((spec) => (
          <Link
            key={spec.id}
            className="hero-spec-btn"
            to={`/learn/${spec.slug}`}
            aria-label={`Learn about ${spec.value}`}
          >
            <span className="hero-spec-label">{spec.label}</span>
            <span className="hero-spec-value">{spec.value}</span>
          </Link>
        ))}
      </div>

      <p className="hero-spec-hint">
        Open a technique to learn how CipherLink uses it.
      </p>
    </section>
  );
}
