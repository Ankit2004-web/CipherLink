const LABELS = {
  pending: "Sending",
  sent: "Sent",
  delivered: "Delivered",
  read: "Read",
};

function ClockIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <circle
        cx="8"
        cy="8"
        r="6.25"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M8 4.5V8l2.4 1.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CheckIcon({ double }) {
  return (
    <svg viewBox="0 0 16 11" width="16" height="11" aria-hidden="true">
      <path
        d="M1.1 5.8 3.7 8.4 9.8 1.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {double ? (
        <path
          d="M5.4 5.8 8 8.4 14.1 1.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : null}
    </svg>
  );
}

/**
 * Outgoing message delivery / read status indicator.
 * status: pending | sent | delivered | read
 */
export default function MessageStatus({ status, mine }) {
  if (!mine) return null;

  const normalized =
    status === "pending" || status === "sent" || status === "delivered" || status === "read"
      ? status
      : "sent";
  const label = LABELS[normalized];
  const read = normalized === "read";
  const pending = normalized === "pending";
  const double = normalized === "delivered" || normalized === "read";

  return (
    <span
      className={`cl-ticks${pending ? " pending" : ""}${read ? " read" : ""}`}
      title={label}
      aria-label={label}
      role="img"
    >
      {pending ? <ClockIcon /> : <CheckIcon double={double} />}
    </span>
  );
}
