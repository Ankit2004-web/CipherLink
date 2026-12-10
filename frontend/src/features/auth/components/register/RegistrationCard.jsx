import { cipherLinkLogoUrl } from "@/shared/components/brand/CipherLinkBrand.jsx";

export default function RegistrationCard({ heading, subtitle, children }) {
  return (
    <section className="cl-reg-card cl-motion-scale-in" aria-labelledby="register-card-title">
      <div className="cl-reg-card-logo" aria-hidden="true">
        <img src={cipherLinkLogoUrl()} alt="" width={52} height={52} />
      </div>
      <header className="cl-reg-card-head">
        <h2 id="register-card-title">{heading}</h2>
        <p>{subtitle}</p>
      </header>
      {children}
    </section>
  );
}
