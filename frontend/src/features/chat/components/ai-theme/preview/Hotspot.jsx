export default function Hotspot({
  tokenId,
  label,
  selected,
  selectMode,
  onSelect,
  children,
  inline = false,
}) {
  if (!selectMode && !selected) return children;
  return (
    <div
      className={`${inline ? "cl-ai-hotspot-inline" : "cl-ai-hotspot-box"}${selected ? " is-selected" : ""}`}
      data-theme-token={tokenId}
      onClick={(e) => {
        if (!selectMode) return;
        e.preventDefault();
        e.stopPropagation();
        onSelect?.(tokenId);
      }}
    >
      {selected ? <span className="cl-ai-hotspot-tip">{label}</span> : null}
      {children}
    </div>
  );
}
