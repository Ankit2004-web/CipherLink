import { useEffect, useMemo, useRef, useState } from "react";

const BAR_COUNT = 32;

function formatVoiceTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const total = Math.floor(sec + 0.0001);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function buildWaveform(seed, count = BAR_COUNT) {
  const str = String(seed || "voice");
  let hash = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const bars = [];
  for (let i = 0; i < count; i += 1) {
    hash = Math.imul(hash ^ (i * 97), 16777619);
    const n = ((hash >>> 0) % 1000) / 1000;
    const envelope = 0.35 + 0.65 * Math.sin((i / Math.max(1, count - 1)) * Math.PI);
    bars.push(Math.max(0.18, Math.min(1, 0.22 + n * 0.78 * envelope)));
  }
  return bars;
}

function isValidDuration(d) {
  return Number.isFinite(d) && d > 0 && d !== Infinity;
}

/**
 * Resolve duration for MediaRecorder WebM (often Infinity until seeked).
 */
function probeElementDuration(audio) {
  return new Promise((resolve) => {
    if (isValidDuration(audio.duration)) {
      resolve(audio.duration);
      return;
    }

    let settled = false;
    const done = (value) => {
      if (settled) return;
      settled = true;
      resolve(isValidDuration(value) ? value : 0);
    };

    const onMeta = () => {
      if (isValidDuration(audio.duration)) done(audio.duration);
    };

    const onSeeked = () => {
      const d = audio.duration;
      try {
        audio.currentTime = 0;
      } catch {
        /* ignore */
      }
      done(d);
    };

    audio.addEventListener("loadedmetadata", onMeta);
    audio.addEventListener("durationchange", onMeta);
    audio.addEventListener("seeked", onSeeked);

    try {
      // Force browser to compute duration for fragmented WebM
      audio.currentTime = 1e101;
    } catch {
      done(audio.duration);
    }

    window.setTimeout(() => {
      audio.removeEventListener("loadedmetadata", onMeta);
      audio.removeEventListener("durationchange", onMeta);
      audio.removeEventListener("seeked", onSeeked);
      done(audio.duration);
    }, 2500);
  });
}

async function decodeUrlDuration(url) {
  try {
    const res = await fetch(url, { credentials: "same-origin" });
    if (!res.ok) return 0;
    const buf = await res.arrayBuffer();
    const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextCtor) return 0;
    const ctx = new AudioContextCtor();
    const decoded = await ctx.decodeAudioData(buf.slice(0));
    const dur = decoded.duration;
    await ctx.close().catch(() => {});
    return isValidDuration(dur) ? dur : 0;
  } catch {
    return 0;
  }
}

/**
 * WhatsApp-style voice note: elapsed left, total right, drag/tap waveform to seek.
 */
export default function VoiceNotePlayer({
  src,
  seed,
  mine = false,
  durationHint = 0,
}) {
  const audioRef = useRef(null);
  const waveRef = useRef(null);
  const draggingRef = useRef(false);
  const durationRef = useRef(0);

  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(() =>
    isValidDuration(durationHint) ? Number(durationHint) : 0
  );
  const bars = useMemo(() => buildWaveform(seed || src), [seed, src]);

  useEffect(() => {
    if (isValidDuration(durationHint) && durationHint > durationRef.current) {
      durationRef.current = Number(durationHint);
      setDuration(Number(durationHint));
    }
  }, [durationHint]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !src) return undefined;

    let cancelled = false;

    function applyDuration(d) {
      if (cancelled || !isValidDuration(d)) return;
      if (d > durationRef.current) {
        durationRef.current = d;
        setDuration(d);
      }
    }

    function onTime() {
      if (draggingRef.current) return;
      setCurrent(audio.currentTime || 0);
      applyDuration(audio.duration);
    }
    function onEnded() {
      setPlaying(false);
      setCurrent(0);
      try {
        audio.currentTime = 0;
      } catch {
        /* ignore */
      }
    }
    function onPlay() {
      setPlaying(true);
    }
    function onPause() {
      setPlaying(false);
    }

    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("loadedmetadata", () => applyDuration(audio.duration));
    audio.addEventListener("durationchange", () => applyDuration(audio.duration));

    (async () => {
      try {
        audio.load();
      } catch {
        /* ignore */
      }
      const probed = await probeElementDuration(audio);
      applyDuration(probed);
      if (!cancelled && durationRef.current <= 0) {
        const decoded = await decodeUrlDuration(src);
        applyDuration(decoded);
      }
    })();

    return () => {
      cancelled = true;
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
    };
  }, [src]);

  async function togglePlay(e) {
    e?.stopPropagation?.();
    const audio = audioRef.current;
    if (!audio) return;
    try {
      if (audio.paused) {
        await audio.play();
      } else {
        audio.pause();
      }
    } catch {
      /* decode / autoplay */
    }
  }

  function ratioFromEvent(clientX) {
    const el = waveRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    if (!rect.width) return 0;
    return Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
  }

  function seekToRatio(ratio) {
    const audio = audioRef.current;
    const total = durationRef.current || duration;
    if (!audio || !isValidDuration(total)) return;
    const next = ratio * total;
    try {
      audio.currentTime = next;
    } catch {
      /* ignore */
    }
    setCurrent(next);
  }

  function onWavePointerDown(e) {
    e.preventDefault();
    e.stopPropagation();
    const audio = audioRef.current;
    const total = durationRef.current || duration;
    if (!audio || !isValidDuration(total)) return;

    draggingRef.current = true;
    waveRef.current?.setPointerCapture?.(e.pointerId);
    seekToRatio(ratioFromEvent(e.clientX));

    function onMove(ev) {
      if (!draggingRef.current) return;
      seekToRatio(ratioFromEvent(ev.clientX));
    }
    function onUp(ev) {
      draggingRef.current = false;
      seekToRatio(ratioFromEvent(ev.clientX));
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  }

  const total = durationRef.current || duration;
  const progress = isValidDuration(total) ? Math.min(1, current / total) : 0;
  const leftTime = formatVoiceTime(playing || current > 0.05 ? current : 0);
  const rightTime = formatVoiceTime(total);

  return (
    <div className={`cl-voice ${mine ? "mine" : "theirs"}${playing ? " playing" : ""}`}>
      <audio ref={audioRef} src={src} preload="auto" playsInline />
      <button
        type="button"
        className="cl-voice-play"
        onClick={togglePlay}
        aria-label={playing ? "Pause voice message" : "Play voice message"}
      >
        {playing ? (
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor" />
            <rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M8 5.5v13l11-6.5L8 5.5Z" fill="currentColor" />
          </svg>
        )}
      </button>

      <div className="cl-voice-body">
        <div
          ref={waveRef}
          className="cl-voice-wave"
          role="slider"
          tabIndex={0}
          aria-label="Voice message progress"
          aria-valuemin={0}
          aria-valuemax={Math.round(total || 0)}
          aria-valuenow={Math.round(current || 0)}
          onPointerDown={onWavePointerDown}
          onKeyDown={(e) => {
            if (!isValidDuration(total)) return;
            if (e.key === "ArrowRight") {
              e.preventDefault();
              seekToRatio(Math.min(1, (current + 1) / total));
            }
            if (e.key === "ArrowLeft") {
              e.preventDefault();
              seekToRatio(Math.max(0, (current - 1) / total));
            }
          }}
        >
          {bars.map((h, i) => {
            const filled = (i + 0.5) / bars.length <= progress;
            return (
              <span
                key={i}
                className={`cl-voice-bar${filled ? " filled" : ""}`}
                style={{ height: `${Math.round(10 + h * 22)}px` }}
              />
            );
          })}
        </div>
        <div className="cl-voice-times">
          <span className="cl-voice-elapsed" title="Current time">
            {leftTime}
          </span>
          <span className="cl-voice-total" title="Total duration">
            {rightTime === "0:00" && !total ? "…" : rightTime}
          </span>
        </div>
      </div>
    </div>
  );
}
