export default function RegisterBackground() {
  return (
    <div className="cl-reg-bg" aria-hidden="true">
      <div className="cl-reg-glow cl-reg-glow-a" />
      <div className="cl-reg-glow cl-reg-glow-b" />
      <div className="cl-reg-glow cl-reg-glow-c" />
      <div className="cl-reg-dots" />
      <div className="cl-reg-particles" />
      <svg className="cl-reg-waves" viewBox="0 0 1440 280" preserveAspectRatio="none">
        <path
          className="cl-reg-wave cl-reg-wave-a"
          d="M0 180 C 180 120, 320 240, 520 170 C 740 90, 900 230, 1120 150 C 1260 100, 1360 160, 1440 130 L 1440 280 L 0 280 Z"
        />
        <path
          className="cl-reg-wave cl-reg-wave-b"
          d="M0 210 C 220 150, 380 250, 560 190 C 760 120, 940 240, 1160 180 C 1280 150, 1380 190, 1440 170 L 1440 280 L 0 280 Z"
        />
        <path
          className="cl-reg-wave cl-reg-wave-c"
          d="M0 230 C 160 200, 340 260, 540 220 C 760 170, 980 250, 1200 210 C 1320 190, 1400 210, 1440 200 L 1440 280 L 0 280 Z"
        />
      </svg>
    </div>
  );
}
