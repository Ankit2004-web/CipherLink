/**
 * Voice-note metadata stored in encrypted message text (not the audio bytes).
 * Legacy audio messages may still use a plain filename as text.
 */

export function serializeVoicePayload({ duration = 0, name = "Voice message" } = {}) {
  return JSON.stringify({
    v: 1,
    kind: "voice",
    duration: Math.max(0, Number(duration) || 0),
    name,
  });
}

export function parseVoicePayload(text) {
  if (!text || typeof text !== "string") return null;
  const trimmed = text.trim();
  if (!trimmed.startsWith("{")) return null;
  try {
    const data = JSON.parse(trimmed);
    if (!data || data.kind !== "voice") return null;
    return {
      v: 1,
      kind: "voice",
      duration: Math.max(0, Number(data.duration) || 0),
      name: data.name ? String(data.name) : "Voice message",
    };
  } catch {
    return null;
  }
}

/** Measure blob duration; works around MediaRecorder WebM reporting Infinity. */
export async function measureAudioBlobDuration(blob) {
  if (!blob) return 0;

  // Prefer Web Audio decode — most reliable for duration
  try {
    const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
    if (AudioContextCtor) {
      const ctx = new AudioContextCtor();
      const copy = await blob.arrayBuffer();
      const decoded = await ctx.decodeAudioData(copy.slice(0));
      const dur = decoded.duration;
      await ctx.close().catch(() => {});
      if (Number.isFinite(dur) && dur > 0) return dur;
    }
  } catch {
    /* fall through */
  }

  const url = URL.createObjectURL(blob);
  try {
    const audio = document.createElement("audio");
    audio.preload = "metadata";
    audio.src = url;
    await new Promise((resolve, reject) => {
      audio.addEventListener("loadedmetadata", resolve, { once: true });
      audio.addEventListener("error", reject, { once: true });
    });
    if (Number.isFinite(audio.duration) && audio.duration > 0 && audio.duration !== Infinity) {
      return audio.duration;
    }
    // Chrome WebM Infinity workaround
    await new Promise((resolve) => {
      const onSeeked = () => {
        audio.removeEventListener("seeked", onSeeked);
        resolve();
      };
      audio.addEventListener("seeked", onSeeked);
      try {
        audio.currentTime = 1e101;
      } catch {
        resolve();
      }
    });
    const d = audio.duration;
    return Number.isFinite(d) && d > 0 && d !== Infinity ? d : 0;
  } catch {
    return 0;
  } finally {
    URL.revokeObjectURL(url);
  }
}
