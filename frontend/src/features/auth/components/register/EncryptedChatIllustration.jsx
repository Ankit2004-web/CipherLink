export default function EncryptedChatIllustration() {
  return (
    <div className="cl-reg-illust" aria-hidden="true">
      <span className="cl-reg-illust-glow" />
      <svg className="cl-reg-illust-svg" viewBox="0 0 360 280" fill="none">
        <defs>
          <linearGradient id="cl-reg-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--reg-illust-ring-a)" stopOpacity="0.95" />
            <stop offset="45%" stopColor="var(--reg-illust-ring-b)" stopOpacity="0.9" />
            <stop offset="100%" stopColor="var(--reg-illust-ring-c)" stopOpacity="0.75" />
          </linearGradient>
          <linearGradient id="cl-reg-glass" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--reg-illust-glass-a)" stopOpacity="var(--reg-illust-glass-a-opacity)" />
            <stop offset="100%" stopColor="var(--reg-illust-glass-b)" stopOpacity="var(--reg-illust-glass-b-opacity)" />
          </linearGradient>
          <linearGradient id="cl-reg-edge" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--reg-illust-edge-a)" />
            <stop offset="100%" stopColor="var(--reg-illust-edge-b)" />
          </linearGradient>
          <filter id="cl-reg-soft" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="6" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <ellipse
          className="cl-reg-orbit-svg"
          cx="180"
          cy="148"
          rx="118"
          ry="78"
          stroke="url(#cl-reg-ring)"
          strokeWidth="2.2"
          opacity="0.7"
        />
        <ellipse
          className="cl-reg-orbit-svg cl-reg-orbit-svg-b"
          cx="180"
          cy="148"
          rx="148"
          ry="96"
          stroke="url(#cl-reg-ring)"
          strokeWidth="1.2"
          opacity="0.35"
          strokeDasharray="6 10"
        />

        <g className="cl-reg-bubble-svg cl-reg-bubble-svg-back">
          <rect x="58" y="78" width="132" height="86" rx="22" fill="url(#cl-reg-glass)" stroke="url(#cl-reg-edge)" strokeWidth="1.6" />
          <rect x="74" y="96" width="72" height="8" rx="4" fill="var(--reg-illust-line)" opacity="0.55" />
          <rect x="74" y="114" width="52" height="8" rx="4" fill="var(--reg-illust-line)" opacity="0.32" />
        </g>

        <g className="cl-reg-bubble-svg cl-reg-bubble-svg-front" filter="url(#cl-reg-soft)">
          <rect x="148" y="112" width="154" height="102" rx="26" fill="url(#cl-reg-glass)" stroke="url(#cl-reg-edge)" strokeWidth="1.8" />
          <g transform="translate(197 132)">
            <rect
              x="8"
              y="22"
              width="48"
              height="38"
              rx="10"
              fill="var(--reg-illust-lock-fill)"
              stroke="var(--reg-illust-lock-stroke)"
              strokeWidth="1.6"
            />
            <path
              d="M18 22v-7a14 14 0 0 1 28 0v7"
              stroke="var(--reg-illust-lock-shackle)"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <circle cx="32" cy="40" r="4.2" fill="var(--reg-illust-lock-dot)" />
          </g>
        </g>
      </svg>
    </div>
  );
}
