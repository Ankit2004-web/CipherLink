import { useEffect, useRef, useState } from "react";
import { api } from "@/shared/api/client";

const ICE = [{ urls: "stun:stun.l.google.com:19302" }];

export default function CallOverlay({ call, localUser, onClose }) {
  const localRef = useRef(null);
  const remoteRef = useRef(null);
  const pcRef = useRef(null);
  const [status, setStatus] = useState(call?.role === "callee" ? "Incoming…" : "Calling…");

  useEffect(() => {
    if (!call) return undefined;
    let cancelled = false;

    async function setup() {
      const pc = new RTCPeerConnection({ iceServers: ICE });
      pcRef.current = pc;
      pc.onicecandidate = (ev) => {
        if (ev.candidate) {
          api.signalCall(call.call_id, call.peer, "ice", { candidate: ev.candidate }).catch(() => {});
        }
      };
      pc.ontrack = (ev) => {
        if (remoteRef.current) remoteRef.current.srcObject = ev.streams[0];
      };

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: call.media === "video",
        });
        if (localRef.current) localRef.current.srcObject = stream;
        stream.getTracks().forEach((t) => pc.addTrack(t, stream));
      } catch {
        setStatus("Media permission denied — signaling only");
      }

      if (call.role === "caller") {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        await api.signalCall(call.call_id, call.peer, "offer", { sdp: offer });
        setStatus("Ringing…");
      }
    }

    setup().catch(() => setStatus("Call setup failed"));

    const poll = setInterval(async () => {
      if (cancelled) return;
      try {
        const data = await api.pollCalls();
        for (const sig of data.signals || []) {
          if (sig.call_id !== call.call_id) continue;
          const pc = pcRef.current;
          if (!pc) continue;
          if (sig.kind === "offer" && call.role === "callee") {
            await pc.setRemoteDescription(sig.payload.sdp);
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            await api.signalCall(call.call_id, call.peer, "answer", { sdp: answer });
            await api.signalCall(call.call_id, call.peer, "accept", {});
            setStatus("Connected");
          } else if (sig.kind === "answer") {
            await pc.setRemoteDescription(sig.payload.sdp);
            setStatus("Connected");
          } else if (sig.kind === "ice" && sig.payload?.candidate) {
            try {
              await pc.addIceCandidate(sig.payload.candidate);
            } catch {
              /* ignore */
            }
          } else if (sig.kind === "end" || sig.kind === "reject") {
            setStatus("Ended");
            onClose?.();
          } else if (sig.kind === "invite" && call.role === "callee") {
            setStatus("Incoming…");
          }
        }
      } catch {
        /* ignore */
      }
    }, 1200);

    return () => {
      cancelled = true;
      clearInterval(poll);
      pcRef.current?.getSenders().forEach((s) => s.track?.stop());
      pcRef.current?.close();
    };
  }, [call, onClose]);

  async function hangup() {
    try {
      await api.signalCall(call.call_id, call.peer, "end", {});
    } catch {
      /* ignore */
    }
    onClose?.();
  }

  async function accept() {
    setStatus("Connecting…");
  }

  if (!call) return null;

  return (
    <div className="cl-call-overlay">
      <div className="cl-call-stage">
        <h2>{call.peer}</h2>
        <p>{status} · {call.media}</p>
        <div className={`cl-call-videos ${call.media}`}>
          <video ref={remoteRef} autoPlay playsInline className="remote" />
          <video ref={localRef} autoPlay playsInline muted className="local" />
        </div>
        <div className="cl-call-actions">
          {call.role === "callee" && status.startsWith("Incoming") ? (
            <button type="button" className="accept" onClick={accept}>Accept</button>
          ) : null}
          <button type="button" className="hangup" onClick={hangup}>End</button>
        </div>
        <p className="cl-call-note">Uses WebRTC + STUN. Works best on localhost/HTTPS.</p>
      </div>
    </div>
  );
}
