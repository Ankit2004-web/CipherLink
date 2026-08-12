import { UserIcon } from "@/shared/icons";

export default function InputField({
  id = "username",
  label = "Username",
  value,
  onChange,
  placeholder = "e.g. alice",
  error,
  disabled = false,
  autoComplete = "username",
}) {
  const errorId = `${id}-error`;
  return (
    <div className={`cl-field ${error ? "has-error" : ""}`}>
      <label htmlFor={id}>{label}</label>
      <div className="cl-input-wrap">
        <UserIcon className="cl-input-icon" />
        <input
          id={id}
          name={id}
          type="text"
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
        />
      </div>
      {error ? (
        <p id={errorId} className="cl-field-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
