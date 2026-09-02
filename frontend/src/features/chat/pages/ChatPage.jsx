import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/shared/api/client";
import "@/shared/styles/chat.css";
import "@/shared/styles/settings.css";
import "@/shared/styles/light-theme.css";
import MessageBubble from "../components/MessageBubble";
import MessageMenu from "../components/MessageMenu";
import Composer from "../components/Composer";
import StatusPanel from "@/features/status/StatusPanel";
import CallsPanel from "@/features/calls/CallsPanel";
import CallOverlay from "@/features/calls/CallOverlay";
import SettingsPanel from "../components/SettingsPanel";
import ContactInfoPanel from "../components/ContactInfoPanel";
import MediaGalleryPanel from "../components/MediaGalleryPanel";
import ChatOverflowMenu from "../components/ChatOverflowMenu";
import ProfilePanel from "../components/ProfilePanel";
import { avatarHue, dayKey, formatClock, formatDayLabel, initials } from "../utils";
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
} from "@/shared/icons";

export default function ChatPage({ user, onLogout }) {
  const navigate = useNavigate();
  const [tab, setTab] = useState("chats");
  const [galleryScope, setGalleryScope] = useState(null);
  const [galleryTab, setGalleryTab] = useState("media");
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [chats, setChats] = useState([]);
  const [filter, setFilter] = useState("all");
  const [active, setActive] = useState(null); // { kind, username, display_name, group_id }
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [threadSearch, setThreadSearch] = useState("");
  const [searchHits, setSearchHits] = useState([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [replyTo, setReplyTo] = useState(null);
  const [menu, setMenu] = useState(null);
  const [typing, setTyping] = useState(false);
  const [presence, setPresence] = useState(null);
  const [profile, setProfile] = useState(null); // peer profile modal
  const [settingsInitialView, setSettingsInitialView] = useState("general");
  const [myProfileMeta, setMyProfileMeta] = useState(null);
  const [forwardMsg, setForwardMsg] = useState(null);
  const [forwardTargets, setForwardTargets] = useState([]);
  const [groupOpen, setGroupOpen] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [groupMembers, setGroupMembers] = useState([]);
  const [contacts, setContacts] = useState([]);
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
  const [chatInfoOpen, setChatInfoOpen] = useState(false);
  const [chatMedia, setChatMedia] = useState([]);
  const [wallpaper, setWallpaper] = useState("default");
  const [addMemberName, setAddMemberName] = useState("");
  const [moreOpen, setMoreOpen] = useState(false);
  const threadRef = useRef(null);
  const typingTimer = useRef(null);
  const lastUnread = useRef({});

  async function openStarred() {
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

  async function loadChats() {
    const data = await api.chats(filter);
    const list = data.chats || [];
    setChats(list);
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
  }

  async function loadMessages(target, silent = false) {
    if (!target) return;
    try {
      if (target.kind === "group") {
        const data = await api.groupMessages(target.group_id);
        setMessages(data.messages || []);
      } else {
        const data = await api.messages(target.username);
        setMessages(data.messages || []);
      }
      if (!silent) setError("");
    } catch (err) {
      if (!silent) setError(err.message);
    }
  }

  useEffect(() => {
    loadChats().catch((err) => setError(err.message));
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
  }, [filter]);

  useEffect(() => {
    const beat = setInterval(() => api.heartbeat().catch(() => {}), 20000);
    api.heartbeat().catch(() => {});
    return () => clearInterval(beat);
  }, []);

  useEffect(() => {
    const t = setInterval(() => loadChats().catch(() => {}), 4000);
    return () => clearInterval(t);
  }, [filter, active]);

  useEffect(() => {
    if (!active || tab !== "chats") return undefined;
    loadMessages(active);
    const timer = setInterval(() => loadMessages(active, true), 2000);
    return () => clearInterval(timer);
  }, [active, tab]);

  useEffect(() => {
    if (!active || active.kind === "group" || active.is_self) {
      setPresence(null);
      setTyping(false);
      return undefined;
    }
    const t = setInterval(async () => {
      try {
        const d = await api.getTyping(active.username);
        setTyping(!!d.typing);
      } catch {
        setTyping(false);
      }
      try {
        const p = await api.presence(active.username);
        setPresence(p.presence);
      } catch {
        setPresence(null);
      }
    }, 1500);
    return () => clearInterval(t);
  }, [active]);

  useEffect(() => {
    const poll = setInterval(async () => {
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
    }, 2000);
    return () => clearInterval(poll);
  }, [call]);

  useEffect(() => {
    if (threadRef.current) {
      threadRef.current.scrollTop = threadRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const filteredChats = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return chats;
    return chats.filter(
      (c) =>
        (c.display_name || "").toLowerCase().includes(q) ||
        (c.username || "").toLowerCase().includes(q) ||
        (c.last_preview || "").toLowerCase().includes(q) ||
        (c.is_self && ("you".includes(q) || "message yourself".includes(q)))
    );
  }, [chats, query]);

  const totalUnread = useMemo(
    () => chats.reduce((sum, c) => sum + (Number(c.unread) || 0), 0),
    [chats]
  );

  const activeChatMeta = useMemo(() => {
    if (!active) return null;
    return chats.find((c) => c.username === active.username) || null;
  }, [chats, active]);

  async function handleLogout() {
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

  async function handleSend(e) {
    e.preventDefault();
    if (!active || !text.trim()) return;
    setSending(true);
    try {
      if (active.kind === "group") {
        await api.groupSend(active.group_id, text.trim(), {
          reply_to_id: replyTo?.id || null,
        });
      } else {
        await api.send(active.username, text.trim(), {
          reply_to_id: replyTo?.id || null,
        });
      }
      setText("");
      setReplyTo(null);
      await loadMessages(active);
      await loadChats();
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  async function handleAttach(file, msgType) {
    if (!active) return;
    setSending(true);
    try {
      const peer = active.kind === "group" ? null : active.username;
      const groupId = active.kind === "group" ? active.group_id : null;
      const { media } = await api.uploadMedia(file, peer, groupId);
      if (active.kind === "group") {
        await api.groupSend(active.group_id, media.filename, {
          msg_type: msgType,
          media_id: media.id,
        });
      } else {
        await api.send(active.username, media.filename, {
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
    const file = new File([blob], `voice-${Date.now()}.webm`, { type: "audio/webm" });
    await handleAttach(file, "audio");
  }

  async function handleSendSticker(sticker) {
    if (!active || !sticker) return;
    setSending(true);
    try {
      if (active.kind === "group") {
        await api.groupSend(active.group_id, sticker, {
          msg_type: "sticker",
          reply_to_id: replyTo?.id || null,
        });
      } else {
        await api.send(active.username, sticker, {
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
    if (!active || !url) return;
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
    if (!active || active.kind === "group") return;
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
    try {
      await api.chatSettings(active.username, settings);
      setChatMenuOpen(false);
      await loadChats();
      setToast("Chat updated");
    } catch (err) {
      setError(err.message);
    }
  }

  async function doSearch(q) {
    setThreadSearch(q);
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
    try {
      const data = await api.createGroup(groupName, groupMembers);
      setGroupOpen(false);
      setGroupName("");
      setGroupMembers([]);
      await loadChats();
      selectChat({
        kind: "group",
        username: `group:${data.group.id}`,
        display_name: data.group.name,
        group_id: data.group.id,
      });
    } catch (err) {
      setError(err.message);
    }
  }

  async function startCall(peer, media) {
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
            key={settingsInitialView}
            initialView={settingsInitialView}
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
            <h1 className="cl-pane-title brand-wordmark" aria-label="CipherLink">
              <span className="brand-cipher">Cipher</span>
              <span className="brand-link">Link</span>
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
                    <div className="cl-more-menu">
                      <button type="button" onClick={() => { setNewChatOpen(true); setMoreOpen(false); }}>New chat</button>
                      <button type="button" onClick={() => { setGroupOpen(true); setMoreOpen(false); }}>New group</button>
                      <button type="button" onClick={() => { setBroadcastOpen(true); setMoreOpen(false); }}>Broadcast</button>
                      <button type="button" onClick={openStarred}>Starred messages</button>
                      <button type="button" onClick={() => { setSettingsInitialView("general"); setTab("settings"); setMoreOpen(false); }}>Settings</button>
                      <button type="button" onClick={() => { openProfile(); setMoreOpen(false); }}>Profile</button>
                      <button type="button" className="danger" onClick={() => { setMoreOpen(false); handleLogout(); }}>Log out</button>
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

              <div className="cl-contact-list">
                {!filteredChats.length ? (
                  <p className="cl-empty-hint">
                    No chats yet. Use + to start a new chat, or message alice / bob.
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
                      style={{ background: `hsl(${avatarHue(c.username)} 55% 42%)` }}
                    >
                      {c.kind === "group" ? "G" : initials(c.display_name || c.username)}
                    </span>
                    <span className="cl-contact-meta">
                      <span className="cl-contact-top">
                        <strong>
                          {c.display_name || c.username}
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
                        <em>{c.last_preview || c.about || "No messages yet"}</em>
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
              <div className="cl-empty-glow" aria-hidden="true" />
              <div className="cl-empty-art" aria-hidden="true">
                <div className="cl-ring r1" />
                <div className="cl-ring r2" />
                <div className="cl-empty-icon">
                  <svg viewBox="0 0 48 48" fill="none">
                    <path
                      d="M24 6.5c6.2 1.8 10.8 3.2 14 4.1v11.6c0 8.6-5.4 15.8-14 19.3-8.6-3.5-14-10.7-14-19.3V10.6c3.2-.9 7.8-2.3 14-4.1Z"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinejoin="round"
                    />
                    <rect x="18.5" y="20" width="11" height="9.5" rx="2" stroke="currentColor" strokeWidth="2" />
                    <path d="M21 20v-2.2a3 3 0 0 1 6 0V20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </div>
              </div>
              <h1>Your messages, private by design</h1>
              <p>Select a conversation from the sidebar or start a new chat.</p>
              <p
                className="cl-empty-lock"
                title="Messages are protected with AES-256-GCM and RSA-OAEP"
              >
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <rect x="3.5" y="7" width="9" height="7" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
                  <path d="M5.5 7V5.2a2.5 2.5 0 0 1 5 0V7" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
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
                    style={{ background: `hsl(${avatarHue(active.username)} 55% 42%)` }}
                  >
                    {active.kind === "group" ? "G" : initials(active.display_name || active.username)}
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
                      if (!window.confirm("Delete this chat? Messages will be cleared and chat closed.")) return;
                      try {
                        await api.chatSettings(active.username, { clear: true, archived: true });
                        setActive(null);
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

              <div className={`cl-conversation wallpaper-${wallpaper}`}>
                <div className="cl-conversation-wallpaper" aria-hidden="true" />
                <div className="cl-thread" ref={threadRef}>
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
                        msg={{
                          ...m,
                          status: m.status || "sent",
                          starred: !!m.starred,
                          reactions: m.reactions || [],
                          msg_type: m.msg_type || "text",
                        }}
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
        <div className="cl-modal">
          <button type="button" className="cl-menu-scrim" onClick={() => setGroupOpen(false)} />
          <form className="cl-modal-card" onSubmit={createGroup}>
            <h3>New group</h3>
            <input
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="Group name"
              required
            />
            <div className="cl-forward-list">
              {contacts.map((c) => (
                <label key={c.id}>
                  <input
                    type="checkbox"
                    checked={groupMembers.includes(c.username)}
                    onChange={(e) => {
                      setGroupMembers((prev) =>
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
            <button type="submit">Create</button>
          </form>
        </div>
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
        <div className="cl-modal">
          <button type="button" className="cl-menu-scrim" onClick={() => setNewChatOpen(false)} />
          <div className="cl-modal-card">
            <h3>New chat</h3>
            <div className="cl-forward-list">
              {contacts.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className="cl-contact"
                  onClick={() => {
                    selectChat({
                      kind: "dm",
                      username: c.username,
                      display_name: c.display_name || c.username,
                    });
                    setNewChatOpen(false);
                  }}
                >
                  <span className="cl-avatar" style={{ background: `hsl(${avatarHue(c.username)} 55% 42%)` }}>
                    {initials(c.display_name || c.username)}
                  </span>
                  <span>{c.display_name || c.username}</span>
                </button>
              ))}
              {!contacts.length ? <p className="cl-empty-hint">No other users yet.</p> : null}
            </div>
          </div>
        </div>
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
        <div className="cl-modal">
          <button type="button" className="cl-menu-scrim" onClick={() => setBroadcastOpen(false)} />
          <form
            className="cl-modal-card"
            onSubmit={async (e) => {
              e.preventDefault();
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
          >
            <h3>Broadcast list</h3>
            <input
              value={broadcastText}
              onChange={(e) => setBroadcastText(e.target.value)}
              placeholder="Message to many chats"
              required
            />
            <div className="cl-forward-list">
              {contacts.map((c) => (
                <label key={c.id}>
                  <input
                    type="checkbox"
                    checked={broadcastTargets.includes(c.username)}
                    onChange={(e) => {
                      setBroadcastTargets((prev) =>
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
            <button type="submit" disabled={!broadcastTargets.length}>Send broadcast</button>
          </form>
        </div>
      ) : null}

      {starredOpen ? (
        <div className="cl-modal">
          <button type="button" className="cl-menu-scrim" onClick={() => setStarredOpen(false)} />
          <div className="cl-modal-card">
            <h3>Starred messages</h3>
            <div className="cl-forward-list">
              {starred.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className="cl-starred-item"
                  onClick={() => {
                    selectChat({
                      kind: "dm",
                      username: m.contact,
                      display_name: m.display_name,
                    });
                    setStarredOpen(false);
                  }}
                >
                  <strong>{m.display_name}</strong>
                  <span>{m.text}</span>
                </button>
              ))}
              {!starred.length ? <p className="cl-empty-hint">No starred messages.</p> : null}
            </div>
          </div>
        </div>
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
