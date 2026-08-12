import { useState } from "react";
import { Link } from "react-router-dom";
import { EyeIcon, EyeOffIcon, LockIcon } from "@/shared/icons";

export default function PasswordField({
  id = "password",
  label = "Password",
  value,
  onChange,
  placeholder = "••••••••",
  error,
  disabled = false,
  autoComplete = "current-password",
  forgotLinkTo,
}) {
  const [visible, setVisible] = useState(false);
  const errorId = `${id}-error`;

  return (
    <div className={`cl-field ${error ? "has-error" : ""}`}>
      <div className="cl-label-row">
        <label htmlFor={id}>{label}</label>
        {forgotLinkTo ? (
          <Link className="cl-forgot" to={forgotLinkTo}>
            Forgot password?
          </Link>
        ) : null}
      </div>
      <div className="cl-input-wrap">
        <LockIcon className="cl-input-icon" />
        <input
          id={id}
          name={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
        />
        <button
          type="button"
          className="cl-eye-btn"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          disabled={disabled}
        >
          {visible ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      </div>
      {error ? (
        <p id={errorId} className="cl-field-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
