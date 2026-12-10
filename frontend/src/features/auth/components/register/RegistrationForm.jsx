import { Link } from "react-router-dom";
import InputField from "@/features/auth/components/InputField.jsx";
import PasswordField from "@/features/auth/components/PasswordField.jsx";
import { UserPlusIcon } from "@/shared/icons";
import PasswordStrengthIndicator from "./PasswordStrengthIndicator.jsx";

export default function RegistrationForm({
  username,
  password,
  confirm,
  fieldErrors,
  formError,
  busy,
  onUsernameChange,
  onPasswordChange,
  onConfirmChange,
  onSubmit,
}) {
  return (
    <form className="cl-reg-form cl-stagger" onSubmit={onSubmit} noValidate aria-busy={busy}>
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
        placeholder="Choose a username"
        error={fieldErrors.username}
        disabled={busy}
        autoComplete="username"
      />

      <PasswordField
        id="password"
        label="Password"
        value={password}
        onChange={onPasswordChange}
        placeholder="Create a password"
        error={fieldErrors.password}
        disabled={busy}
        autoComplete="new-password"
      />

      <PasswordField
        id="confirm"
        label="Confirm password"
        value={confirm}
        onChange={onConfirmChange}
        placeholder="Repeat your password"
        error={fieldErrors.confirm}
        disabled={busy}
        autoComplete="new-password"
      />

      <PasswordStrengthIndicator password={password} confirm={confirm} />

      <button className="cl-btn cl-reg-submit cl-pressable cl-focus-ring" type="submit" disabled={busy}>
        {busy ? <span className="cl-reg-spinner" aria-hidden="true" /> : <UserPlusIcon className="cl-btn-icon" />}
        {busy ? "Creating account…" : "Create secure account"}
      </button>

      <p className="cl-reg-switch">
        <span>Already have an account?</span>
        <Link to="/login">Sign in</Link>
      </p>
    </form>
  );
}
