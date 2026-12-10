import { KeyIcon, LockIcon, ShieldIcon } from "@/shared/icons";
import EncryptedChatIllustration from "./EncryptedChatIllustration.jsx";
import SecurityFeatureCard from "./SecurityFeatureCard.jsx";

export default function EncryptionHero() {
  return (
    <section className="cl-reg-hero" aria-labelledby="register-hero-title">
      <p className="cl-reg-kicker">Encryption System</p>
      <h1 id="register-hero-title" className="cl-reg-title">
        Create your
        <br />
        Cipher<span className="brand-link">Link</span> account
      </h1>
      <p className="cl-reg-copy">
        Start private, encrypted conversations with end-to-end security and complete control.
      </p>

      <EncryptedChatIllustration />

      <div className="cl-reg-features">
        <SecurityFeatureCard
          icon={<ShieldIcon />}
          title="End-to-End Encryption"
          description="AES-256-GCM keeps message contents as ciphertext."
        />
        <SecurityFeatureCard
          icon={<KeyIcon />}
          title="RSA Key Pair Generation"
          description="Your RSA-OAEP key pair is created and locked with your password."
        />
        <SecurityFeatureCard
          icon={<LockIcon />}
          title="Secure & Private Chats"
          description="Only you and the recipient can unlock a conversation."
        />
      </div>
    </section>
  );
}
