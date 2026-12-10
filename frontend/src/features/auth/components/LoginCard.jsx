import InputField from "./InputField.jsx";
import PasswordField from "./PasswordField.jsx";
import GoogleSignInButton from "./GoogleSignInButton.jsx";
import { ShieldLockIcon } from "@/shared/icons";

export default function LoginCard({
  username,
  password,
  fieldErrors,
  formError,
  busy,
  onUsernameChange,
  onPasswordChange,
  onSubmit,
  onCreateAccount,
  onGoogleSuccess,
  onGoogleError,
}) {
  return (
    <section className="cl-login-card cl-motion-scale-in" aria-labelledby="login-card-title">
      <div className="cl-login-icon cl-float-slow" aria-hidden="true">
        <ShieldLockIcon className="cl-login-icon-svg" />
      </div>
      <header className="cl-login-head">
        <h2 id="login-card-title">Welcome back</h2>
        <p>Sign in to continue to your encrypted inbox and private chats.</p>
      </header>

      <form className="cl-login-form cl-stagger" onSubmit={onSubmit} noValidate>
        {formError ? (
          <div className="cl-alert" role="alert">
            {formError}
          </div>
        ) : null}

        <InputField
          id="username"
          label="Username"
          value={username}
          onChange={onUsernameChange}
          placeholder="e.g. alice"
          error={fieldErrors.username}
          disabled={busy}
        />

        <PasswordField
          id="password"
          label="Password"
          value={password}
          onChange={onPasswordChange}
          placeholder="Enter your password"
          error={fieldErrors.password}
          disabled={busy}
          forgotLinkTo="/forgot-password"
        />

        <button className="cl-btn primary cl-pressable cl-focus-ring" type="submit" disabled={busy}>
          <svg className="cl-btn-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M10 17h7.25A1.75 1.75 0 0 0 19 15.25v-6.5A1.75 1.75 0 0 0 17.25 7H10M13.5 12H4.5m0 0 2.75-2.75M4.5 12l2.75 2.75"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          {busy ? "Signing in..." : "Sign In"}
        </button>

        <button
          className="cl-btn secondary cl-pressable cl-focus-ring"
          type="button"
          onClick={onCreateAccount}
          disabled={busy}
        >
          <svg className="cl-btn-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M12 12a3.75 3.75 0 1 0-3.75-3.75A3.75 3.75 0 0 0 12 12Zm6.25 1.25V15.5m0 0V17.75m0-2.25H16m2.25 0H20.5M4.5 18.5c0-2.35 2.85-4.25 7.5-4.25"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          Create Account
        </button>
      </form>

      <div className="cl-divider">
        <span>or continue with</span>
      </div>

      <GoogleSignInButton
        disabled={busy}
        onSuccess={onGoogleSuccess}
        onError={onGoogleError}
      />
    </section>
  );
}
