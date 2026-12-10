import { CheckIcon } from "@/shared/icons";

function scorePassword(password) {
  if (!password) return 0;
  let score = 0;
  if (password.length >= 6) score += 1;
  if (password.length >= 8) score += 1;
  if (/[A-Za-z]/.test(password) && /\d/.test(password)) score += 1;
  if (password.length >= 10 && /[^A-Za-z0-9]/.test(password)) score += 1;
  return Math.min(4, score);
}

const LABELS = ["Too short", "Weak", "Fair", "Good", "Strong"];

export default function PasswordStrengthIndicator({ password, confirm }) {
  const score = scorePassword(password);
  const longEnough = password.length >= 6;
  const matching = Boolean(password) && password === confirm;

  return (
    <div className="cl-reg-strength" aria-live="polite">
      {password ? (
        <>
          <div className="cl-reg-strength-bars" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className={`cl-reg-bar${score > i ? ` lv-${score}` : ""}`} />
            ))}
          </div>
          <p className="cl-reg-strength-label">{LABELS[score]}</p>
        </>
      ) : null}
      <ul className="cl-reg-checks">
        <li className={longEnough ? "ok" : password ? "fail" : ""}>
          <CheckIcon />
          At least 6 characters
        </li>
        <li className={matching ? "ok" : confirm ? "fail" : ""}>
          <CheckIcon />
          Passwords match
        </li>
      </ul>
    </div>
  );
}
