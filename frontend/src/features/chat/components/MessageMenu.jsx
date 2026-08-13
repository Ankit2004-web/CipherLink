import { REACTIONS } from "../utils";

export default function MessageMenu({ x, y, msg, onClose, onAction }) {
  if (!msg) return null;
  return (
    <>
      <button type="button" className="cl-menu-scrim" aria-label="Close menu" onClick={onClose} />
      <div className="cl-msg-menu" style={{ left: Math.min(x, window.innerWidth - 220), top: Math.min(y, window.innerHeight - 320) }}>
        <div className="cl-react-row">
          {REACTIONS.map((e) => (
            <button key={e} type="button" onClick={() => onAction("react", e)}>
              {e}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => onAction("reply")}>Reply</button>
        <button type="button" onClick={() => onAction("copy")}>Copy</button>
        <button type="button" onClick={() => onAction("star")}>{msg.starred ? "Unstar" : "Star"}</button>
        <button type="button" onClick={() => onAction("forward")}>Forward</button>
        <button type="button" onClick={() => onAction("delete-me")}>Delete for me</button>
        {msg.mine ? (
          <button type="button" className="danger" onClick={() => onAction("delete-everyone")}>
            Delete for everyone
          </button>
        ) : null}
      </div>
    </>
  );
}
