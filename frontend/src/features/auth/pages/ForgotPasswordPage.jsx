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
        <div className="bg-glow pink" />
        <div className="bg-circuit" />
        <div className="bg-particles" />
        <div className="bg-dots" />
        <div className="bg-watermark" />
        <svg className="login-waves" viewBox="0 0 1440 280" preserveAspectRatio="none">
          <path className="login-wave login-wave-a" d="M0 180 C 180 120, 320 240, 520 170 C 740 90, 900 230, 1120 150 C 1260 100, 1360 160, 1440 130 L 1440 280 L 0 280 Z" />
          <path className="login-wave login-wave-b" d="M0 210 C 220 150, 380 250, 560 190 C 760 120, 940 240, 1160 180 C 1280 150, 1380 190, 1440 170 L 1440 280 L 0 280 Z" />
          <path className="login-wave login-wave-c" d="M0 230 C 160 200, 340 260, 540 220 C 760 170, 980 250, 1200 210 C 1320 190, 1400 210, 1440 200 L 1440 280 L 0 280 Z" />
        </svg>
      </div>
      <main className="forgot-panel cl-motion-scale-in">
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
            <Link className="btn signin cl-pressable cl-focus-ring" to="/login">
              Back to Sign In
            </Link>
            <Link className="btn microsoft cl-pressable cl-focus-ring" to="/register">
              Create an account
            </Link>
          </div>
        </section>
      </main>
      <SecurityFooter />
    </div>
  );
}
