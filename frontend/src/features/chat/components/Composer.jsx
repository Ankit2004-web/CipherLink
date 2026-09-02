import { useEffect, useRef, useState } from "react";
import { EMOJI_CATEGORIES, GIF_TRENDING, STICKER_PACKS, searchGifPack } from "../utils";
import { PlusIcon, SmileIcon, SendPlaneIcon, MicIcon } from "@/shared/icons";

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
  const [tray, setTray] = useState(null); // emoji | stickers | gifs | attach | null
  const [emojiCat, setEmojiCat] = useState(EMOJI_CATEGORIES[0].id);
  const [stickerPack, setStickerPack] = useState(STICKER_PACKS[0].id);
  const [gifQuery, setGifQuery] = useState("");
  const [gifResults, setGifResults] = useState(() => searchGifPack(""));
  const [recording, setRecording] = useState(false);
  const mediaRef = useRef(null);
  const chunksRef = useRef([]);
  const fileRef = useRef(null);
  const imageRef = useRef(null);

  useEffect(() => {
    if (tray !== "gifs") return;
    setGifResults(searchGifPack(gifQuery));
  }, [tray, gifQuery]);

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

  function toggleTray(next) {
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
  const activeStickers = STICKER_PACKS.find((p) => p.id === stickerPack)?.stickers || [];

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

      {tray === "emoji" || tray === "stickers" || tray === "gifs" ? (
        <div className="cl-media-tray">
          <div className="cl-media-tray-tabs">
            <button type="button" className={tray === "emoji" ? "active" : ""} onClick={() => setTray("emoji")}>Emoji</button>
            <button type="button" className={tray === "stickers" ? "active" : ""} onClick={() => setTray("stickers")}>Stickers</button>
            <button type="button" className={tray === "gifs" ? "active" : ""} onClick={() => setTray("gifs")}>GIFs</button>
            <button type="button" className="cl-media-tray-close" onClick={() => setTray(null)} aria-label="Close">✕</button>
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
                {activeEmojis.map((e) => (
                  <button
                    key={e}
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

          {tray === "stickers" ? (
            <>
              <div className="cl-media-tray-cats">
                {STICKER_PACKS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={stickerPack === p.id ? "active" : ""}
                    onClick={() => setStickerPack(p.id)}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <div className="cl-sticker-grid">
                {activeStickers.map((s) => (
                  <button key={s} type="button" onClick={() => sendSticker(s)}>
                    {s}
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
                  <button key={g.id} type="button" className="cl-gif-item" onClick={() => sendGif(g)}>
                    <img src={g.url} alt={g.title} loading="lazy" />
                  </button>
                ))}
                {!gifResults.length ? <p className="cl-gif-hint">No GIFs found</p> : null}
              </div>
            </>
          ) : null}
        </div>
      ) : null}

      {tray === "attach" ? (
        <div className="cl-attach-menu">
          <button type="button" onClick={() => { imageRef.current?.click(); setTray(null); }}>Photo</button>
          <button type="button" onClick={() => { fileRef.current?.click(); setTray(null); }}>Document</button>
          <button type="button" onClick={() => setTray("stickers")}>Stickers</button>
          <button type="button" onClick={() => setTray("gifs")}>GIF</button>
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
          className={`cl-composer-ico${tray === "attach" ? " active" : ""}`}
          onClick={() => toggleTray("attach")}
          aria-label="Attach"
        >
          <PlusIcon />
        </button>

        <button
          type="button"
          className={`cl-composer-ico${tray === "emoji" || tray === "stickers" || tray === "gifs" ? " active" : ""}`}
          onClick={() => toggleTray("emoji")}
          aria-label="Emoji stickers and GIFs"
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
          <button type="submit" className="cl-composer-ico send" disabled={sending} aria-label="Send">
            <SendPlaneIcon />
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
            <MicIcon />
          </button>
        )}
      </form>
    </div>
  );
}
