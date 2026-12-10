import { HugeiconsIcon } from "@hugeicons/react";
import {
  BubbleChatIcon as HiBubbleChat,
  PhoneCallIcon as HiPhoneCall,
  Album02Icon as HiAlbum,
  Settings01Icon as HiSettings,
  Video01Icon as HiVideo,
} from "@hugeicons/core-free-icons";

export function UserIcon({ className = "icon" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 12a4.5 4.5 0 1 0-4.5-4.5A4.5 4.5 0 0 0 12 12Zm0 2.25c-3.6 0-6.75 1.8-6.75 4.05V20h13.5v-1.7c0-2.25-3.15-4.05-6.75-4.05Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function LockIcon({ className = "icon" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M7.5 10.5V8.25a4.5 4.5 0 0 1 9 0V10.5M6.75 10.5h10.5A1.75 1.75 0 0 1 19 12.25v6A1.75 1.75 0 0 1 17.25 20H6.75A1.75 1.75 0 0 1 5 18.25v-6a1.75 1.75 0 0 1 1.75-1.75Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function EyeIcon({ className = "icon" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <circle cx="12" cy="12" r="2.75" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

export function EyeOffIcon({ className = "icon" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M3 3l18 18M10.5 6.4A8.8 8.8 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a15.6 15.6 0 0 1-3.2 3.5M7 7.8A15 15 0 0 0 2.5 12S6 18.5 12 18.5a8.6 8.6 0 0 0 3.4-.7"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ShieldIcon({ className = "icon" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 3.5 19 6.5v5.2c0 4.3-2.9 7.5-7 8.8-4.1-1.3-7-4.5-7-8.8V6.5L12 3.5Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M9.5 12.2 11.2 14l3.5-3.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function ShieldLockIcon({ className = "icon" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 3.5 19 6.5v5.2c0 4.3-2.9 7.5-7 8.8-4.1-1.3-7-4.5-7-8.8V6.5L12 3.5Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M12 14.8a1.4 1.4 0 1 0 0-2.8 1.4 1.4 0 0 0 0 2.8Zm0-2.8V10.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function GoogleIcon({ className = "icon" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"/>
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
    </svg>
  );
}

export function MicrosoftIcon({ className = "icon" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="3" width="8.2" height="8.2" fill="#F25022" />
      <rect x="12.8" y="3" width="8.2" height="8.2" fill="#7FBA00" />
      <rect x="3" y="12.8" width="8.2" height="8.2" fill="#00A4EF" />
      <rect x="12.8" y="12.8" width="8.2" height="8.2" fill="#FFB900" />
    </svg>
  );
}

/* ── CipherLink rail icons via Hugeicons (stroke rounded) ── */

const ICO = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

function RailHugeIcon({ icon, className = "icon" }) {
  return (
    <HugeiconsIcon
      icon={icon}
      size={24}
      color="currentColor"
      strokeWidth={1.8}
      className={className}
    />
  );
}

export function ChatBubbleIcon({ className = "icon" }) {
  return <RailHugeIcon icon={HiBubbleChat} className={className} />;
}

export function PhoneIcon({ className = "icon" }) {
  return <RailHugeIcon icon={HiPhoneCall} className={className} />;
}

/** Status: center dot + three outer arcs (stories-style) */
export function StatusRingIcon({ className = "icon" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="2.4" fill="currentColor" />
      {/* Gaps at 12 / 4 / 8 o'clock — three ~100° arcs */}
      <path
        d="M13.48 3.63A8.5 8.5 0 0 0 19.99 14.91"
        stroke="currentColor"
        strokeWidth="2.15"
        strokeLinecap="round"
      />
      <path
        d="M18.51 17.47A8.5 8.5 0 0 0 5.49 17.47"
        stroke="currentColor"
        strokeWidth="2.15"
        strokeLinecap="round"
      />
      <path
        d="M4.01 14.91A8.5 8.5 0 0 0 10.52 3.63"
        stroke="currentColor"
        strokeWidth="2.15"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function MediaStackIcon({ className = "icon" }) {
  return <RailHugeIcon icon={HiAlbum} className={className} />;
}

export function SettingsGearIcon({ className = "icon" }) {
  return <RailHugeIcon icon={HiSettings} className={className} />;
}

export function NewChatIcon({ className = "icon" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M7.5 19.5 4 21l.8-3.5A8.5 8.5 0 1 1 12 20.5a8.4 8.4 0 0 1-4.5-1Z"
        {...ICO}
      />
      <path d="M12 9v6M9 12h6" {...ICO} />
    </svg>
  );
}

export function MoreVerticalIcon({ className = "icon" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="6" r="1.65" fill="currentColor" />
      <circle cx="12" cy="12" r="1.65" fill="currentColor" />
      <circle cx="12" cy="18" r="1.65" fill="currentColor" />
    </svg>
  );
}

export function VideoCallIcon({ className = "icon" }) {
  return <RailHugeIcon icon={HiVideo} className={className} />;
}

export function SearchIcon({ className = "icon" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="11" cy="11" r="6.5" {...ICO} />
      <path d="M16.5 16.5 21 21" {...ICO} />
    </svg>
  );
}

export function ListAddIcon({ className = "icon" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 7h10M4 12h10M4 17h6" {...ICO} />
      <path d="M16 14v6M13 17h6" {...ICO} />
    </svg>
  );
}

export function CaretDownIcon({ className = "icon" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M7 10l5 5 5-5" {...ICO} />
    </svg>
  );
}

export function PlusIcon({ className = "icon" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 5v14M5 12h14" {...ICO} />
    </svg>
  );
}

/** WhatsApp-style attachment / paperclip control. */
export function PaperclipIcon({ className = "icon" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M21.44 11.05l-8.49 8.49a5.5 5.5 0 0 1-7.78-7.78l8.49-8.49a3.5 3.5 0 0 1 4.95 4.95l-8.49 8.49a1.5 1.5 0 1 1-2.12-2.12l7.78-7.78"
        {...ICO}
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SmileIcon({ className = "icon" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="8.25" {...ICO} />
      <circle cx="9" cy="10.2" r="1.15" fill="currentColor" />
      <circle cx="15" cy="10.2" r="1.15" fill="currentColor" />
      <path d="M8.6 14.2c1 1.5 2.2 2.2 3.4 2.2s2.4-.7 3.4-2.2" {...ICO} />
    </svg>
  );
}

export function StickerIcon({ className = "icon" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M7.5 3.75h6.2c.4 0 .78.16 1.06.44l5.05 5.05c.28.28.44.66.44 1.06v7.95A2.75 2.75 0 0 1 17.5 20.25h-10A2.75 2.75 0 0 1 4.75 17.5v-11A2.75 2.75 0 0 1 7.5 3.75Z"
        {...ICO}
      />
      <path d="M13.25 3.9v4.35c0 .69.56 1.25 1.25 1.25h4.35" {...ICO} />
      <circle cx="9.2" cy="12.4" r="0.95" fill="currentColor" />
      <circle cx="14.3" cy="12.4" r="0.95" fill="currentColor" />
      <path d="M9.1 15.35c.85 1.1 1.85 1.6 2.9 1.6s2.05-.5 2.9-1.6" {...ICO} />
    </svg>
  );
}

export function SendPlaneIcon({ className = "icon" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M21 3 10.5 13.5" {...ICO} />
      <path d="M21 3 14.5 21l-4-7.5L3 9.5 21 3Z" {...ICO} />
    </svg>
  );
}

export function MicIcon({ className = "icon" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="9" y="3.5" width="6" height="11" rx="3" {...ICO} />
      <path d="M6.5 11.5a5.5 5.5 0 0 0 11 0M12 17v3.5M9.5 20.5h5" {...ICO} />
    </svg>
  );
}

export function UsersGroupIcon({ className = "icon" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="9" cy="8.5" r="3.2" {...ICO} />
      <path d="M3.5 18.5c.6-2.8 2.7-4.3 5.5-4.3s4.9 1.5 5.5 4.3" {...ICO} />
      <circle cx="16.5" cy="9" r="2.5" {...ICO} />
      <path d="M15.2 14.2c1.9.3 3.4 1.4 4.1 3.3" {...ICO} />
    </svg>
  );
}

export function MegaphoneIcon({ className = "icon" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4.5 14.5v-5L19 5.5v13L4.5 14.5Z" {...ICO} />
      <path d="M4.5 9.5v5c0 1.4 1.1 2.5 2.5 2.5h.8" {...ICO} />
      <path d="M10.5 16.8v2.4a1.6 1.6 0 0 0 2.6 1.3l1.1-.9" {...ICO} />
    </svg>
  );
}

export function StarOutlineIcon({ className = "icon" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 3.8 14.4 9l5.6.5-4.2 3.7 1.3 5.5L12 15.9 6.9 18.7l1.3-5.5L4 9.5 9.6 9 12 3.8Z"
        {...ICO}
      />
    </svg>
  );
}

export function LogoutIcon({ className = "icon" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M10 4.5H7.75A3.25 3.25 0 0 0 4.5 7.75v8.5A3.25 3.25 0 0 0 7.75 19.5H10"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M13.25 12H20M16.75 8.5 20.25 12l-3.5 3.5"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function KeyIcon({ className = "icon" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="8" cy="15" r="3.2" stroke="currentColor" strokeWidth="1.7" />
      <path
        d="M10.4 13.2 20 4.8m-3.2.4 2.8 2.8M16.2 7.4l1.6 1.6"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function UserPlusIcon({ className = "icon" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 12a3.6 3.6 0 1 0-3.6-3.6A3.6 3.6 0 0 0 12 12Zm6.2 1.1V15.5m0 0V17.9m0-2.4H16m2.2 0H20.6M4.6 18.4c0-2.2 2.7-4 7.4-4"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SunIcon({ className = "icon" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="3.4" stroke="currentColor" strokeWidth="1.7" />
      <path
        d="M12 3.6v1.7M12 18.7v1.7M4.8 12H3.1M20.9 12h-1.7M6.3 6.3l1.2 1.2M16.5 16.5l1.2 1.2M17.7 6.3l-1.2 1.2M7.5 16.5l-1.2 1.2"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function MoonIcon({ className = "icon" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M16.8 13.6A6.4 6.4 0 0 1 10.2 5.4 7 7 0 1 0 16.8 13.6Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CheckIcon({ className = "icon" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5.5 12.5 10 17l8.5-9.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

