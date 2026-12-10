async function request(url, options = {}) {
  const headers = { ...(options.headers || {}) };
  const isForm = typeof FormData !== "undefined" && options.body instanceof FormData;
  if (!isForm && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }
  const res = await fetch(url, {
    credentials: "include",
    ...options,
    headers,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  me: (options = {}) => request("/api/auth/me", options),
  login: (username, password) =>
    request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    }),
  register: (username, password, confirm) =>
    request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ username, password, confirm }),
    }),
  logout: () => request("/api/auth/logout", { method: "POST" }),
  googleConfig: () => request("/api/auth/google/config"),
  googleLogin: (credential) =>
    request("/api/auth/google", {
      method: "POST",
      body: JSON.stringify({ credential }),
    }),
  contacts: () => request("/api/contacts"),
  chats: (filter = "all") => request(`/api/chats?filter=${encodeURIComponent(filter)}`),
  messages: (contact, opts = {}) => {
    const params = new URLSearchParams();
    if (opts.markRead === false) params.set("mark_read", "0");
    if (opts.limit) params.set("limit", String(opts.limit));
    const qs = params.toString();
    return request(
      `/api/messages/${encodeURIComponent(contact)}${qs ? `?${qs}` : ""}`
    );
  },
  searchMessages: (contact, q) =>
    request(`/api/messages/${encodeURIComponent(contact)}/search?q=${encodeURIComponent(q)}`),
  send: (contact, text, extra = {}) =>
    request("/api/send", {
      method: "POST",
      body: JSON.stringify({ contact, text, ...extra }),
    }),
  react: (messageId, emoji) =>
    request(`/api/messages/${messageId}/react`, {
      method: "POST",
      body: JSON.stringify({ emoji }),
    }),
  star: (messageId) =>
    request(`/api/messages/${messageId}/star`, { method: "POST", body: "{}" }),
  deleteMessage: (messageId, scope = "me") =>
    request(`/api/messages/${messageId}/delete`, {
      method: "POST",
      body: JSON.stringify({ scope }),
    }),
  forward: (messageId, targets) =>
    request(`/api/messages/${messageId}/forward`, {
      method: "POST",
      body: JSON.stringify({ targets }),
    }),
  chatSettings: (contact, settings) =>
    request(`/api/chats/${encodeURIComponent(contact)}/settings`, {
      method: "POST",
      body: JSON.stringify(settings),
    }),
  typing: (contact) =>
    request(`/api/typing/${encodeURIComponent(contact)}`, { method: "POST", body: "{}" }),
  getTyping: (contact) => request(`/api/typing/${encodeURIComponent(contact)}`),
  block: (contact, blocked = true) =>
    request(`/api/block/${encodeURIComponent(contact)}`, {
      method: "POST",
      body: JSON.stringify({ blocked }),
    }),
  profile: (username) =>
    request(username ? `/api/profile?username=${encodeURIComponent(username)}` : "/api/profile"),
  updateProfile: (data) =>
    request("/api/profile", { method: "POST", body: JSON.stringify(data) }),
  uploadMedia: async (file, contact, groupId) => {
    const form = new FormData();
    form.append("file", file);
    if (contact) form.append("contact", contact);
    if (groupId) form.append("group_id", String(groupId));
    return request("/api/media", { method: "POST", body: form });
  },
  mediaUrl: (mediaId) => `/api/media/${mediaId}`,
  statuses: () => request("/api/status"),
  createStatus: (payload) =>
    request("/api/status", { method: "POST", body: JSON.stringify(payload) }),
  groups: () => request("/api/groups"),
  createGroup: (name, members, description = "") =>
    request("/api/groups", {
      method: "POST",
      body: JSON.stringify({ name, members, description }),
    }),
  setGroupAvatar: (groupId, avatarMediaId) =>
    request(`/api/groups/${groupId}/avatar`, {
      method: "POST",
      body: JSON.stringify({ avatar_media_id: avatarMediaId }),
    }),
  groupMessages: (groupId) => request(`/api/groups/${groupId}/messages`),
  groupSend: (groupId, text, extra = {}) =>
    request(`/api/groups/${groupId}/send`, {
      method: "POST",
      body: JSON.stringify({ text, ...extra }),
    }),
  startCall: (contact, media = "audio") =>
    request("/api/calls/start", {
      method: "POST",
      body: JSON.stringify({ contact, media }),
    }),
  signalCall: (callId, to, kind, payload = {}) =>
    request("/api/calls/signal", {
      method: "POST",
      body: JSON.stringify({ call_id: callId, to, kind, payload }),
    }),
  pollCalls: () => request("/api/calls/poll"),
  callHistory: () => request("/api/calls/history"),
  heartbeat: () => request("/api/presence/heartbeat", { method: "POST", body: "{}" }),
  presence: (contact) => request(`/api/presence/${encodeURIComponent(contact)}`),
  settings: () => request("/api/settings"),
  updateSettings: (data) =>
    request("/api/settings", { method: "POST", body: JSON.stringify(data) }),
  generateWallpaper: (prompt) =>
    request("/api/wallpapers/generate", {
      method: "POST",
      body: JSON.stringify({ prompt }),
    }),
  starred: () => request("/api/starred"),
  chatMedia: (contact) =>
    request(`/api/chats/${encodeURIComponent(contact)}/media`),
  galleryMedia: ({ contact, group_id, cursor, limit = 48 } = {}) => {
    const q = new URLSearchParams();
    if (contact) q.set("contact", contact);
    if (group_id) q.set("group_id", String(group_id));
    if (cursor) q.set("cursor", cursor);
    if (limit) q.set("limit", String(limit));
    const qs = q.toString();
    return request(`/api/gallery/media${qs ? `?${qs}` : ""}`);
  },
  galleryDocs: ({ contact, group_id, cursor, limit = 48 } = {}) => {
    const q = new URLSearchParams();
    if (contact) q.set("contact", contact);
    if (group_id) q.set("group_id", String(group_id));
    if (cursor) q.set("cursor", cursor);
    if (limit) q.set("limit", String(limit));
    const qs = q.toString();
    return request(`/api/gallery/docs${qs ? `?${qs}` : ""}`);
  },
  galleryLinks: ({ contact, group_id, cursor, limit = 40 } = {}) => {
    const q = new URLSearchParams();
    if (contact) q.set("contact", contact);
    if (group_id) q.set("group_id", String(group_id));
    if (cursor) q.set("cursor", cursor);
    if (limit) q.set("limit", String(limit));
    const qs = q.toString();
    return request(`/api/gallery/links${qs ? `?${qs}` : ""}`);
  },
  broadcast: (targets, text) =>
    request("/api/broadcast", {
      method: "POST",
      body: JSON.stringify({ targets, text }),
    }),
  addGroupMember: (groupId, username) =>
    request(`/api/groups/${groupId}/members`, {
      method: "POST",
      body: JSON.stringify({ username }),
    }),
  removeGroupMember: (groupId, username) =>
    request(`/api/groups/${groupId}/members`, {
      method: "DELETE",
      body: JSON.stringify({ username }),
    }),
  generateGroupNameSuggestions: (input, opts = {}) =>
    request("/api/ai/group-name-suggestions", {
      method: "POST",
      body: JSON.stringify({ input }),
      signal: opts.signal,
    }),
  generateGroupDescriptionSuggestions: (groupName, existingDescription = "", opts = {}) =>
    request("/api/ai/group-description-suggestions", {
      method: "POST",
      body: JSON.stringify({ groupName, existingDescription }),
      signal: opts.signal,
    }),
};
