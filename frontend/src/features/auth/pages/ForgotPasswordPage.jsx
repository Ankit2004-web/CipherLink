import { Link } from "react-router-dom";
import CipherLinkBrand from "@/shared/components/brand/CipherLinkBrand.jsx";
import SecurityFooter from "@/shared/components/brand/SecurityFooter.jsx";
import "@/shared/styles/auth.css";

/**
 * UI route for password recovery.
 * Backend recovery is not implemented yet, so this page explains next steps
 * without inventing insecure reset flows.
 */
export default function ForgotPasswordPage() {
  return (
    <div className="login-page compact">
      <div className="login-bg" aria-hidden="true">
        <div className="bg-glow purple" />
        <div className="bg-glow blue" />
      </div>
      <main className="forgot-panel">
        <CipherLinkBrand />
        <section className="login-card">
          <header className="login-card-head">
            <h2>Forgot password</h2>
            <p>
              Password recovery is not enabled on this CipherLink deployment yet.
            </p>
          </header>
          <p className="forgot-body">
            For security, password reset requires a verified recovery channel.
            Contact your project administrator, or create a new account if this
            is a local demo environment.
          </p>
          <div className="forgot-actions">
            <Link className="btn signin" to="/login">
              Back to Sign In
            </Link>
            <Link className="btn microsoft" to="/register">
              Create an account
            </Link>
          </div>
        </section>
      </main>
      <SecurityFooter />
    </div>
  );
}
