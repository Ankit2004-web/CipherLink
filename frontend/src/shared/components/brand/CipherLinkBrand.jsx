export function cipherLinkLogoUrl() {
  const base = import.meta.env.BASE_URL || "/static/react/";
  if (typeof window === "undefined") return `${base}cipherlink-logo.svg`;
  try {
    const normalized = base.startsWith("http")
      ? base
      : `${window.location.origin}${base.startsWith("/") ? base : `/${base}`}`;
    return new URL("cipherlink-logo.svg", normalized.endsWith("/") ? normalized : `${normalized}/`).href;
  } catch {
    return `${base}cipherlink-logo.svg`;
  }
}

export default function CipherLinkBrand({ size = 44, showWordmark = true }) {
  return (
    <div className="brand-row">
      <img
        src={cipherLinkLogoUrl()}
        alt=""
        width={size}
        height={size}
        className="brand-logo"
      />
      {showWordmark ? (
        <span className="brand-wordmark" aria-label="CipherLink">
          <span className="brand-cipher">Cipher</span>
          <span className="brand-link">Link</span>
        </span>
      ) : (
        <span className="sr-only">CipherLink</span>
      )}
    </div>
  );
}
