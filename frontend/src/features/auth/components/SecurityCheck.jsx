import { useMemo, useState, useCallback } from "react";

function makeChallenge() {
  const a = Math.floor(Math.random() * 9) + 1;
  const b = Math.floor(Math.random() * 9) + 1;
  return { a, b, answer: a + b };
}

export default function SecurityCheck({ value, onChange, error, disabled }) {
  const [challenge, setChallenge] = useState(() => makeChallenge());

  const refresh = useCallback(() => {
    setChallenge(makeChallenge());
    onChange("");
  }, [onChange]);

  const label = useMemo(
    () => `${challenge.a} + ${challenge.b} = ?`,
    [challenge]
  );

  return (
    <div className={`cl-field ${error ? "has-error" : ""}`}>
      <label htmlFor="security-check">Security check</label>
      <div className="cl-captcha-row">
        <div className="cl-captcha-box" aria-live="polite">
          <span>{label}</span>
          <button
            type="button"
            className="cl-captcha-refresh"
            onClick={refresh}
            disabled={disabled}
            aria-label="Refresh security check"
            title="Refresh"
          >
            ↻
          </button>
        </div>
      </div>
      <input
        id="security-check"
        name="securityCheck"
        type="text"
        inputMode="numeric"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Answer"
        disabled={disabled}
        aria-invalid={Boolean(error)}
        autoComplete="off"
      />
      {error ? (
        <p className="cl-field-error" role="alert">
          {error}
        </p>
      ) : null}
      <input type="hidden" data-expected={challenge.answer} readOnly />
      {/* expose expected answer to parent via dataset on wrapper */}
      <span className="sr-only" data-captcha-answer={challenge.answer} id="captcha-expected">
        {challenge.answer}
      </span>
    </div>
  );
}

export function getCaptchaExpected() {
  const el = document.getElementById("captcha-expected");
  return el ? Number(el.dataset.captchaAnswer) : null;
}
