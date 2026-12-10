import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/shared/api/client";
import "@/shared/styles/chat.css";
import "@/shared/styles/settings.css";
import "@/shared/styles/ai-theme-studio.css";
import "@/shared/styles/ai-theme-overrides.css";
import "@/shared/styles/light-theme.css";
import MessageBubble from "../components/MessageBubble";
import MessageMenu from "../components/MessageMenu";
import Composer from "../components/Composer";
import CreateGroupModal from "../components/CreateGroupModal";
import NewChatModal from "../components/NewChatModal";
import BroadcastModal from "../components/BroadcastModal";
import StarredMessagesModal from "../components/StarredMessagesModal";
import StatusPanel from "@/features/status/StatusPanel";
import CallsPanel from "@/features/calls/CallsPanel";
import CallOverlay from "@/features/calls/CallOverlay";
import SettingsPanel from "../components/SettingsPanel";
import ContactInfoPanel from "../components/ContactInfoPanel";
import MediaGalleryPanel from "../components/MediaGalleryPanel";
import ChatOverflowMenu from "../components/ChatOverflowMenu";
import ProfilePanel from "../components/ProfilePanel";
import { usePreviewSandbox } from "@/features/chat/components/ai-theme/preview/PreviewSandbox.jsx";
import { pageIdFromChatUi } from "@/features/chat/components/ai-theme/preview/previewFixtures.js";
import CipherLinkBrand from "@/shared/components/brand/CipherLinkBrand.jsx";
import { parseCustomWallpaperId, wallpaperCssClass } from "@/shared/wallpaper/wallpaperUtils.js";
import { asDisplayText, avatarHue, dayKey, formatClock, formatDayLabel, initials } from "../utils";
import { serializeStickerPayload, pushRecentSticker } from "../stickers";
import { measureAudioBlobDuration, serializeVoicePayload } from "../utils/voicePayload";
import {
  ChatBubbleIcon,
  PhoneIcon,
  StatusRingIcon,
  MediaStackIcon,
  SettingsGearIcon,
  NewChatIcon,
  MoreVerticalIcon,
  VideoCallIcon,
  SearchIcon,
  ListAddIcon,
  CaretDownIcon,
  UsersGroupIcon,
  MegaphoneIcon,
  StarOutlineIcon,
  UserIcon,
  LogoutIcon,
} from "@/shared/icons";

export default function ChatPage({ user, onLogout }) {
  const navigate = useNavigate();
  const preview = usePreviewSandbox();
  const isPreview = Boolean(preview?.enabled);
  const [tab, setTab] = useState(preview?.tab || "chats");
  const [galleryScope, setGalleryScope] = useState(null);
  const [galleryTab, setGalleryTab] = useState("media");
  const [galleryOpen, setGalleryOpen] = useState(Boolean(preview?.galleryOpen));
  const [chats, setChats] = useState(() => (preview?.enabled ? preview.chats || [] : []));
  const [filter, setFilter] = useState("all");
  const [active, setActive] = useState(() => (preview?.enabled ? preview.active || null : null)); // { kind, username, display_name, group_id }
  const [messages, setMessages] = useState(() => (preview?.enabled ? preview.messages || [] : []));
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [threadSearch, setThreadSearch] = useState("");
  const [searchHits, setSearchHits] = useState([]);
  const [sending, setSending] = useState(false);
  const groupCreatingRef = useRef(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [replyTo, setReplyTo] = useState(null);
  const [menu, setMenu] = useState(null);
  const [typing, setTyping] = useState(false);
  const [presence, setPresence] = useState(() => (preview?.enabled ? { online: true } : null));
  const [profile, setProfile] = useState(null); // peer profile modal
  const [settingsInitialView, setSettingsInitialView] = useState(preview?.settingsView || "general");
  const [myProfileMeta, setMyProfileMeta] = useState(() => (preview?.enabled ? preview.profile || null : null));
  const [forwardMsg, setForwardMsg] = useState(null);
  const [forwardTargets, setForwardTargets] = useState([]);
  const [groupOpen, setGroupOpen] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [groupDescription, setGroupDescription] = useState("");
  const [groupMembers, setGroupMembers] = useState([]);
  const [groupAvatarFile, setGroupAvatarFile] = useState(null);
  const [contacts, setContacts] = useState(() => (preview?.enabled ? preview.contacts || [] : []));
  const [call, setCall] = useState(null);
  const [chatMenuOpen, setChatMenuOpen] = useState(false);
  const [threadSearchOpen, setThreadSearchOpen] = useState(false);
  const [selectMode, setSelectMode] = useState(false);
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [broadcastOpen, setBroadcastOpen] = useState(false);
  const [broadcastText, setBroadcastText] = useState("");
  const [broadcastTargets, setBroadcastTargets] = useState([]);
  const [starred, setStarred] = useState([]);
  const [starredOpen, setStarredOpen] = useState(false);
  const [chatInfoOpen, setChatInfoOpen] = useState(Boolean(preview?.contactOpen));
  const [chatMedia, setChatMedia] = useState(() => (preview?.enabled ? preview.chatMedia || [] : []));
  const [wallpaper, setWallpaper] = useState(() => (preview?.enabled ? preview.settings?.wallpaper || "default" : "default"));
  const wallpaperClass = wallpaperCssClass(wallpaper);
  const customWallpaperId = parseCustomWallpaperId(wallpaper);
  const customWallpaperUrl = customWallpaperId != null ? api.mediaUrl(customWallpaperId) : null;
  const [addMemberName, setAddMemberName] = useState("");
  const [moreOpen, setMoreOpen] = useState(false);
  const threadRef = useRef(null);
  const typingTimer = useRef(null);
  const lastUnread = useRef({});
  /** Pending/optimistic outbound DMs keyed by contact username */
  const pendingByChat = useRef({});
  const flushBusy = useRef(false);
  const filterRef = useRef(filter);
  const chatsCacheRef = useRef({});
  /** Auto-follow latest only while the user is near the bottom. */
  const stickToBottomRef = useRef(true);
  /** After open/switch/send, force bottom once messages paint. */
  const forceBottomRef = useRef(false);
  const ignoreThreadScrollRef = useRef(false);
  const threadScrollSnapshotRef = useRef(null);
  const activeThreadKeyRef = useRef(null);
  const activeRef = useRef(active);
  const [listBusy, setListBusy] = useState(false);
  const previewPageRef = useRef(preview?.page);

  function threadKey(target) {
    if (!target) return null;
    return target.kind === "group" ? `group:${target.group_id}` : `dm:${target.username}`;
  }

  function chatPendingKey(target) {
    if (!target || target.kind === "group") return null;
    return target.username;
  }

  function sameMessageList(a, b) {
    if (a === b) return true;
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i += 1) {
      const x = a[i];
      const y = b[i];
      if (
        x.id !== y.id ||
        x.text !== y.text ||
        x.status !== y.status ||
        x.msg_type !== y.msg_type ||
        !!x.starred !== !!y.starred ||
        (x.reactions?.length || 0) !== (y.reactions?.length || 0) ||
        x.created_at !== y.created_at
      ) {
        return false;
      }
    }
    return true;
  }

  function sameChatList(a, b) {
    if (a === b) return true;
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i += 1) {
      const x = a[i];
      const y = b[i];
      if (
        x.username !== y.username ||
        x.group_id !== y.group_id ||
        x.unread !== y.unread ||
        x.last_preview !== y.last_preview ||
        x.last_message_at !== y.last_message_at ||
        !!x.pinned !== !!y.pinned ||
        !!x.archived !== !!y.archived ||
        !!x.muted !== !!y.muted ||
        Number(x.disappear_seconds || 0) !== Number(y.disappear_seconds || 0) ||
        x.display_name !== y.display_name
      ) {
        return false;
      }
    }
    return true;
  }

  function pageIsVisible() {
    return typeof document === "undefined" || document.visibilityState !== "hidden";
  }

  function isNearBottom(el, threshold = 100) {
    if (!el) return true;
    return el.scrollHeight - el.scrollTop - el.clientHeight <= threshold;
  }

  function scrollThreadToBottom({ releaseForce = false } = {}) {
    const el = threadRef.current;
    if (!el) return;
    ignoreThreadScrollRef.current = true;
    el.scrollTop = el.scrollHeight;
    // Second pass after layout/media can still grow the thread.
    requestAnimationFrame(() => {
      const node = threadRef.current;
      if (node && (stickToBottomRef.current || forceBottomRef.current)) {
        node.scrollTop = node.scrollHeight;
      }
      requestAnimationFrame(() => {
        const again = threadRef.current;
        if (again && (stickToBottomRef.current || forceBottomRef.current)) {
          again.scrollTop = again.scrollHeight;
        }
        if (releaseForce) forceBottomRef.current = false;
        ignoreThreadScrollRef.current = false;
      });
    });
  }

  function prepareThreadScrollForUpdate() {
    const el = threadRef.current;
    if (!el) return;
    if (forceBottomRef.current || stickToBottomRef.current) {
      threadScrollSnapshotRef.current = null;
      return;
    }
    threadScrollSnapshotRef.current = {
      top: el.scrollTop,
      height: el.scrollHeight,
    };
  }

  function applyThreadScrollAfterUpdate() {
    const el = threadRef.current;
    if (!el) return;

    if (forceBottomRef.current || stickToBottomRef.current) {
      stickToBottomRef.current = true;
      // Release force only after messages for this chat have been applied.
      scrollThreadToBottom({ releaseForce: true });
      threadScrollSnapshotRef.current = null;
      return;
    }

    const snap = threadScrollSnapshotRef.current;
    if (snap) {
      ignoreThreadScrollRef.current = true;
      el.scrollTop = snap.top + (el.scrollHeight - snap.height);
      threadScrollSnapshotRef.current = null;
      requestAnimationFrame(() => {
        ignoreThreadScrollRef.current = false;
      });
    }
  }

  function pinThreadToLatest() {
    forceBottomRef.current = true;
    stickToBottomRef.current = true;
    threadScrollSnapshotRef.current = null;
    scrollThreadToBottom({ releaseForce: false });
  }

  function onThreadScroll() {
    if (ignoreThreadScrollRef.current) return;
    const el = threadRef.current;
    if (!el) return;
    stickToBottomRef.current = isNearBottom(el);
  }

  function isNetworkFailure(err) {
    if (typeof navigator !== "undefined" && navigator.onLine === false) return true;
    const msg = String(err?.message || err || "").toLowerCase();
    return (
      msg.includes("failed to fetch") ||
      msg.includes("networkerror") ||
      msg.includes("network request failed") ||
      msg.includes("load failed")
    );
  }

  function mergeWithPending(target, serverMessages) {
    const key = chatPendingKey(target);
    if (!key) return serverMessages || [];
    const pending = pendingByChat.current[key] || [];
    if (!pending.length) return serverMessages || [];
    const server = serverMessages || [];
    // Drop pending entries that already landed on the server (matched by clientTag or id).
    const still = pending.filter((p) => {
      if (p._serverId && server.some((s) => s.id === p._serverId)) return false;
      if (
        server.some(
          (s) =>
            s.mine &&
            s.text === p.text &&
            s.msg_type === p.msg_type &&
            Math.abs(new Date(s.created_at) - new Date(p.created_at)) < 120000
        )
      ) {
        return false;
      }
      return true;
    });
    pendingByChat.current[key] = still;
    return [...server, ...still];
  }

  function enqueuePending(target, msg) {
    const key = chatPendingKey(target);
    if (!key) return;
    const list = pendingByChat.current[key] || [];
    pendingByChat.current[key] = [...list, msg];
  }

  function removePending(target, tempId) {
    const key = chatPendingKey(target);
    if (!key) return;
    pendingByChat.current[key] = (pendingByChat.current[key] || []).filter((m) => m.id !== tempId);
  }

  async function openStarred() {
    if (isPreview) {
      setStarred([]);
      setStarredOpen(true);
      setMoreOpen(false);
      return;
    }
    try {
      const d = await api.starred();
      setStarred(d.messages || []);
      setStarredOpen(true);
      setMoreOpen(false);
    } catch (e) {
      setError(e.message);
    }
  }

  function openGallery(scope = null, initialTab = "media") {
    setGalleryScope(scope);
    setGalleryTab(initialTab);
    setGalleryOpen(true);
    setMoreOpen(false);
    setChatInfoOpen(false);
  }

  function closeGallery() {
    setGalleryOpen(false);
    setGalleryScope(null);
  }

  async function loadChats(requestedFilter) {
    if (isPreview) {
      const list = preview.chats || [];
      setChats(list);
      setListBusy(false);
      return list;
    }
    const mode = requestedFilter || filterRef.current;
    const data = await api.chats(mode);
    const list = Array.isArray(data.chats) ? data.chats.filter(Boolean) : [];
    chatsCacheRef.current[mode] = list;
    // Ignore stale responses if the user already switched filters.
    if (filterRef.current !== mode) return list;
    setChats((prev) => (sameChatList(prev, list) ? prev : list));
    setListBusy(false);
    for (const c of list) {
      const key = c.username;
      const prev = lastUnread.current[key] || 0;
      // Never notify for self-chat (messages to yourself).
      if (
        !c.is_self &&
        c.unread > prev &&
        c.username !== active?.username
      ) {
        setToast(`New message from ${c.display_name || c.username}`);
        if (typeof Notification !== "undefined" && Notification.permission === "granted") {
          new Notification("CipherLink", { body: `${c.display_name}: ${c.last_preview || "New message"}` });
        }
      }
      lastUnread.current[key] = c.unread;
    }
    return list;
  }

  function invalidateChatsCache() {
    chatsCacheRef.current = {};
  }

  async function loadMessages(target, silent = false) {
    if (!target) return;
    if (isPreview) {
      setMessages(preview.messagesFor?.(target) || preview.messages || []);
      return;
    }
    const requestKey = threadKey(target);
    try {
      let next = [];
      if (target.kind === "group") {
        const data = await api.groupMessages(target.group_id);
        next = data.messages || [];
      } else {
        const data = await api.messages(target.username, { markRead: !silent });
        next = mergeWithPending(target, data.messages || []);
      }
      // Drop stale responses after a fast chat switch.
      if (threadKey(activeRef.current) !== requestKey) return;
      prepareThreadScrollForUpdate();
      setMessages((prev) => {
        if (sameMessageList(prev, next)) {
          // No DOM change — drop unused snapshot so it cannot skew a later update.
          threadScrollSnapshotRef.current = null;
          return prev;
        }
        return next;
      });
      if (!silent) setError("");
    } catch (err) {
      if (!silent && threadKey(activeRef.current) === requestKey) setError(err.message);
    }
  }

  async function flushPendingFor(target) {
    if (isPreview) return;
    const key = chatPendingKey(target);
    if (!key || flushBusy.current) return;
    const queue = [...(pendingByChat.current[key] || [])];
    if (!queue.length) return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) return;

    flushBusy.current = true;
    try {
      for (const item of queue) {
        if (!item._needsSend) continue;
        try {
          const result = await api.send(target.username, item.text, {
            reply_to_id: item.reply_to_id || null,
            msg_type: item.msg_type || "text",
            media_id: item.media_id || null,
          });
          removePending(target, item.id);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === item.id
                ? {
                    ...m,
                    id: result.id,
                    created_at: result.created_at || m.created_at,
                    status: result.status || "sent",
                    _needsSend: false,
                    _serverId: result.id,
                  }
                : m
            )
          );
        } catch (err) {
          if (!isNetworkFailure(err)) {
            removePending(target, item.id);
            setMessages((prev) => prev.filter((m) => m.id !== item.id));
            setError(err.message);
          }
          break;
        }
      }
      await loadMessages(target, true);
      await loadChats().catch(() => {});
    } finally {
      flushBusy.current = false;
    }
  }

  useEffect(() => {
    if (isPreview) {
      let list = preview.chats || [];
      if (filter === "favorites") list = list.filter((c) => c.pinned);
      if (filter === "archived") list = list.filter((c) => c.archived);
      if (filter === "unread") list = list.filter((c) => c.unread > 0);
      setChats(list);
      setListBusy(false);
      return undefined;
    }
    filterRef.current = filter;
    const cached = chatsCacheRef.current[filter];
    if (cached) {
      setChats(cached);
      setListBusy(false);
    } else {
      // Never keep showing the previous filter's chats while archived/etc loads.
      setChats([]);
      setListBusy(true);
    }
    let cancelled = false;
    loadChats(filter)
      .catch((err) => {
        if (!cancelled && filterRef.current === filter) setError(err.message);
      })
      .finally(() => {
        if (!cancelled && filterRef.current === filter) setListBusy(false);
      });
    return () => {
      cancelled = true;
    };
  }, [filter]);

  useEffect(() => {
    if (isPreview) {
      setContacts(preview.contacts || []);
      setMyProfileMeta(preview.profile || null);
      setPresence({ online: true, last_seen: null });
      setWallpaper(preview.settings?.wallpaper || "default");
      setChatMedia(preview.chatMedia || []);
      return undefined;
    }
    api.contacts().then((d) => setContacts(d.contacts || [])).catch(() => {});
    api.settings().then((d) => setWallpaper(d.settings?.wallpaper || "default")).catch(() => {});
    api.profile().then((d) => setMyProfileMeta(d.profile || null)).catch(() => {});
    try {
      const prefs = JSON.parse(localStorage.getItem("cipherlink-prefs") || "{}");
      const start = prefs.defaultChatScreen;
      if (start === "calls" || start === "status") setTab(start);
    } catch {
      /* ignore */
    }
    if (typeof Notification !== "undefined" && Notification.permission === "default") {
      Notification.requestPermission().catch(() => {});
    }
  }, []);

  useEffect(() => {
    if (isPreview) return undefined;
    const beat = setInterval(() => {
      if (pageIsVisible()) api.heartbeat().catch(() => {});
    }, 30000);
    api.heartbeat().catch(() => {});
    return () => clearInterval(beat);
  }, []);

  useEffect(() => {
    function onOnline() {
      if (active && active.kind !== "group") {
        flushPendingFor(active).catch(() => {});
      }
    }
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [active]);

  useEffect(() => {
    if (isPreview) return undefined;
    const t = setInterval(() => {
      if (pageIsVisible()) loadChats().catch(() => {});
    }, 8000);
    return () => clearInterval(t);
  }, [filter]);

  useEffect(() => {
    if (!active || tab !== "chats") return undefined;
    loadMessages(active);
    if (isPreview) return undefined;
    const timer = setInterval(() => {
      if (pageIsVisible()) loadMessages(active, true);
    }, 4000);
    return () => clearInterval(timer);
  }, [active, tab]);

  useEffect(() => {
    if (isPreview) {
      setPresence({ online: true, last_seen: null });
      setTyping(false);
      return undefined;
    }
    if (!active || active.kind === "group" || active.is_self) {
      setPresence(null);
      setTyping(false);
      return undefined;
    }
    let cancelled = false;
    async function tick() {
      if (!pageIsVisible() || cancelled) return;
      try {
        const d = await api.getTyping(active.username);
        if (!cancelled) setTyping((prev) => (prev === !!d.typing ? prev : !!d.typing));
      } catch {
        if (!cancelled) setTyping(false);
      }
      try {
        const p = await api.presence(active.username);
        if (!cancelled) {
          setPresence((prev) => {
            const next = p.presence || null;
            if (
              prev?.online === next?.online &&
              prev?.last_seen === next?.last_seen
            ) {
              return prev;
            }
            return next;
          });
        }
      } catch {
        if (!cancelled) setPresence(null);
      }
    }
    tick();
    const t = setInterval(tick, 5000);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, [active]);

  useEffect(() => {
    if (isPreview) return undefined;
    const poll = setInterval(async () => {
      if (!pageIsVisible()) return;
      try {
        const data = await api.pollCalls();
        for (const sig of data.signals || []) {
          if (sig.kind === "invite" && !call) {
            setCall({
              call_id: sig.call_id,
              peer: sig.payload?.from || "peer",
              media: sig.payload?.media || "audio",
              role: "callee",
            });
            setTab("calls");
          }
        }
      } catch {
        /* ignore */
      }
    }, 5000);
    return () => clearInterval(poll);
  }, [call]);

  // Resume polling immediately when the tab becomes visible again.
  useEffect(() => {
    if (isPreview) return undefined;
    function onVisibility() {
      if (!pageIsVisible()) return;
      loadChats().catch(() => {});
      if (active && tab === "chats") loadMessages(active, true).catch(() => {});
    }
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [active, tab]);

  useLayoutEffect(() => {
    const key = threadKey(active);
    if (!key) {
      activeThreadKeyRef.current = null;
      return;
    }
    if (activeThreadKeyRef.current !== key) {
      activeThreadKeyRef.current = key;
      forceBottomRef.current = true;
      stickToBottomRef.current = true;
      threadScrollSnapshotRef.current = null;
    }
  }, [active?.username, active?.group_id]);

  useLayoutEffect(() => {
    applyThreadScrollAfterUpdate();
  }, [messages]);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  // Keep pinned to latest when media/layout grows the thread after open/send.
  useEffect(() => {
    const el = threadRef.current;
    if (!el) return undefined;

    const keepBottomIfPinned = () => {
      if (!stickToBottomRef.current && !forceBottomRef.current) return;
      ignoreThreadScrollRef.current = true;
      el.scrollTop = el.scrollHeight;
      requestAnimationFrame(() => {
        ignoreThreadScrollRef.current = false;
      });
    };

    // Observe the scroll container only — child-per-node observers were too heavy.
    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(keepBottomIfPinned)
        : null;
    ro?.observe(el);
    el.addEventListener("load", keepBottomIfPinned, true);

    return () => {
      ro?.disconnect();
      el.removeEventListener("load", keepBottomIfPinned, true);
    };
  }, [active?.username, active?.group_id]);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (!isPreview) return;
    if (preview.tab && preview.tab !== tab) setTab(preview.tab);
    if (preview.settingsView) setSettingsInitialView(preview.settingsView);
    setGalleryOpen(Boolean(preview.galleryOpen));
    setChatInfoOpen(Boolean(preview.contactOpen));
  }, [isPreview, preview?.tab, preview?.settingsView, preview?.galleryOpen, preview?.contactOpen]);

  useEffect(() => {
    if (!isPreview || !preview?.onNavigate) return;
    if (preview.page !== previewPageRef.current) {
      previewPageRef.current = preview.page;
      return;
    }
    const next = pageIdFromChatUi({
      tab,
      galleryOpen,
      chatInfoOpen,
      settingsView: settingsInitialView,
    });
    if (!next || next === preview.page) return;
    previewPageRef.current = next;
    preview.onNavigate(next);
  }, [isPreview, tab, galleryOpen, chatInfoOpen, settingsInitialView, preview]);

  const safeChats = useMemo(
    () => (Array.isArray(chats) ? chats.filter((c) => c && (c.username || c.group_id)) : []),
    [chats]
  );

  const filteredChats = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return safeChats;
    return safeChats.filter(
      (c) =>
        String(c.display_name || "").toLowerCase().includes(q) ||
        String(c.username || "").toLowerCase().includes(q) ||
        String(c.last_preview || "").toLowerCase().includes(q) ||
        (c.is_self && ("you".includes(q) || "message yourself".includes(q)))
    );
  }, [safeChats, query]);

  const totalUnread = useMemo(
    () => safeChats.reduce((sum, c) => sum + (Number(c.unread) || 0), 0),
    [safeChats]
  );

  const activeChatMeta = useMemo(() => {
    if (!active) return null;
    return safeChats.find((c) => c.username === active.username) || null;
  }, [safeChats, active]);

  async function handleLogout() {
    if (isPreview) {
      setToast("Preview only — logout is mocked.");
      return;
    }
    try {
      await api.logout();
    } catch {
      /* Still clear local auth even if the request fails */
    }
    onLogout();
    navigate("/login", { replace: true });
  }

  async function openOwnProfile() {
    setProfile(null);
    setTab("profile");
    setSidebarOpen(false);
    setMoreOpen(false);
  }

  async function openProfile(username) {
    if (!username || username === user.username) {
      await openOwnProfile();
      return;
    }
    if (isPreview) {
      setToast("Preview only — contact profiles are mocked.");
      return;
    }
    try {
      const data = await api.profile(username);
      setProfile(data.profile);
    } catch (err) {
      setError(err.message);
    }
  }

  function navigateFromProfile(settingsView) {
    const mapped =
      settingsView === "account"
        ? "privacy"
        : settingsView === "chats-theme"
          ? "general-appearance"
          : settingsView === "help-app"
            ? "help"
            : settingsView || "general";
    setSettingsInitialView(mapped);
    setTab("settings");
  }

  function selectChat(chat) {
    forceBottomRef.current = true;
    stickToBottomRef.current = true;
    threadScrollSnapshotRef.current = null;
    // Clear previous thread so scrollTop is not inherited mid-conversation.
    setMessages([]);
    setActive({
      kind: chat.kind || "dm",
      username: chat.username,
      display_name: chat.display_name,
      group_id: chat.group_id,
      about: chat.about,
      is_self: !!chat.is_self || chat.username === user.username,
    });
    setReplyTo(null);
    setThreadSearch("");
    setSearchHits([]);
    setSidebarOpen(false);
    setChatMenuOpen(false);
    setTab("chats");
  }

  useEffect(() => {
    if (isPreview) return undefined;
    const url = new URL(window.location.href);
    const raw = String(url.searchParams.get("contact") || "").trim();
    if (!raw) return undefined;
    url.searchParams.delete("contact");
    const next = `${url.pathname}${url.search}${url.hash}`;
    window.history.replaceState(null, "", next);
    if (raw.toLowerCase() === String(user?.username || "").toLowerCase()) {
      setToast("That's your own QR code.");
      return undefined;
    }
    selectChat({
      kind: "dm",
      username: raw,
      display_name: raw,
    });
    return undefined;
    // Open a scanned contact once when landing on /chat?contact=
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSend(e) {
    e.preventDefault();
    if (!active || !text.trim() || sending) return;
    if (isPreview) {
      const body = text.trim();
      setText("");
      setReplyTo(null);
      setMessages((prev) => [
        ...prev,
        {
          id: `preview-${Date.now()}`,
          mine: true,
          text: body,
          created_at: new Date().toISOString(),
          status: "sent",
          msg_type: "text",
          deleted: false,
          starred: false,
          reactions: [],
        },
      ]);
      return;
    }
    pinThreadToLatest();
    const body = text.trim();
    const reply = replyTo;
    setSending(true);
    setText("");
    setReplyTo(null);

    // Groups keep prior behavior (no receipt model).
    if (active.kind === "group") {
      try {
        await api.groupSend(active.group_id, body, {
          reply_to_id: reply?.id || null,
        });
        await loadMessages(active);
        await loadChats();
      } catch (err) {
        setText(body);
        setReplyTo(reply);
        setError(err.message);
      } finally {
        setSending(false);
      }
      return;
    }

    const tempId = `pending-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const optimistic = {
      id: tempId,
      sender: user.username,
      text: body,
      created_at: new Date().toISOString(),
      mine: true,
      reply_to_id: reply?.id || null,
      reply_preview: reply?.text ? String(reply.text).slice(0, 120) : null,
      msg_type: "text",
      status: "pending",
      starred: false,
      reactions: [],
      deleted: false,
      _needsSend: true,
    };
    enqueuePending(active, optimistic);
    setMessages((prev) => [...prev, optimistic]);

    const offline = typeof navigator !== "undefined" && navigator.onLine === false;
    if (offline) {
      setSending(false);
      return;
    }

    try {
      const result = await api.send(active.username, body, {
        reply_to_id: reply?.id || null,
      });
      removePending(active, tempId);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === tempId
            ? {
                ...m,
                id: result.id,
                created_at: result.created_at || m.created_at,
                status: result.status || "sent",
                _needsSend: false,
                _serverId: result.id,
              }
            : m
        )
      );
      await loadMessages(active, true);
      await loadChats();
    } catch (err) {
      if (isNetworkFailure(err)) {
        // Keep pending + clock until connectivity returns.
      } else {
        removePending(active, tempId);
        setMessages((prev) => prev.filter((m) => m.id !== tempId));
        setText(body);
        setReplyTo(reply);
        setError(err.message);
      }
    } finally {
      setSending(false);
    }
  }

  async function handleAttach(file, msgType, textOverride = null) {
    if (isPreview) {
      setToast("Preview only — sending files is mocked.");
      return;
    }
    if (!active) return;
    pinThreadToLatest();
    setSending(true);
    try {
      const peer = active.kind === "group" ? null : active.username;
      const groupId = active.kind === "group" ? active.group_id : null;
      const { media } = await api.uploadMedia(file, peer, groupId);
      const body = textOverride != null ? textOverride : media.filename;
      if (active.kind === "group") {
        await api.groupSend(active.group_id, body, {
          msg_type: msgType,
          media_id: media.id,
        });
      } else {
        await api.send(active.username, body, {
          msg_type: msgType,
          media_id: media.id,
        });
      }
      await loadMessages(active);
      await loadChats();
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  async function handleVoice(blob) {
    if (!blob || !blob.size) return;
    const type = blob.type || "audio/webm";
    const ext = type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : "webm";
    const file = new File([blob], `voice-${Date.now()}.${ext}`, { type });
    const duration = await measureAudioBlobDuration(blob);
    const meta = serializeVoicePayload({ duration, name: "Voice message" });
    await handleAttach(file, "audio", meta);
  }

  async function handleSendSticker(sticker) {
    if (isPreview) {
      setToast("Preview only — sending stickers is mocked.");
      return;
    }
    if (!active || !sticker) return;
    pinThreadToLatest();
    const payload =
      typeof sticker === "string"
        ? sticker
        : serializeStickerPayload(sticker);
    if (sticker?.id) pushRecentSticker(sticker.id);
    setSending(true);
    try {
      if (active.kind === "group") {
        await api.groupSend(active.group_id, payload, {
          msg_type: "sticker",
          reply_to_id: replyTo?.id || null,
        });
      } else {
        await api.send(active.username, payload, {
          msg_type: "sticker",
          reply_to_id: replyTo?.id || null,
        });
      }
      setReplyTo(null);
      await loadMessages(active);
      await loadChats();
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  async function handleSendGif(url) {
    if (isPreview) {
      setToast("Preview only — sending GIFs is mocked.");
      return;
    }
    if (!active || !url) return;
    pinThreadToLatest();
    setSending(true);
    try {
      if (active.kind === "group") {
        await api.groupSend(active.group_id, url, {
          msg_type: "gif",
          reply_to_id: replyTo?.id || null,
        });
      } else {
        await api.send(active.username, url, {
          msg_type: "gif",
          reply_to_id: replyTo?.id || null,
        });
      }
      setReplyTo(null);
      await loadMessages(active);
      await loadChats();
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  function onTyping() {
    if (isPreview || !active || active.kind === "group") return;
    if (typingTimer.current) return;
    api.typing(active.username).catch(() => {});
    typingTimer.current = setTimeout(() => {
      typingTimer.current = null;
    }, 2000);
  }

  async function onMenuAction(action, emoji) {
    const msg = menu?.msg;
    setMenu(null);
    if (!msg) return;
    if (isPreview) {
      if (action === "reply") setReplyTo(msg);
      else if (action === "copy") {
        await navigator.clipboard.writeText(msg.text || "");
        setToast("Copied");
      } else {
        setToast("Preview only — message actions are mocked.");
      }
      return;
    }
    try {
      if (action === "react") {
        await api.react(msg.id, emoji);
      } else if (action === "reply") {
        setReplyTo(msg);
      } else if (action === "copy") {
        await navigator.clipboard.writeText(msg.text || "");
        setToast("Copied");
      } else if (action === "star") {
        await api.star(msg.id);
      } else if (action === "forward") {
        setForwardMsg(msg);
        setForwardTargets([]);
      } else if (action === "delete-me") {
        await api.deleteMessage(msg.id, "me");
      } else if (action === "delete-everyone") {
        await api.deleteMessage(msg.id, "everyone");
      }
      await loadMessages(active, true);
    } catch (err) {
      setError(err.message);
    }
  }

  async function applyChatSetting(settings) {
    if (!active || active.kind === "group") return;
    if (isPreview) {
      setToast("Preview only — chat settings are mocked.");
      return;
    }
    try {
      await api.chatSettings(active.username, settings);
      setChatMenuOpen(false);
      invalidateChatsCache();
      await loadChats();
      setToast("Chat updated");
    } catch (err) {
      setError(err.message);
    }
  }

  async function doSearch(q) {
    setThreadSearch(q);
    if (isPreview) {
      const needle = q.trim().toLowerCase();
      setSearchHits(
        needle.length < 2
          ? []
          : (preview.messagesFor?.(active) || []).filter((m) => String(m.text || "").toLowerCase().includes(needle))
      );
      return;
    }
    if (!active || active.kind === "group" || q.trim().length < 2) {
      setSearchHits([]);
      return;
    }
    try {
      const data = await api.searchMessages(active.username, q.trim());
      setSearchHits(data.results || []);
    } catch {
      setSearchHits([]);
    }
  }

  async function createGroup(e) {
    e.preventDefault();
    if (isPreview) {
      setToast("Preview only — creating groups is mocked.");
      return;
    }
    if (!groupName.trim() || groupMembers.length < 1 || groupCreatingRef.current) return;
    groupCreatingRef.current = true;
    try {
      const data = await api.createGroup(groupName, groupMembers, groupDescription);
      let group = data.group;
      if (groupAvatarFile && group?.id) {
        try {
          const uploaded = await api.uploadMedia(groupAvatarFile, null, group.id);
          const mediaId = uploaded?.media?.id || uploaded?.id;
          if (mediaId) {
            const updated = await api.setGroupAvatar(group.id, mediaId);
            group = updated.group || group;
          }
        } catch (avatarErr) {
          // Group still created; surface avatar failure without blocking.
          setError(avatarErr.message || "Group created, but photo upload failed.");
        }
      }
      setGroupOpen(false);
      setGroupName("");
      setGroupDescription("");
      setGroupMembers([]);
      setGroupAvatarFile(null);
      invalidateChatsCache();
      await loadChats();
      selectChat({
        kind: "group",
        username: `group:${group.id}`,
        display_name: group.name,
        group_id: group.id,
        about: group.description || undefined,
        avatar_media_id: group.avatar_media_id || null,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      groupCreatingRef.current = false;
    }
  }

  async function startCall(peer, media) {
    if (isPreview) {
      setToast("Preview only — calls are mocked.");
      return;
    }
    try {
      const data = await api.startCall(peer, media);
      setCall({
        call_id: data.call_id,
        peer: data.peer,
        media: data.media,
        role: "caller",
      });
    } catch (err) {
      setError(err.message);
    }
  }

  async function submitForward(e) {
    e.preventDefault();
    if (!forwardMsg || !forwardTargets.length) return;
    if (isPreview) {
      setForwardMsg(null);
      setToast("Preview only — forwarding is mocked.");
      return;
    }
    try {
      await api.forward(forwardMsg.id, forwardTargets);
      setForwardMsg(null);
      setToast(`Forwarded to ${forwardTargets.length} chat(s)`);
      await loadChats();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="cl-chat">
      <div className="cl-chat-bg" aria-hidden="true">
        <div className="cl-chat-grid" />
        <div className="cl-chat-glow a" />
        <div className="cl-chat-glow b" />
      </div>

      {toast ? <div className="cl-toast">{toast}</div> : null}
      {error ? (
        <div className="cl-toast error" onClick={() => setError("")}>
          {error}
        </div>
      ) : null}

      {sidebarOpen ? (
        <button type="button" className="cl-chat-scrim" aria-label="Close" onClick={() => setSidebarOpen(false)} />
      ) : null}

      <div className={`cl-chat-shell${sidebarOpen ? " sidebar-open" : ""}${active && tab === "chats" ? " has-thread" : ""}${tab === "profile" ? " profile-open" : ""}${tab === "settings" ? " settings-open" : ""}`}>
        <nav className="cl-rail" aria-label="App navigation">
          <div className="cl-rail-top">
            {/* 1 Chat */}
            <button
              type="button"
              className={tab === "chats" ? "active" : ""}
              data-tip="Chat"
              aria-label="Chat"
              onClick={() => { setTab("chats"); setFilter("all"); }}
            >
              <ChatBubbleIcon />
              {totalUnread > 0 ? <span className="cl-rail-badge">{totalUnread > 99 ? "99+" : totalUnread}</span> : null}
            </button>
            {/* 2 Call */}
            <button type="button" className={tab === "calls" ? "active" : ""} data-tip="Call" aria-label="Call" onClick={() => setTab("calls")}>
              <PhoneIcon />
            </button>
            {/* 3 Status */}
            <button type="button" className={tab === "status" ? "active" : ""} data-tip="Status" aria-label="Status" onClick={() => setTab("status")}>
              <StatusRingIcon />
            </button>
          </div>
          <div className="cl-rail-bottom">
            {/* Media */}
            <button type="button" className={galleryOpen ? "active" : ""} data-tip="Media" aria-label="Media" onClick={() => openGallery(null, "media")}>
              <MediaStackIcon />
            </button>
            {/* Settings */}
            <button type="button" className={tab === "settings" ? "active" : ""} data-tip="Settings" aria-label="Settings" onClick={() => { setSettingsInitialView("general"); setTab("settings"); }}>
              <SettingsGearIcon />
            </button>
            {/* Profile */}
            <button
              type="button"
              className={`cl-rail-avatar${tab === "profile" ? " active" : ""}`}
              data-tip="Profile"
              aria-label="Profile"
              onClick={() => openProfile()}
            >
              {myProfileMeta?.avatar_media_id ? (
                <img src={api.mediaUrl(myProfileMeta.avatar_media_id)} alt="" />
              ) : (
                <span style={{ background: `hsl(${avatarHue(user.username)} 55% 42%)` }}>
                  {initials(myProfileMeta?.display_name || user.username)}
                </span>
              )}
            </button>
          </div>
        </nav>

        {tab === "profile" ? (
          <ProfilePanel
            user={user}
            onClose={() => setTab("chats")}
            onLogout={handleLogout}
            onToast={setToast}
            onNavigateSettings={navigateFromProfile}
            onProfileSaved={(p) => setMyProfileMeta(p)}
          />
        ) : null}

        {tab === "settings" ? (
          <SettingsPanel
            previewOnly={isPreview}
            initialView={settingsInitialView}
            onViewChange={(view) => {
              if (isPreview) setSettingsInitialView(view);
            }}
            onClose={() => {
              setSettingsInitialView("general");
              setTab("chats");
            }}
            onSaved={(s) => setWallpaper(s.wallpaper || "default")}
            onLogout={handleLogout}
          />
        ) : null}

        <aside className="cl-pane" aria-label="Chat list">
          {tab !== "settings" && tab !== "calls" && tab !== "status" ? (
          <div className="cl-pane-header">
            <h1 className="cl-pane-brand" aria-label="CipherLink">
              <CipherLinkBrand size={34} />
            </h1>
            <div className="cl-pane-actions">
              <button type="button" className="cl-icon-btn" title="New chat" onClick={() => setNewChatOpen(true)} aria-label="New chat">
                <NewChatIcon />
              </button>
              <div className="cl-more-wrap">
                <button
                  type="button"
                  className={`cl-icon-btn${moreOpen ? " active" : ""}`}
                  title="Menu"
                  aria-expanded={moreOpen}
                  onClick={() => setMoreOpen((v) => !v)}
                >
                  <MoreVerticalIcon />
                </button>
                {moreOpen ? (
                  <>
                    <button type="button" className="cl-menu-scrim soft" aria-label="Close menu" onClick={() => setMoreOpen(false)} />
                    <div className="cl-more-menu" role="menu" aria-label="More options">
                      <div className="cl-more-section">
                        <button type="button" role="menuitem" onClick={() => { setNewChatOpen(true); setMoreOpen(false); }}>
                          <span className="cl-more-ico" aria-hidden="true"><NewChatIcon /></span>
                          <span className="cl-more-copy">
                            <strong>New chat</strong>
                            <em>Start a private conversation</em>
                          </span>
                        </button>
                        <button type="button" role="menuitem" onClick={() => { setGroupOpen(true); setMoreOpen(false); }}>
                          <span className="cl-more-ico" aria-hidden="true"><UsersGroupIcon /></span>
                          <span className="cl-more-copy">
                            <strong>New group</strong>
                            <em>Create a group chat</em>
                          </span>
                        </button>
                        <button type="button" role="menuitem" onClick={() => { setBroadcastOpen(true); setMoreOpen(false); }}>
                          <span className="cl-more-ico" aria-hidden="true"><MegaphoneIcon /></span>
                          <span className="cl-more-copy">
                            <strong>Broadcast</strong>
                            <em>Send a message to multiple people</em>
                          </span>
                        </button>
                      </div>

                      <div className="cl-more-sep" role="separator" />

                      <div className="cl-more-section">
                        <button type="button" role="menuitem" onClick={openStarred}>
                          <span className="cl-more-ico" aria-hidden="true"><StarOutlineIcon /></span>
                          <span className="cl-more-copy">
                            <strong>Starred messages</strong>
                            <em>View your starred messages</em>
                          </span>
                        </button>
                      </div>

                      <div className="cl-more-sep" role="separator" />

                      <div className="cl-more-section">
                        <button type="button" role="menuitem" onClick={() => { setSettingsInitialView("general"); setTab("settings"); setMoreOpen(false); }}>
                          <span className="cl-more-ico" aria-hidden="true"><SettingsGearIcon /></span>
                          <span className="cl-more-copy">
                            <strong>Settings</strong>
                            <em>Customize your experience</em>
                          </span>
                        </button>
                        <button type="button" role="menuitem" onClick={() => { openProfile(); setMoreOpen(false); }}>
                          <span className="cl-more-ico" aria-hidden="true"><UserIcon /></span>
                          <span className="cl-more-copy">
                            <strong>Profile</strong>
                            <em>View and edit your profile</em>
                          </span>
                        </button>
                      </div>

                      <div className="cl-more-sep" role="separator" />

                      <div className="cl-more-section">
                        <button type="button" role="menuitem" className="danger" onClick={() => { setMoreOpen(false); handleLogout(); }}>
                          <span className="cl-more-ico" aria-hidden="true"><LogoutIcon /></span>
                          <span className="cl-more-copy">
                            <strong>Log out</strong>
                            <em>Sign out from your account</em>
                          </span>
                        </button>
                      </div>
                    </div>
                  </>
                ) : null}
              </div>
            </div>
          </div>
          ) : null}

          {tab === "status" ? <StatusPanel user={user} /> : null}
          {tab === "calls" ? <CallsPanel user={user} onCall={startCall} /> : null}

          {tab === "chats" ? (
            <>
              <div className="cl-search-row">
                <label className="cl-search" htmlFor="contact-search">
                  <SearchIcon />
                  <input
                    id="contact-search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search or start a new chat"
                  />
                </label>
              </div>

              <div className="cl-filter-tabs">
                <button
                  type="button"
                  className={filter === "all" ? "active" : ""}
                  onClick={() => setFilter("all")}
                >
                  All
                </button>
                <button
                  type="button"
                  className={filter === "favorites" ? "active" : ""}
                  onClick={() => setFilter("favorites")}
                >
                  Favorites
                </button>
                <button
                  type="button"
                  className={`cl-filter-add${filter === "unread" ? " active" : ""}`}
                  title="Unread chats"
                  aria-label="Unread chats"
                  onClick={() => setFilter(filter === "unread" ? "all" : "unread")}
                >
                  +
                </button>
              </div>

              {filter !== "archived" ? (
                <button type="button" className="cl-archived-row" onClick={() => setFilter("archived")}>
                  <span className="cl-archived-ico" aria-hidden="true">
                    <svg viewBox="0 0 24 24"><path d="M4.5 7.5h15v11a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4.5 18.5v-11Z" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M3.5 7.5h17l-1.2-2.5H4.7L3.5 7.5Z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /><path d="M10 12h4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
                  </span>
                  <strong>Archived</strong>
                </button>
              ) : null}

              <div className="cl-contact-list cl-stagger">
                {!listBusy && !filteredChats.length ? (
                  <p className="cl-empty-hint">
                    {filter === "archived"
                      ? "No archived chats."
                      : "No chats yet. Use + to start a new chat, or message alice / bob."}
                  </p>
                ) : null}
                {filteredChats.map((c) => (
                  <button
                    key={`${c.kind}-${c.username}`}
                    type="button"
                    className={`cl-contact${active?.username === c.username ? " active" : ""}`}
                    onClick={() => selectChat(c)}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      if (c.kind === "group") return;
                      setActive({
                        kind: "dm",
                        username: c.username,
                        display_name: c.display_name,
                        is_self: !!c.is_self,
                      });
                      setChatMenuOpen(true);
                    }}
                  >
                    <span
                      className={`cl-avatar${c.kind === "group" ? " group" : ""}${c.is_self ? " self" : ""}`}
                      style={
                        c.avatar_media_id
                          ? undefined
                          : { background: `hsl(${avatarHue(c.username)} 55% 42%)` }
                      }
                    >
                      {c.avatar_media_id ? (
                        <img src={api.mediaUrl(c.avatar_media_id)} alt="" />
                      ) : c.kind === "group" ? (
                        "G"
                      ) : (
                        initials(asDisplayText(c.display_name || c.username, "?"))
                      )}
                    </span>
                    <span className="cl-contact-meta">
                      <span className="cl-contact-top">
                        <strong>
                          {asDisplayText(c.display_name || c.username, "Chat")}
                          {c.is_self ? (
                            <span className="cl-you-badge" title="Message yourself">
                              {" "}
                              (You)
                            </span>
                          ) : null}
                          {c.muted ? " 🔇" : ""}
                        </strong>
                        <time>{c.last_message_at ? formatClock(c.last_message_at) : ""}</time>
                      </span>
                      <span className="cl-contact-bottom">
                        <em>{asDisplayText(c.last_preview || c.about, "No messages yet")}</em>
                        {c.unread > 0 ? <b className="cl-unread">{c.unread}</b> : null}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </>
          ) : null}
        </aside>

        <main className="cl-main">
          {tab !== "chats" || !active ? (
            <div className="cl-empty" role="status">
              <div className="cl-empty-stage" aria-hidden="true">
                <span className="cl-empty-bg b1" />
                <span className="cl-empty-bg b2" />
                <span className="cl-empty-bg b3" />

                <span className="cl-empty-orb o1" />
                <span className="cl-empty-orb o2" />
                <span className="cl-empty-orb o3" />
                <span className="cl-empty-orb o4" />

                <span className="cl-empty-spark s1" />
                <span className="cl-empty-spark s2" />
                <span className="cl-empty-spark s3" />

                <svg className="cl-empty-curves" viewBox="0 0 320 220" fill="none">
                  <path
                    className="c1"
                    d="M28 150c28-62 72-96 148-108"
                    stroke="currentColor"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                  />
                  <path
                    className="c2"
                    d="M292 148c-30-58-74-92-148-104"
                    stroke="currentColor"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                  />
                  <path
                    className="c3"
                    d="M56 178c36-28 78-40 122-36"
                    stroke="currentColor"
                    strokeWidth="1"
                    strokeLinecap="round"
                    opacity="0.55"
                  />
                </svg>

                <p className="cl-empty-quote left">
                  Safe
                  <br />
                  Conversations
                  <br />
                  Happier You ♡
                </p>
                <p className="cl-empty-quote right">
                  Privacy
                  <br />
                  today
                  <br />
                  Brighter
                  <br />
                  tomorrows ♡
                </p>

                <div className="cl-empty-art">
                  <div className="cl-empty-aura" />
                  <div className="cl-ring r1" />
                  <div className="cl-ring r2" />
                  <div className="cl-ring r3" />
                  <div className="cl-empty-icon">
                    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
                      <path
                        d="M24 6.5c6.2 1.8 10.8 3.2 14 4.1v11.6c0 8.6-5.4 15.8-14 19.3-8.6-3.5-14-10.7-14-19.3V10.6c3.2-.9 7.8-2.3 14-4.1Z"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinejoin="round"
                      />
                      <rect x="18.5" y="20" width="11" height="9.5" rx="2" stroke="currentColor" strokeWidth="2" />
                      <path
                        d="M21 20v-2.2a3 3 0 0 1 6 0V20"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                    </svg>
                  </div>
                </div>
              </div>

              <h1>
                <span className="cl-empty-line1">Your messages,</span>
                <span className="cl-empty-line2">private by design</span>
              </h1>
              <p>Select a conversation from the sidebar or start a new chat.</p>
              <p
                className="cl-empty-lock"
                title="Messages are protected with AES-256-GCM and RSA-OAEP"
              >
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <rect x="3.5" y="7" width="9" height="7" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
                  <path
                    d="M5.5 7V5.2a2.5 2.5 0 0 1 5 0V7"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                  />
                </svg>
                End-to-end encrypted
              </p>
            </div>
          ) : (
            <>
              <header className="cl-thread-header">
                <button
                  type="button"
                  className="cl-mobile-menu"
                  aria-label="Back to chats"
                  onClick={() => {
                    setActive(null);
                    setSidebarOpen(false);
                  }}
                >
                  ←
                </button>
                <button
                  type="button"
                  className="cl-thread-user"
                  onClick={async () => {
                    if (active.kind === "group") {
                      setChatInfoOpen(true);
                      return;
                    }
                    if (isPreview) {
                      setChatMedia(preview.chatMedia || []);
                      setChatInfoOpen(true);
                      return;
                    }
                    try {
                      const d = await api.chatMedia(active.username);
                      setChatMedia(d.media || []);
                    } catch {
                      setChatMedia([]);
                    }
                    setChatInfoOpen(true);
                  }}
                >
                  <span
                    className="cl-avatar cl-thread-avatar"
                    style={
                      active.avatar_media_id
                        ? undefined
                        : { background: `hsl(${avatarHue(active.username)} 55% 42%)` }
                    }
                  >
                    {active.avatar_media_id ? (
                      <img src={api.mediaUrl(active.avatar_media_id)} alt="" />
                    ) : active.kind === "group" ? (
                      "G"
                    ) : (
                      initials(active.display_name || active.username)
                    )}
                  </span>
                  <div className="cl-thread-identity">
                    <div className="cl-thread-name-row">
                      <strong>
                        {active.display_name || active.username}
                        {active.is_self ? (
                          <span className="cl-you-badge"> (You)</span>
                        ) : null}
                      </strong>
                    </div>
                    <span className="cl-thread-status">
                      {active.is_self
                        ? "You"
                        : typing
                          ? "typing…"
                          : active.kind === "group"
                            ? "Community · tap for info"
                            : presence?.online
                              ? "online"
                              : presence?.last_seen
                                ? `last seen ${formatClock(presence.last_seen)}`
                                : presence?.last_seen_hidden
                                  ? "last seen hidden"
                                  : "Encrypted chat"}
                    </span>
                  </div>
                </button>
                <div className="cl-thread-actions">
                  <button
                    type="button"
                    className="cl-add-list-btn"
                    title="Add to list"
                    onClick={() => setToast("Lists coming soon")}
                  >
                    <ListAddIcon />
                    <span>Add to list</span>
                    <CaretDownIcon className="cl-caret" />
                  </button>
                  {active.kind !== "group" && !active.is_self ? (
                    <>
                      <button
                        type="button"
                        className="cl-icon-btn"
                        title="Video call"
                        onClick={() => startCall(active.username, "video")}
                        aria-label="Video call"
                      >
                        <VideoCallIcon />
                      </button>
                      <button
                        type="button"
                        className="cl-icon-btn"
                        title="Voice call"
                        onClick={() => startCall(active.username, "audio")}
                        aria-label="Voice call"
                      >
                        <PhoneIcon />
                      </button>
                    </>
                  ) : null}
                  <button
                    type="button"
                    className="cl-icon-btn"
                    title="Search chat"
                    onClick={() => {
                      setChatMenuOpen(false);
                      setThreadSearchOpen((v) => !v);
                    }}
                    aria-label="Search"
                  >
                    <SearchIcon />
                  </button>
                  <button
                    type="button"
                    className={`cl-icon-btn${chatMenuOpen ? " active" : ""}`}
                    title="More"
                    onClick={() => {
                      setThreadSearchOpen(false);
                      setChatMenuOpen((v) => !v);
                    }}
                    aria-label="More"
                  >
                    <MoreVerticalIcon />
                  </button>
                </div>

                {chatMenuOpen && active.kind !== "group" ? (
                  <ChatOverflowMenu
                    muted={!!activeChatMeta?.muted}
                    isSelf={!!active.is_self}
                    onClose={() => setChatMenuOpen(false)}
                    onContactInfo={async () => {
                      setChatMenuOpen(false);
                      if (isPreview) {
                        setChatMedia(preview.chatMedia || []);
                        setChatInfoOpen(true);
                        return;
                      }
                      try {
                        const d = await api.chatMedia(active.username);
                        setChatMedia(d.media || []);
                      } catch {
                        setChatMedia([]);
                      }
                      setChatInfoOpen(true);
                    }}
                    onSearch={() => {
                      setChatMenuOpen(false);
                      setThreadSearchOpen(true);
                    }}
                    onSelectMessages={() => {
                      setChatMenuOpen(false);
                      setSelectMode(true);
                      setToast("Select messages — tap a message to choose it");
                    }}
                    onMute={() => {
                      applyChatSetting({ muted: !activeChatMeta?.muted });
                      setChatMenuOpen(false);
                    }}
                    onDisappear={() => {
                      const next = activeChatMeta?.disappear_seconds ? 0 : 86400;
                      applyChatSetting({ disappear_seconds: next });
                      setChatMenuOpen(false);
                      setToast(next ? "Disappearing messages: 24h" : "Disappearing messages: Off");
                    }}
                    onFavorite={() => {
                      applyChatSetting({ pinned: true });
                      setChatMenuOpen(false);
                    }}
                    onAddToList={() => {
                      setChatMenuOpen(false);
                      setToast("Lists coming soon");
                    }}
                    onCloseChat={() => {
                      setChatMenuOpen(false);
                      setActive(null);
                      setSelectMode(false);
                    }}
                    onSendCallLink={() => {
                      setChatMenuOpen(false);
                      setToast("Call link copied to clipboard");
                      navigator.clipboard?.writeText?.(
                        `${window.location.origin}/call/${active.username}`
                      ).catch(() => {});
                    }}
                    onGroupCall={() => {
                      setChatMenuOpen(false);
                      startCall(active.username, "video");
                    }}
                    onReport={() => {
                      setChatMenuOpen(false);
                      setToast("Report submitted. Thanks for letting us know.");
                    }}
                    onBlock={async () => {
                      setChatMenuOpen(false);
                      if (isPreview) {
                        setToast("Preview only — blocking is mocked.");
                        return;
                      }
                      if (!window.confirm(`Block ${active.display_name || active.username}?`)) return;
                      try {
                        await api.block(active.username, true);
                        setActive(null);
                        await loadChats();
                        setToast("User blocked");
                      } catch (err) {
                        setError(err.message);
                      }
                    }}
                    onClearChat={() => {
                      setChatMenuOpen(false);
                      if (window.confirm("Clear this chat?")) {
                        applyChatSetting({ clear: true });
                      }
                    }}
                    onDeleteChat={async () => {
                      setChatMenuOpen(false);
                      if (isPreview) {
                        setToast("Preview only — deleting chats is mocked.");
                        return;
                      }
                      if (!window.confirm("Delete this chat? Messages will be cleared and chat closed.")) return;
                      try {
                        await api.chatSettings(active.username, { clear: true, archived: true });
                        setActive(null);
                        invalidateChatsCache();
                        await loadChats();
                        setToast("Chat deleted");
                      } catch (err) {
                        setError(err.message);
                      }
                    }}
                  />
                ) : null}
              </header>

              {threadSearchOpen && active.kind !== "group" ? (
                <div className="cl-thread-search-bar">
                  <input
                    autoFocus
                    placeholder="Search in conversation"
                    value={threadSearch}
                    onChange={(e) => doSearch(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setThreadSearchOpen(false);
                      setThreadSearch("");
                      setSearchHits([]);
                    }}
                  >
                    ✕
                  </button>
                  {searchHits.length ? (
                    <div className="cl-search-hits">
                      {searchHits.map((h) => (
                        <button key={h.id} type="button" onClick={() => setToast(h.text)}>
                          {h.text.slice(0, 60)}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : null}

              {selectMode ? (
                <div className="cl-select-bar">
                  <span>Select messages</span>
                  <button type="button" onClick={() => setSelectMode(false)}>Done</button>
                </div>
              ) : null}

              <div className={`cl-conversation wallpaper-${wallpaperClass}`}>
                <div
                  className="cl-conversation-wallpaper"
                  aria-hidden="true"
                  style={
                    customWallpaperUrl
                      ? {
                          backgroundImage: `url(${customWallpaperUrl})`,
                          backgroundSize: "cover",
                          backgroundPosition: "center",
                          backgroundRepeat: "no-repeat",
                        }
                      : undefined
                  }
                />
                <div
                  className="cl-thread"
                  ref={threadRef}
                  onScroll={onThreadScroll}
                >
                {!messages.length ? (
                  <div className="cl-thread-empty" role="status">
                    <p>
                      {active.is_self
                        ? "Messages you send to yourself will appear here."
                        : "No messages yet. Say hello."}
                    </p>
                  </div>
                ) : null}
                {messages.map((m, i) => {
                  const prev = messages[i - 1];
                  const showDay = !prev || dayKey(prev.created_at) !== dayKey(m.created_at);
                  return (
                    <div key={m.id} className="cl-msg-wrap">
                      {showDay ? (
                        <div className="cl-day-chip">
                          <span>{formatDayLabel(m.created_at)}</span>
                        </div>
                      ) : null}
                      {active.kind === "group" && !m.mine ? (
                        <div className="cl-group-sender">{m.sender}</div>
                      ) : null}
                      <MessageBubble
                        msg={m}
                        onContext={
                          active.kind === "group"
                            ? undefined
                            : (msg, x, y) => setMenu({ msg, x, y })
                        }
                      />
                    </div>
                  );
                })}
                </div>
              </div>

              <Composer
                text={text}
                setText={setText}
                onSend={handleSend}
                sending={sending}
                replyTo={replyTo}
                onCancelReply={() => setReplyTo(null)}
                onAttach={handleAttach}
                onVoiceBlob={handleVoice}
                onTyping={onTyping}
                onSendSticker={handleSendSticker}
                onSendGif={handleSendGif}
              />
            </>
          )}
        </main>
      </div>

      {menu ? (
        <MessageMenu
          x={menu.x}
          y={menu.y}
          msg={menu.msg}
          onClose={() => setMenu(null)}
          onAction={onMenuAction}
        />
      ) : null}

      {forwardMsg ? (
        <div className="cl-modal">
          <button type="button" className="cl-menu-scrim" onClick={() => setForwardMsg(null)} />
          <form className="cl-modal-card" onSubmit={submitForward}>
            <h3>Forward message</h3>
            <div className="cl-forward-list">
              {contacts.map((c) => (
                <label key={c.id}>
                  <input
                    type="checkbox"
                    checked={forwardTargets.includes(c.username)}
                    onChange={(e) => {
                      setForwardTargets((prev) =>
                        e.target.checked
                          ? [...prev, c.username]
                          : prev.filter((u) => u !== c.username)
                      );
                    }}
                  />
                  {c.display_name || c.username}
                </label>
              ))}
            </div>
            <button type="submit" disabled={!forwardTargets.length}>
              Forward
            </button>
          </form>
        </div>
      ) : null}

      {groupOpen ? (
        <CreateGroupModal
          open={groupOpen}
          onClose={() => {
            setGroupOpen(false);
            setGroupAvatarFile(null);
          }}
          onOpen={() => {
            if (isPreview) return;
            api.contacts().then((d) => setContacts(d.contacts || [])).catch(() => {});
          }}
          groupName={groupName}
          setGroupName={setGroupName}
          groupDescription={groupDescription}
          setGroupDescription={setGroupDescription}
          groupMembers={groupMembers}
          setGroupMembers={setGroupMembers}
          avatarFile={groupAvatarFile}
          setAvatarFile={setGroupAvatarFile}
          contacts={contacts}
          onSubmit={createGroup}
        />
      ) : null}

      {profile ? (
        <div className="cl-modal">
          <button type="button" className="cl-menu-scrim" onClick={() => setProfile(null)} />
          <div className="cl-modal-card">
            <h3>{profile.display_name || profile.username}</h3>
            <div className="cl-profile-view">
              <p><strong>@{profile.username}</strong></p>
              <p>{profile.about}</p>
            </div>
          </div>
        </div>
      ) : null}

      {newChatOpen ? (
        <NewChatModal
          open={newChatOpen}
          contacts={contacts}
          onClose={() => setNewChatOpen(false)}
          onStartChat={(c) => {
            selectChat({
              kind: "dm",
              username: c.username,
              display_name: c.display_name || c.username,
            });
            setNewChatOpen(false);
          }}
        />
      ) : null}

      {galleryOpen ? (
        <div className="cl-modal cl-gallery-modal" role="dialog" aria-modal="true" aria-label="Media">
          <button type="button" className="cl-menu-scrim" aria-label="Close media" onClick={closeGallery} />
          <div className="cl-gallery-modal-card">
            <MediaGalleryPanel
              key={`${galleryTab}-${galleryScope?.contact || galleryScope?.group_id || "all"}`}
              scope={galleryScope}
              initialTab={galleryTab}
              onClose={closeGallery}
            />
          </div>
        </div>
      ) : null}

      {broadcastOpen ? (
        <BroadcastModal
          open={broadcastOpen}
          contacts={contacts}
          text={broadcastText}
          setText={setBroadcastText}
          targets={broadcastTargets}
          setTargets={setBroadcastTargets}
          onClose={() => setBroadcastOpen(false)}
          onSubmit={async (e) => {
            e.preventDefault();
            if (isPreview) {
              setToast("Preview only — broadcast is mocked.");
              return;
            }
            try {
              await api.broadcast(broadcastTargets, broadcastText);
              setBroadcastOpen(false);
              setBroadcastText("");
              setBroadcastTargets([]);
              setToast("Broadcast sent");
              await loadChats();
            } catch (err) {
              setError(err.message);
            }
          }}
        />
      ) : null}

      {starredOpen ? (
        <StarredMessagesModal
          open={starredOpen}
          messages={starred}
          contacts={contacts}
          onClose={() => setStarredOpen(false)}
          onOpenMessage={(m) => {
            selectChat({
              kind: "dm",
              username: m.contact,
              display_name: m.display_name,
            });
            setStarredOpen(false);
          }}
        />
      ) : null}

      {chatInfoOpen && active ? (
        active.kind === "group" ? (
          <div className="cl-modal">
            <button type="button" className="cl-menu-scrim" onClick={() => setChatInfoOpen(false)} />
            <div className="cl-modal-card">
              <h3>{active.display_name || active.username}</h3>
              <p className="cl-empty-hint">Group info & members</p>
              <form
                className="cl-profile-form"
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (isPreview) {
                    setToast("Preview only — group edits are mocked.");
                    return;
                  }
                  try {
                    await api.addGroupMember(active.group_id, addMemberName.trim());
                    setAddMemberName("");
                    setToast("Member added");
                    await loadChats();
                  } catch (err) {
                    setError(err.message);
                  }
                }}
              >
                <input
                  value={addMemberName}
                  onChange={(e) => setAddMemberName(e.target.value)}
                  placeholder="Username to add"
                  required
                />
                <button type="submit">Add member</button>
              </form>
            </div>
          </div>
        ) : (
          <ContactInfoPanel
            active={active}
            chatMeta={activeChatMeta}
            chatMedia={chatMedia}
            online={!!presence?.online}
            onClose={() => setChatInfoOpen(false)}
            onVoice={() => {
              setChatInfoOpen(false);
              startCall(active.username, "audio");
            }}
            onVideo={() => {
              setChatInfoOpen(false);
              startCall(active.username, "video");
            }}
            onSearch={() => {
              setChatInfoOpen(false);
              setThreadSearchOpen(true);
            }}
            onOpenGallery={(initialTab = "media") => {
              setChatInfoOpen(false);
              openGallery(
                active.kind === "group"
                  ? {
                      group_id: active.group_id,
                      chat_name: active.display_name || active.username,
                    }
                  : {
                      contact: active.username,
                      chat_name: active.display_name || active.username,
                    },
                initialTab
              );
            }}
            onStarred={() => {
              setChatInfoOpen(false);
              openStarred();
            }}
            onMute={(value) => applyChatSetting({ muted: value })}
            onDisappear={(seconds) => applyChatSetting({ disappear_seconds: seconds })}
            onFavorite={() => applyChatSetting({ pinned: true })}
            onClear={() => {
              if (window.confirm("Clear this chat?")) {
                applyChatSetting({ clear: true });
                setChatInfoOpen(false);
              }
            }}
            onToast={setToast}
          />
        )
      ) : null}

      {call ? (
        <CallOverlay
          call={call}
          localUser={user.username}
          onClose={() => setCall(null)}
        />
      ) : null}
    </div>
  );
}
