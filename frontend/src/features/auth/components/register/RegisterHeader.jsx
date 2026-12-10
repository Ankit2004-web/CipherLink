import { Link } from "react-router-dom";
import CipherLinkBrand from "@/shared/components/brand/CipherLinkBrand.jsx";
import { LockIcon } from "@/shared/icons";
import AuthThemeSwitch from "./AuthThemeSwitch.jsx";

export default function RegisterHeader() {
  return (
    <header className="cl-reg-header">
      <Link to="/login" className="cl-reg-brand cl-pressable cl-focus-ring">
        <CipherLinkBrand size={40} />
      </Link>
      <div className="cl-reg-header-actions">
        <span className="cl-reg-badge">
          <LockIcon />
          AES-256-GCM · RSA-OAEP
        </span>
        <AuthThemeSwitch />
      </div>
    </header>
  );
}
