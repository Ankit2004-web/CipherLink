import { useRef, useState } from "react";
import { EMOJIS } from "../utils";

export default function Composer({
  text,
  setText,
  onSend,
  sending,
  replyTo,
  onCancelReply,
  onAttach,
  onVoiceBlob,
  onTyping,
}) {
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [attachOpen, setAttachOpen] = useState(false);
  const [recording, setRecording] = useState(false);
  const mediaRef = useRef(null);
  const chunksRef = useRef([]);
  const fileRef = useRef(null);
  const imageRef = useRef(null);

  async function startRecord() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => chunksRef.current.push(e.data);
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        stream.getTracks().forEach((t) => t.stop());
        onVoiceBlob?.(blob);
      };
      mediaRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      alert("Microphone access is required for voice notes.");
    }
  }

  function stopRecord() {
    mediaRef.current?.stop();
    setRecording(false);
  }

  const hasText = Boolean(text.trim());

  return (
    <div className="cl-composer-wrap">
      {replyTo ? (
        <div className="cl-reply-bar">
          <div>
            <strong>Replying</strong>
            <span>{replyTo.text?.slice(0, 80)}</span>
          </div>
          <button type="button" onClick={onCancelReply}>✕</button>
        </div>
      ) : null}

      {emojiOpen ? (
        <div className="cl-emoji-panel">
          {EMOJIS.map((e) => (
            <button
              key={e}
              type="button"
              onClick={() => {
                setText((t) => t + e);
                setEmojiOpen(false);
              }}
            >
              {e}
            </button>
          ))}
        </div>
      ) : null}

      {attachOpen ? (
        <div className="cl-attach-menu">
          <button type="button" onClick={() => { imageRef.current?.click(); setAttachOpen(false); }}>
            Photo
          </button>
          <button type="button" onClick={() => { fileRef.current?.click(); setAttachOpen(false); }}>
            Document
          </button>
        </div>
      ) : null}

      <input
        ref={imageRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onAttach?.(f, "image");
          e.target.value = "";
        }}
      />
      <input
        ref={fileRef}
        type="file"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onAttach?.(f, "file");
          e.target.value = "";
        }}
      />

      <form className="cl-composer" onSubmit={onSend}>
        <button
          type="button"
          className="cl-composer-ico"
          onClick={() => setAttachOpen((v) => !v)}
          aria-label="Attach"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>

        <button
          type="button"
          className="cl-composer-ico"
          onClick={() => setEmojiOpen((v) => !v)}
          aria-label="Emoji"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="8.25" fill="none" stroke="currentColor" strokeWidth="1.7" />
            <circle cx="9.2" cy="10.2" r="1.1" fill="currentColor" />
            <circle cx="14.8" cy="10.2" r="1.1" fill="currentColor" />
            <path d="M8.8 14c.9 1.3 2 2 3.2 2s2.3-.7 3.2-2" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>

        <input
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            onTyping?.();
          }}
          placeholder="Type a message"
          autoComplete="off"
        />

        <span className="cl-composer-dot" aria-hidden="true" />

        {hasText ? (
          <button type="submit" className="cl-composer-ico send" disabled={sending} aria-label="Send">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4.5 11.5 19 5.5l-5.2 13.2-2.3-5.1-5.1-2.1Z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
            </svg>
          </button>
        ) : (
          <button
            type="button"
            className={`cl-composer-ico mic${recording ? " recording" : ""}`}
            onMouseDown={startRecord}
            onMouseUp={stopRecord}
            onTouchStart={startRecord}
            onTouchEnd={stopRecord}
            aria-label={recording ? "Stop recording" : "Voice message"}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="9.2" y="4.5" width="5.6" height="10" rx="2.8" fill="none" stroke="currentColor" strokeWidth="1.7" />
              <path d="M7 12.5a5 5 0 0 0 10 0M12 17.5v2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
          </button>
        )}
      </form>
    </div>
  );
}
