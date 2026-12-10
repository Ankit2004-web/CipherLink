export const PREVIEW_USER = { username: "you", display_name: "You" };

const ASSET_BASE = String(import.meta.env.BASE_URL || "/").replace(/\/?$/, "/");
function assetUrl(path) {
  return `${ASSET_BASE}${String(path).replace(/^\//, "")}`;
}

const NOW = "2026-09-18T10:27:00";

export const PREVIEW_CHATS = [
  {
    kind: "dm",
    username: "alice",
    display_name: "Alice",
    unread: 2,
    last_preview: "Hey — how is the theme looking?",
    last_message_at: "2026-09-18T10:24:00",
    pinned: false,
    archived: false,
    muted: false,
    disappear_seconds: 0,
  },
  {
    kind: "dm",
    username: "bob",
    display_name: "Bob",
    unread: 0,
    last_preview: "Looks good on CipherLink.",
    last_message_at: "2026-09-18T10:25:00",
    pinned: true,
    archived: false,
    muted: false,
    disappear_seconds: 0,
  },
  {
    kind: "dm",
    username: "sarah",
    display_name: "Sarah",
    unread: 0,
    last_preview: "See you tomorrow",
    last_message_at: "2026-09-17T18:02:00",
    pinned: false,
    archived: false,
    muted: false,
    disappear_seconds: 0,
  },
  {
    kind: "group",
    username: "group:team",
    display_name: "Team",
    group_id: "team",
    unread: 0,
    last_preview: "Standup at 10",
    last_message_at: "2026-09-17T09:10:00",
    pinned: false,
    archived: false,
    muted: false,
    disappear_seconds: 0,
  },
  {
    kind: "dm",
    username: "john",
    display_name: "John",
    unread: 1,
    last_preview: "Sent the files",
    last_message_at: "2026-09-16T14:40:00",
    pinned: false,
    archived: false,
    muted: false,
    disappear_seconds: 0,
  },
];

export const PREVIEW_ACTIVE = {
  kind: "dm",
  username: "bob",
  display_name: "Bob",
  is_self: false,
};

export const PREVIEW_MESSAGES = {
  bob: [
    { id: 1, mine: false, sender: "bob", text: "Hey — how is the theme looking?", created_at: "2026-09-18T10:24:00", status: "read", msg_type: "text", deleted: false, starred: false, reactions: [] },
    { id: 2, mine: true, sender: "you", text: "Looks good on CipherLink.", created_at: "2026-09-18T10:25:00", status: "read", msg_type: "text", deleted: false, starred: false, reactions: [] },
    { id: 3, mine: false, sender: "bob", text: "Same design — new colors only.", created_at: "2026-09-18T10:26:00", status: "read", msg_type: "text", deleted: false, starred: false, reactions: [{ emoji: "👍" }] },
    { id: 4, mine: true, sender: "you", text: "Perfect! Let's apply it.", created_at: NOW, status: "read", msg_type: "text", deleted: false, starred: false, reactions: [] },
  ],
  alice: [
    { id: 11, mine: false, sender: "alice", text: "Hey — how is the theme looking?", created_at: "2026-09-18T10:24:00", status: "read", msg_type: "text", deleted: false, starred: false, reactions: [] },
    { id: 12, mine: false, sender: "alice", text: "Login and chat should match production.", created_at: "2026-09-18T10:24:20", status: "read", msg_type: "text", deleted: false, starred: false, reactions: [] },
  ],
  sarah: [
    { id: 21, mine: false, sender: "sarah", text: "See you tomorrow", created_at: "2026-09-17T18:02:00", status: "read", msg_type: "text", deleted: false, starred: false, reactions: [] },
    { id: 22, mine: true, sender: "you", text: "Sounds good — I'll bring the notes.", created_at: "2026-09-17T18:04:00", status: "read", msg_type: "text", deleted: false, starred: false, reactions: [] },
  ],
  john: [
    { id: 31, mine: false, sender: "john", text: "Sent the files", created_at: "2026-09-16T14:40:00", status: "read", msg_type: "text", deleted: false, starred: false, reactions: [] },
    { id: 32, mine: true, sender: "you", text: "Got them. Reviewing now.", created_at: "2026-09-16T14:42:00", status: "delivered", msg_type: "text", deleted: false, starred: true, reactions: [] },
  ],
  "group:team": [
    { id: 41, mine: false, sender: "alice", text: "Standup at 10", created_at: "2026-09-17T09:10:00", status: "read", msg_type: "text", deleted: false, starred: false, reactions: [] },
    { id: 42, mine: false, sender: "bob", text: "I'll take the theme update.", created_at: "2026-09-17T09:11:00", status: "read", msg_type: "text", deleted: false, starred: false, reactions: [] },
    { id: 43, mine: true, sender: "you", text: "Ship the palette after review.", created_at: "2026-09-17T09:12:00", status: "read", msg_type: "text", deleted: false, starred: false, reactions: [] },
  ],
};

export const PREVIEW_CONTACTS = PREVIEW_CHATS.filter((c) => c.kind === "dm").map((c, i) => ({
  id: i + 1,
  username: c.username,
  display_name: c.display_name,
}));

export const PREVIEW_CALLS = [
  { id: "c1", caller: "you", callee: "alice", started_at: "2026-09-18T09:14:00", status: "ended", media: "audio" },
  { id: "c2", caller: "bob", callee: "you", started_at: "2026-09-17T18:40:00", status: "reject", media: "video" },
  { id: "c3", caller: "sarah", callee: "you", started_at: "2026-09-16T14:03:00", status: "ended", media: "audio" },
  { id: "c4", caller: "you", callee: "john", started_at: "2026-09-15T11:22:00", status: "ended", media: "video" },
];

export const PREVIEW_STATUSES = [
  {
    user_id: "you",
    username: "you",
    display_name: "You",
    mine: true,
    items: [{ id: "s0", created_at: "2026-09-18T09:40:00", kind: "text", body: "Shipping the new palette today" }],
  },
  {
    user_id: "sarah",
    username: "sarah",
    display_name: "Sarah",
    mine: false,
    items: [{ id: "s1", created_at: "2026-09-18T10:15:00", kind: "text", body: "Coffee later?" }],
  },
  {
    user_id: "john",
    username: "john",
    display_name: "John",
    mine: false,
    items: [{ id: "s2", created_at: "2026-09-18T08:02:00", kind: "text", body: "On my way" }],
  },
  {
    user_id: "alice",
    username: "alice",
    display_name: "Alice",
    mine: false,
    items: [{ id: "s3", created_at: "2026-09-18T07:48:00", kind: "text", body: "Theme review in an hour" }],
  },
];

export const PREVIEW_PROFILE = {
  username: "you",
  display_name: "You",
  about: "Available · Encrypted profile",
  avatar_media_id: null,
};

export const PREVIEW_SETTINGS = {
  wallpaper: "default",
  show_last_seen: true,
  read_receipts: true,
};

export const PREVIEW_MEDIA = [
  {
    id: "m1",
    message_id: "m1",
    msg_type: "image",
    mime_type: "image/svg+xml",
    url: assetUrl("stickers/love/heart.svg"),
    chat_name: "Alice",
    created_at: "2026-09-18T10:20:00",
    filename: "heart.svg",
  },
  {
    id: "m2",
    message_id: "m2",
    msg_type: "image",
    mime_type: "image/svg+xml",
    url: assetUrl("stickers/celebration/tada.svg"),
    chat_name: "Bob",
    created_at: "2026-09-18T10:18:00",
    filename: "tada.svg",
  },
  {
    id: "m3",
    message_id: "m3",
    msg_type: "image",
    mime_type: "image/svg+xml",
    url: assetUrl("stickers/developer/lock.svg"),
    chat_name: "Team",
    created_at: "2026-09-17T09:12:00",
    filename: "lock.svg",
  },
  {
    id: "d1",
    kind: "doc",
    msg_type: "doc",
    mime_type: "application/pdf",
    filename: "cipherlink-brief.pdf",
    chat_name: "John",
    created_at: "2026-09-16T14:40:00",
    size: 248320,
  },
  {
    id: "l1",
    kind: "link",
    msg_type: "link",
    url: "https://cipherlink.local/theme",
    title: "Theme notes",
    chat_name: "Sarah",
    created_at: "2026-09-17T18:02:00",
  },
];

export const PREVIEW_CHAT_MEDIA = PREVIEW_MEDIA.filter((item) => item.msg_type === "image").map((item) => ({
  message_id: item.message_id,
  msg_type: "image",
  media_id: null,
  url: item.url,
  created_at: item.created_at,
}));

const SETTINGS_VIEWS = {
  settings: "general",
  "settings-appearance": "general-appearance",
  "settings-privacy": "privacy",
  "settings-chats": "chats",
  "settings-notifications": "notifications",
  "settings-storage": "storage",
  "settings-help": "help",
};

const SETTINGS_PAGE_FROM_VIEW = {
  general: "settings",
  "general-appearance": "settings-appearance",
  "general-language": "settings",
  "general-startup": "settings",
  privacy: "settings-privacy",
  "privacy-lastseen": "settings-privacy",
  "privacy-photo": "settings-privacy",
  chats: "settings-chats",
  "chats-wallpaper": "settings-chats",
  notifications: "settings-notifications",
  "notifications-sounds": "settings-notifications",
  storage: "settings-storage",
  help: "settings-help",
};

export function previewConfigForPage(page) {
  if (page === "calls") return { tab: "calls" };
  if (page === "status") return { tab: "status" };
  if (page === "profile") return { tab: "profile" };
  if (page === "media") return { tab: "chats", galleryOpen: true };
  if (page === "contact") return { tab: "chats", contactOpen: true };
  if (String(page).startsWith("settings")) {
    return { tab: "settings", settingsView: SETTINGS_VIEWS[page] || "general" };
  }
  return { tab: "chats" };
}

export function pageIdFromChatUi({ tab, galleryOpen, chatInfoOpen, settingsView }) {
  if (galleryOpen) return "media";
  if (chatInfoOpen) return "contact";
  if (tab === "chats") return "chat";
  if (tab === "calls") return "calls";
  if (tab === "status") return "status";
  if (tab === "settings") return SETTINGS_PAGE_FROM_VIEW[settingsView] || "settings";
  if (tab === "profile") return "profile";
  return "chat";
}

export function messagesForPreview(target) {
  if (!target) return [];
  const key = target.kind === "group" ? target.username : target.username;
  return PREVIEW_MESSAGES[key] || [];
}

export function createPreviewSandbox(page, onNavigate) {
  const config = previewConfigForPage(page);
  return {
    enabled: true,
    page,
    tab: config.tab,
    settingsView: config.settingsView || "general",
    galleryOpen: Boolean(config.galleryOpen),
    contactOpen: Boolean(config.contactOpen),
    user: PREVIEW_USER,
    chats: PREVIEW_CHATS,
    active: PREVIEW_ACTIVE,
    messages: PREVIEW_MESSAGES.bob,
    contacts: PREVIEW_CONTACTS,
    calls: PREVIEW_CALLS,
    statuses: PREVIEW_STATUSES,
    profile: PREVIEW_PROFILE,
    settings: PREVIEW_SETTINGS,
    media: PREVIEW_MEDIA,
    chatMedia: PREVIEW_CHAT_MEDIA,
    onNavigate,
    messagesFor: messagesForPreview,
  };
}
