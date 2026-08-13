export default function CipherLinkBrand({ size = 44, showWordmark = true }) {
  return (
    <div className="brand-row">
      <img
        src={`${import.meta.env.BASE_URL}cipherlink-logo.svg`}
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
