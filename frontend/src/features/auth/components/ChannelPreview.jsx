import { useEffect, useState } from "react";

const PHASES = {
  TYPING: 0,
  IN: 1,
  SEAL: 2,
  OUT: 3,
  HOLD: 4,
};

/**
 * Looping video-like encrypted chat demo for the login hero.
 */
export default function ChannelPreview() {
  const [phase, setPhase] = useState(PHASES.TYPING);
  const [cycle, setCycle] = useState(0);

  useEffect(() => {
    const reduceMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)"
    )?.matches;

    if (reduceMotion) {
      setPhase(PHASES.HOLD);
      return undefined;
    }

    const timers = [
      window.setTimeout(() => setPhase(PHASES.IN), 1100),
      window.setTimeout(() => setPhase(PHASES.SEAL), 2600),
      window.setTimeout(() => setPhase(PHASES.OUT), 4200),
      window.setTimeout(() => setPhase(PHASES.HOLD), 5600),
      window.setTimeout(() => {
        setPhase(PHASES.TYPING);
        setCycle((c) => c + 1);
      }, 8600),
    ];

    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [cycle]);

  const showTyping = phase === PHASES.TYPING;
  const showIn = phase >= PHASES.IN;
  const showSeal = phase >= PHASES.SEAL;
  const showOut = phase >= PHASES.OUT;
  const sealing = phase === PHASES.SEAL;

  return (
    <div className="hero-preview is-live" aria-hidden="true">
      <div className="hero-preview-scan" />
      <div className="hero-preview-glow" />

      <div className="hero-preview-bar">
        <span className="hero-preview-dot" />
        <span className="hero-preview-dot" />
        <span className="hero-preview-dot" />
        <span className="hero-preview-label">Encrypted channel</span>
        <span className="hero-live-pill">
          <span className="hero-live-dot" />
          Live
        </span>
      </div>

      <div className="hero-preview-thread" key={cycle}>
        {showTyping ? (
          <div className="hero-typing enter">
            <span />
            <span />
            <span />
          </div>
        ) : null}

        {showIn ? (
          <div className={`hero-msg in enter${sealing ? " dim" : ""}`}>
            <p>Meeting notes are ready — sending over CipherLink.</p>
            <span>Encrypted · 09:14</span>
          </div>
        ) : null}

        {showSeal ? (
          <div className={`hero-msg in sealed enter${sealing ? " pulse" : ""}`}>
            <div className="hero-seal">
              <span className="hero-seal-lock" />
              <code className="hero-seal-code">a8f3…c21e · AES-256-GCM</code>
            </div>
            <span>{sealing ? "Sealing payload…" : "Payload sealed"}</span>
            <div className="hero-seal-bar" />
          </div>
        ) : null}

        {showOut ? (
          <div className="hero-msg out enter shimmer">
            <p>Received. Only we can decrypt this thread.</p>
            <span>Verified · 09:15</span>
          </div>
        ) : null}
      </div>
    </div>
  );
}
