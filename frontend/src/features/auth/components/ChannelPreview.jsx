import { useEffect, useState } from "react";
import MessageBubble from "@/features/chat/components/MessageBubble.jsx";
import "@/shared/styles/chat.css";

const PHASES = {
  TYPING: 0,
  IN: 1,
  SEAL: 2,
  OUT_TYPING: 3,
  OUT: 4,
  HOLD: 5,
};

const PREVIEW_IN = {
  id: "preview-in",
  mine: false,
  deleted: false,
  text: "Meeting notes ready — sending over CipherLink.",
  created_at: "2026-09-02T09:14:00",
  status: "delivered",
  msg_type: "text",
};

const PREVIEW_SEAL = {
  id: "preview-seal",
  mine: false,
  deleted: false,
  text: "Sealing… AES-256-GCM",
  created_at: "2026-09-02T09:14:20",
  status: "delivered",
  msg_type: "text",
};

const PREVIEW_OUT_BASE = {
  id: "preview-out",
  mine: true,
  deleted: false,
  text: "Received. Only we can decrypt this.",
  created_at: "2026-09-02T09:15:00",
  msg_type: "text",
};

function TypingDots({ mine }) {
  return (
    <div
      className={`cl-msg ${mine ? "mine" : "theirs"} hero-preview-typing hero-preview-enter`}
      aria-hidden="true"
    >
      <span />
      <span />
      <span />
    </div>
  );
}

function PreviewBubble({ msg, dim }) {
  return (
    <div
      className={`hero-preview-msg-wrap${msg.mine ? " mine" : " theirs"}${dim ? " is-dim" : ""} hero-preview-enter`}
    >
      <MessageBubble msg={msg} />
    </div>
  );
}

export default function ChannelPreview() {
  const [phase, setPhase] = useState(PHASES.TYPING);
  const [cycle, setCycle] = useState(0);
  const [outStatus, setOutStatus] = useState("pending");

  useEffect(() => {
    let cancelled = false;
    const timers = [];

    const schedule = (fn, ms) => {
      timers.push(
        window.setTimeout(() => {
          if (!cancelled) fn();
        }, ms)
      );
    };

    setPhase(PHASES.TYPING);
    setOutStatus("pending");

    schedule(() => setPhase(PHASES.IN), 1100);
    schedule(() => setPhase(PHASES.SEAL), 2500);
    schedule(() => setPhase(PHASES.OUT_TYPING), 3900);
    schedule(() => setPhase(PHASES.OUT), 5400);
    schedule(() => setOutStatus("sent"), 5800);
    schedule(() => setOutStatus("delivered"), 6500);
    schedule(() => setOutStatus("read"), 7400);
    schedule(() => setPhase(PHASES.HOLD), 8600);
    schedule(() => setCycle((c) => c + 1), 11200);

    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [cycle]);

  const showTyping = phase === PHASES.TYPING;
  const showIn = phase >= PHASES.IN;
  const showSeal = phase === PHASES.SEAL;
  const showOutTyping = phase === PHASES.OUT_TYPING;
  const showOut = phase >= PHASES.OUT;
  const sealing = phase === PHASES.SEAL;

  return (
    <div className="hero-preview is-live hero-preview--frame" aria-hidden="true">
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

      <div className="cl-conversation wallpaper-default hero-preview-stage">
        <div className="cl-conversation-wallpaper" aria-hidden="true" />
        <div className="cl-thread hero-preview-msgs" key={cycle}>
          {showTyping ? <TypingDots mine={false} /> : null}
          {showIn ? <PreviewBubble msg={PREVIEW_IN} dim={sealing} /> : null}
          {showSeal ? <PreviewBubble msg={PREVIEW_SEAL} /> : null}
          {showOutTyping ? <TypingDots mine /> : null}
          {showOut ? <PreviewBubble msg={{ ...PREVIEW_OUT_BASE, status: outStatus }} /> : null}
        </div>
      </div>
    </div>
  );
}
