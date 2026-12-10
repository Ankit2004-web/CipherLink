import { useEffect, useRef, useState } from "react";
import { EMOJI_CATEGORIES, GIF_TRENDING, searchGifPack } from "../utils";
import { STICKER_PACKS } from "../stickers/stickerPacks";
import StickerPicker from "../stickers/StickerPicker.jsx";
import { PaperclipIcon, SmileIcon, StickerIcon, SendPlaneIcon, MicIcon } from "@/shared/icons";

const WAVE_BARS = 36;
const MIN_VOICE_MS = 400;

function formatRecTime(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function pickRecorderMime() {
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/ogg;codecs=opus",
    "audio/mp4",
  ];
  if (typeof MediaRecorder === "undefined") return "";
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported?.(type)) return type;
  }
  return "";
}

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
  onSendSticker,
  onSendGif,
}) {
  const [tray, setTray] = useState(null); // emoji | gifs | stickers | attach | null
  const [emojiCat, setEmojiCat] = useState(EMOJI_CATEGORIES[0].id);
  const [gifQuery, setGifQuery] = useState("");
  const [gifResults, setGifResults] = useState(() => searchGifPack(""));
  const [recording, setRecording] = useState(false);
  const [recMs, setRecMs] = useState(0);
  const [levels, setLevels] = useState(() => Array(WAVE_BARS).fill(0.12));

  const mediaRef = useRef(null);
  const chunksRef = useRef([]);
  const streamRef = useRef(null);
  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);
  const rafRef = useRef(0);
  const timerRef = useRef(0);
  const startedAtRef = useRef(0);
  const shouldSendRef = useRef(true);
  const startingRef = useRef(false);
  const mimeRef = useRef("audio/webm");
  const fileRef = useRef(null);
  const imageRef = useRef(null);

  useEffect(() => {
    if (tray !== "gifs") return;
    setGifResults(searchGifPack(gifQuery));
  }, [tray, gifQuery]);

  useEffect(() => {
    if (tray !== "attach") return undefined;
    function onKey(e) {
      if (e.key === "Escape") setTray(null);
    }
    function onPointer(e) {
      if (e.target.closest?.(".cl-attach-sheet, .cl-composer-ico")) return;
      setTray(null);
    }
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointer);
    };
  }, [tray]);

  useEffect(() => {
    return () => {
      teardownRecording(false);
    };
  }, []);

  function stopTracksOnly() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }

  function cleanupMeters() {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = 0;
    analyserRef.current = null;
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  }

  function teardownRecording(sendBlob) {
    cleanupMeters();
    const rec = mediaRef.current;
    mediaRef.current = null;
    if (rec && rec.state === "recording") {
      shouldSendRef.current = Boolean(sendBlob);
      try {
        rec.requestData?.();
        rec.stop();
      } catch {
        stopTracksOnly();
      }
    } else {
      stopTracksOnly();
    }
    startingRef.current = false;
    setRecording(false);
    setRecMs(0);
    setLevels(Array(WAVE_BARS).fill(0.12));
  }

  function tickWaveform() {
    const analyser = analyserRef.current;
    if (!analyser) return;
    const data = new Uint8Array(analyser.fftSize);
    analyser.getByteTimeDomainData(data);

    const next = [];
    const step = Math.floor(data.length / WAVE_BARS) || 1;
    for (let i = 0; i < WAVE_BARS; i += 1) {
      let peak = 0;
      const start = i * step;
      for (let j = start; j < start + step && j < data.length; j += 1) {
        const v = Math.abs(data[j] - 128) / 128;
        if (v > peak) peak = v;
      }
      next.push(Math.min(1, 0.1 + peak * 1.85));
    }
    setLevels(next);
    rafRef.current = requestAnimationFrame(tickWaveform);
  }

  async function startRecord() {
    if (recording || startingRef.current) return;
    if (String(text || "").trim()) return;
    if (typeof MediaRecorder === "undefined") {
      alert("Voice notes are not supported in this browser.");
      return;
    }

    startingRef.current = true;
    setTray(null);
    shouldSendRef.current = true;
    chunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;

      const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioContextCtor();
      if (ctx.state === "suspended") await ctx.resume();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.55;
      source.connect(analyser);
      analyserRef.current = analyser;

      const mime = pickRecorderMime();
      mimeRef.current = mime || "audio/webm";
      const recorder = mime
        ? new MediaRecorder(stream, { mimeType: mime, audioBitsPerSecond: 128000 })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onerror = () => {
        startingRef.current = false;
        cleanupMeters();
        stopTracksOnly();
        setRecording(false);
        alert("Recording failed. Please try again.");
      };

      recorder.onstop = () => {
        const send = shouldSendRef.current;
        const elapsed = Date.now() - startedAtRef.current;
        const type = mimeRef.current || chunksRef.current[0]?.type || "audio/webm";
        const blob = new Blob(chunksRef.current, { type });
        cleanupMeters();
        stopTracksOnly();
        startingRef.current = false;
        mediaRef.current = null;
        setRecording(false);
        setRecMs(0);
        setLevels(Array(WAVE_BARS).fill(0.12));

        if (send && elapsed >= MIN_VOICE_MS && blob.size > 0) {
          onVoiceBlob?.(blob);
        } else if (send && elapsed < MIN_VOICE_MS) {
          /* too short — ignore silently like WhatsApp */
        }
      };

      mediaRef.current = recorder;
      recorder.start(100);
      startedAtRef.current = Date.now();
      setRecMs(0);
      setRecording(true);
      rafRef.current = requestAnimationFrame(tickWaveform);
      timerRef.current = window.setInterval(() => {
        setRecMs(Date.now() - startedAtRef.current);
      }, 200);
      startingRef.current = false;
    } catch (err) {
      cleanupMeters();
      stopTracksOnly();
      startingRef.current = false;
      setRecording(false);
      const denied =
        err?.name === "NotAllowedError" || err?.name === "PermissionDeniedError";
      alert(
        denied
          ? "Microphone permission is blocked. Allow mic access for this site and try again."
          : "Microphone access is required for voice notes."
      );
    }
  }

  useEffect(() => {
    if (!recording) return undefined;
    function onKey(e) {
      if (e.key === "Escape") cancelRecord();
      if (e.key === "Enter") finishRecord(true);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [recording]);

  function finishRecord(send) {
    const rec = mediaRef.current;
    if (!rec || rec.state !== "recording") return;
    shouldSendRef.current = Boolean(send);
    try {
      // Flush the final chunk before stopping
      if (typeof rec.requestData === "function") rec.requestData();
      rec.stop();
    } catch {
      cleanupMeters();
      stopTracksOnly();
      startingRef.current = false;
      setRecording(false);
      setRecMs(0);
    }
  }

  function cancelRecord(e) {
    e?.preventDefault?.();
    e?.stopPropagation?.();
    finishRecord(false);
  }

  function toggleTray(next) {
    if (recording) return;
    setTray((cur) => (cur === next ? null : next));
  }

  function sendGif(gif) {
    setTray(null);
    onSendGif?.(gif.url, gif.title);
  }

  function sendSticker(sticker) {
    onSendSticker?.(sticker);
    setTray(null);
  }

  const hasText = Boolean(text.trim());
  const activeEmojis = EMOJI_CATEGORIES.find((c) => c.id === emojiCat)?.items || [];

  return (
    <div className="cl-composer-wrap">
      {replyTo && !recording ? (
        <div className="cl-reply-bar">
          <div>
            <strong>Replying</strong>
            <span>{replyTo.text?.slice(0, 80)}</span>
          </div>
          <button type="button" onClick={onCancelReply}>
            ✕
          </button>
        </div>
      ) : null}

      {tray === "emoji" || tray === "gifs" ? (
        <div className="cl-media-tray">
          <div className="cl-media-tray-tabs">
            <button
              type="button"
              className={tray === "emoji" ? "active" : ""}
              onClick={() => setTray("emoji")}
            >
              Emoji
            </button>
            <button
              type="button"
              className={tray === "gifs" ? "active" : ""}
              onClick={() => setTray("gifs")}
            >
              GIFs
            </button>
            <button
              type="button"
              className="cl-media-tray-close"
              onClick={() => setTray(null)}
              aria-label="Close"
            >
              ✕
            </button>
          </div>

          {tray === "emoji" ? (
            <>
              <div className="cl-media-tray-cats">
                {EMOJI_CATEGORIES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={emojiCat === c.id ? "active" : ""}
                    onClick={() => setEmojiCat(c.id)}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
              <div className="cl-emoji-grid">
                {activeEmojis.map((e, i) => (
                  <button
                    key={`${emojiCat}-${i}`}
                    type="button"
                    onClick={() => {
                      setText((t) => t + e);
                      onTyping?.();
                    }}
                  >
                    {e}
                  </button>
                ))}
              </div>
            </>
          ) : null}

          {tray === "gifs" ? (
            <>
              <div className="cl-gif-search">
                <input
                  value={gifQuery}
                  onChange={(e) => setGifQuery(e.target.value)}
                  placeholder="Search GIFs"
                  autoFocus
                />
              </div>
              <div className="cl-media-tray-cats">
                {GIF_TRENDING.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    className={gifQuery === tag ? "active" : ""}
                    onClick={() => setGifQuery(tag)}
                  >
                    {tag}
                  </button>
                ))}
              </div>
              <div className="cl-gif-grid">
                {gifResults.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    className="cl-gif-item"
                    onClick={() => sendGif(g)}
                  >
                    <img src={g.url} alt={g.title} loading="lazy" />
                  </button>
                ))}
                {!gifResults.length ? <p className="cl-gif-hint">No GIFs found</p> : null}
              </div>
            </>
          ) : null}
        </div>
      ) : null}

      <StickerPicker
        open={tray === "stickers"}
        onClose={() => setTray(null)}
        onSelectSticker={sendSticker}
        packs={STICKER_PACKS}
      />

      {tray === "attach" ? (
        <div className="cl-attach-sheet" role="menu" aria-label="Attach">
          <button
            type="button"
            className="cl-attach-item"
            role="menuitem"
            onClick={() => {
              imageRef.current?.click();
              setTray(null);
            }}
          >
            <span className="cl-attach-orb photo" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none">
                <rect x="3.5" y="5.5" width="17" height="13" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
                <circle cx="9" cy="10.5" r="1.6" fill="currentColor" />
                <path d="M3.8 16.2l4.4-4.2 3.2 3 3.4-3.6 5.4 4.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span className="cl-attach-caption">Photo</span>
          </button>
          <button
            type="button"
            className="cl-attach-item"
            role="menuitem"
            onClick={() => {
              fileRef.current?.click();
              setTray(null);
            }}
          >
            <span className="cl-attach-orb document" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M7 3.8h7.2L19 8.6V20.2a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4.8a1 1 0 0 1 1-1z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                <path d="M14 3.8V8.6h4.8" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                <path d="M9 12.2h6M9 15.5h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </span>
            <span className="cl-attach-caption">Document</span>
          </button>
          <button
            type="button"
            className="cl-attach-item"
            role="menuitem"
            onClick={() => setTray("stickers")}
          >
            <span className="cl-attach-orb stickers" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M12 3.5c4.7 0 8.5 3.8 8.5 8.5 0 1.6-.4 3-1.2 4.3L17 20.5l-1.6-2.3A8.4 8.4 0 0 1 12 20.5C7.3 20.5 3.5 16.7 3.5 12S7.3 3.5 12 3.5z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                <circle cx="9.2" cy="10.8" r="1.1" fill="currentColor" />
                <circle cx="14.8" cy="10.8" r="1.1" fill="currentColor" />
                <path d="M9 14c.9 1.2 1.9 1.8 3 1.8s2.1-.6 3-1.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </span>
            <span className="cl-attach-caption">Stickers</span>
          </button>
          <button
            type="button"
            className="cl-attach-item"
            role="menuitem"
            onClick={() => setTray("gifs")}
          >
            <span className="cl-attach-orb gif" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none">
                <rect x="3.5" y="5.5" width="17" height="13" rx="3" stroke="currentColor" strokeWidth="1.8" />
                <path d="M8 14.5V9.5h2.2a1.6 1.6 0 0 1 0 3.2H8.8M12.8 9.5v5M15.4 9.5H18M16.7 9.5v5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span className="cl-attach-caption">GIF</span>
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

      {recording ? (
        <div
          className="cl-rec-bar-shell"
          role="status"
          aria-live="polite"
          aria-label={`Recording voice message ${formatRecTime(recMs)}`}
        >
          <div className="cl-rec-bar-inner">
            <button
              type="button"
              className="cl-rec-cancel"
              onClick={cancelRecord}
              aria-label="Cancel recording"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M9 3h6m-8 4h10m-1.5 0-.7 12.1a2 2 0 0 1-2 1.9h-3.6a2 2 0 0 1-2-1.9L7.5 7"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            <div className="cl-rec-live">
              <span className="cl-rec-dot" aria-hidden="true" />
              <div className="cl-rec-meta">
                <span className="cl-rec-label">Recording</span>
                <span className="cl-rec-timer">{formatRecTime(recMs)}</span>
              </div>
            </div>

            <div className="cl-rec-wave" aria-hidden="true">
              {levels.map((level, i) => (
                <span
                  key={i}
                  className="cl-rec-bar"
                  style={{
                    height: `${Math.round(6 + level * 26)}px`,
                    opacity: 0.35 + level * 0.65,
                  }}
                />
              ))}
            </div>

            <button
              type="button"
              className="cl-rec-send"
              onClick={() => finishRecord(true)}
              aria-label="Send voice message"
            >
              <SendPlaneIcon />
            </button>
          </div>
          <p className="cl-rec-hint">Tap send when you’re done · Esc to cancel</p>
        </div>
      ) : (
        <form className="cl-composer" onSubmit={onSend}>
          <button
            type="button"
            className={`cl-composer-ico${tray === "attach" ? " active" : ""}`}
            onClick={() => toggleTray("attach")}
            aria-label="Attach"
          >
            <PaperclipIcon />
          </button>

          <button
            type="button"
            className={`cl-composer-ico${tray === "stickers" ? " active" : ""}`}
            onClick={() => toggleTray("stickers")}
            aria-label="Stickers"
            aria-expanded={tray === "stickers"}
          >
            <StickerIcon />
          </button>

          <button
            type="button"
            className={`cl-composer-ico${tray === "emoji" || tray === "gifs" ? " active" : ""}`}
            onClick={() => toggleTray("emoji")}
            aria-label="Emoji and GIFs"
          >
            <SmileIcon />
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
            <button
              type="submit"
              className="cl-composer-ico send"
              disabled={sending}
              aria-label="Send"
            >
              <SendPlaneIcon />
            </button>
          ) : (
            <button
              type="button"
              className="cl-composer-ico mic"
              onClick={startRecord}
              aria-label="Record voice message"
            >
              <MicIcon />
            </button>
          )}
        </form>
      )}
    </div>
  );
}
