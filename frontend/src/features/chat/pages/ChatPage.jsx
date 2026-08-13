import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/shared/api/client";
import "@/shared/styles/chat.css";
import MessageBubble from "../components/MessageBubble";
import MessageMenu from "../components/MessageMenu";
import Composer from "../components/Composer";
import StatusPanel from "@/features/status/StatusPanel";
import CallsPanel from "@/features/calls/CallsPanel";
import CallOverlay from "@/features/calls/CallOverlay";
import SettingsPanel from "../components/SettingsPanel";
import ContactInfoPanel from "../components/ContactInfoPanel";
import ChatOverflowMenu from "../components/ChatOverflowMenu";
import { avatarHue, formatClock, initials } from "../utils";

export default function ChatPage({ user, onLogout }) {
  const navigate = useNavigate();
  const [tab, setTab] = useState("chats");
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
  const [profile, setProfile] = useState(null);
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

  async function loadChats() {
    const data = await api.chats(filter);
    const list = data.chats || [];
    setChats(list);
    for (const c of list) {
      const key = c.username;
      const prev = lastUnread.current[key] || 0;
      if (c.unread > prev && c.username !== active?.username) {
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
    if (!active || active.kind === "group") return undefined;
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
        (c.last_preview || "").toLowerCase().includes(q)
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
    await api.logout();
    onLogout();
    navigate("/login");
  }

  function selectChat(chat) {
    setActive({
      kind: chat.kind || "dm",
      username: chat.username,
      display_name: chat.display_name,
      group_id: chat.group_id,
      about: chat.about,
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

  async function openProfile(username) {
    try {
      const data = await api.profile(username);
      setProfile(data.profile);
    } catch (err) {
      setError(err.message);
    }
  }

  async function saveMyProfile(e) {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      await api.updateProfile({
        display_name: fd.get("display_name"),
        about: fd.get("about"),
      });
      setProfile(null);
      setToast("Profile updated");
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

      <div className={`cl-chat-shell${sidebarOpen ? " sidebar-open" : ""}${active && tab === "chats" ? " has-thread" : ""}`}>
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
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 6.5h14v8.2a1.8 1.8 0 0 1-1.8 1.8H10l-3.4 2.6V16.5H6.8A1.8 1.8 0 0 1 5 14.7V6.5Z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" /><path d="M8.5 10h7M8.5 12.5h4.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
              {totalUnread > 0 ? <span className="cl-rail-badge">{totalUnread > 99 ? "99+" : totalUnread}</span> : null}
            </button>
            {/* 2 Call */}
            <button type="button" className={tab === "calls" ? "active" : ""} data-tip="Call" aria-label="Call" onClick={() => setTab("calls")}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.2 4.8c.5-.5 1.3-.5 1.7 0l1.4 1.4c.4.4.5 1.1.2 1.6l-.8 1.3a1.4 1.4 0 0 0 .2 1.7l2.3 2.3a1.4 1.4 0 0 0 1.7.2l1.3-.8c.5-.3 1.2-.2 1.6.2l1.4 1.4c.5.5.5 1.3 0 1.7l-1.1 1.1c-.6.6-1.5.9-2.4.7-2.2-.4-4.8-2-7.1-4.3S5.4 9.2 5 7c-.2-.9.1-1.8.7-2.4l1.1-1.1Z" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
            </button>
            {/* 3 Status */}
            <button type="button" className={tab === "status" ? "active" : ""} data-tip="Status" aria-label="Status" onClick={() => setTab("status")}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.2" fill="none" stroke="currentColor" strokeWidth="1.7" strokeDasharray="8 5" /><circle cx="12" cy="12" r="2" fill="currentColor" /></svg>
            </button>
            {/* 4 Channels */}
            <button
              type="button"
              data-tip="Channels"
              aria-label="Channels"
              onClick={() => {
                setTab("chats");
                setToast("Channels — follow updates from creators & orgs (coming soon)");
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 8.5h7.5a3 3 0 0 1 3 3V16H10l-3 2.4V8.5Z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /><circle cx="15.8" cy="7.2" r="2.4" fill="none" stroke="currentColor" strokeWidth="1.5" /><path d="M15.8 5.6v3.2M14.2 7.2h3.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
            </button>
            {/* 5 Communities */}
            <button type="button" data-tip="Communities" aria-label="Communities" onClick={() => { setTab("chats"); setGroupOpen(true); }}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="9" r="2.4" fill="none" stroke="currentColor" strokeWidth="1.6" /><circle cx="15.5" cy="9.5" r="2" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M4.8 17c.6-2.2 2.3-3.4 4.2-3.4s3.6 1.2 4.2 3.4M13.2 14.2c1.1-.5 2.4-.5 3.5.2 1.2.8 1.9 2.1 2.1 3.6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
            </button>
            <span className="cl-rail-divider" aria-hidden="true" />
            {/* 6 Tools */}
            <button
              type="button"
              data-tip="Tools"
              aria-label="Tools"
              onClick={() => {
                setTab("chats");
                setNewChatOpen(true);
                setToast("Tools — start chats, groups & more");
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 10.5h13v8.2a1.8 1.8 0 0 1-1.8 1.8h-9.4a1.8 1.8 0 0 1-1.8-1.8v-8.2Z" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M8 10.5V8.2A4 4 0 0 1 16 8.2v2.3" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M9.5 14h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
            </button>
            {/* 7 Advertise */}
            <button type="button" data-tip="Advertise" aria-label="Advertise" onClick={() => { setTab("chats"); setBroadcastOpen(true); }}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 9.5v5h2.2l3.3 2.6V6.9L7.7 9.5H5.5Z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /><path d="M14 8.2c1.4.9 2.3 2.2 2.3 3.8s-.9 2.9-2.3 3.8M16.8 6.2c2.1 1.4 3.4 3.4 3.4 5.8s-1.3 4.4-3.4 5.8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
            </button>
          </div>
          <div className="cl-rail-bottom">
            {/* 8 Media */}
            <button type="button" data-tip="Media" aria-label="Media" onClick={openStarred}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4.5" y="6" width="12.5" height="12.5" rx="2.2" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M8 14.5l2.2-2.4 2 1.8 2.6-3.2 2.2 3.8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /><rect x="8.5" y="4" width="11" height="11" rx="2" fill="none" stroke="currentColor" strokeWidth="1.4" opacity="0.55" /></svg>
            </button>
            {/* 9 Settings */}
            <button type="button" className={tab === "settings" ? "active" : ""} data-tip="Settings" aria-label="Settings" onClick={() => setTab("settings")}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4 18 18M18 6l-1.6 1.6M7.6 16.4 6 18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
            </button>
            {/* 10 Profile */}
            <button type="button" className="cl-rail-avatar" data-tip="Profile" aria-label="Profile" onClick={() => openProfile()}>
              <span style={{ background: `hsl(${avatarHue(user.username)} 55% 42%)` }}>{initials(user.username)}</span>
            </button>
          </div>
        </nav>

        <aside className="cl-pane" aria-label="Chat list">
          <div className="cl-pane-header">
            <h1 className="cl-pane-title">CipherLink</h1>
            <div className="cl-pane-actions">
              <button type="button" className="cl-icon-btn" title="New chat" onClick={() => setNewChatOpen(true)} aria-label="New chat">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14v8.5a2 2 0 0 1-2 2H10l-3.5 2.6V17.5H7a2 2 0 0 1-2-2V7Z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" /><path d="M12 9.5v5M9.5 12h5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
              </button>
              <div className="cl-more-wrap">
                <button
                  type="button"
                  className={`cl-icon-btn${moreOpen ? " active" : ""}`}
                  title="Menu"
                  aria-expanded={moreOpen}
                  onClick={() => setMoreOpen((v) => !v)}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="6" r="1.4" fill="currentColor" /><circle cx="12" cy="12" r="1.4" fill="currentColor" /><circle cx="12" cy="18" r="1.4" fill="currentColor" /></svg>
                </button>
                {moreOpen ? (
                  <>
                    <button type="button" className="cl-menu-scrim soft" aria-label="Close menu" onClick={() => setMoreOpen(false)} />
                    <div className="cl-more-menu">
                      <button type="button" onClick={() => { setNewChatOpen(true); setMoreOpen(false); }}>New chat</button>
                      <button type="button" onClick={() => { setGroupOpen(true); setMoreOpen(false); }}>New group</button>
                      <button type="button" onClick={() => { setBroadcastOpen(true); setMoreOpen(false); }}>Broadcast</button>
                      <button type="button" onClick={openStarred}>Starred messages</button>
                      <button type="button" onClick={() => { setTab("settings"); setMoreOpen(false); }}>Settings</button>
                      <button type="button" onClick={() => { openProfile(); setMoreOpen(false); }}>Profile</button>
                      <button type="button" className="danger" onClick={() => { setMoreOpen(false); handleLogout(); }}>Log out</button>
                    </div>
                  </>
                ) : null}
              </div>
            </div>
          </div>

          {tab === "settings" ? (
            <SettingsPanel
              onClose={() => setTab("chats")}
              onSaved={(s) => setWallpaper(s.wallpaper || "default")}
            />
          ) : null}

          {tab === "status" ? <StatusPanel /> : null}
          {tab === "calls" ? <CallsPanel onCall={startCall} /> : null}

          {tab === "chats" ? (
            <>
              <div className="cl-search-row">
                <label className="cl-search" htmlFor="contact-search">
                  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.7" />
                    <path d="M16.2 16.2 20 20" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                  </svg>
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
                      setActive({ kind: "dm", username: c.username, display_name: c.display_name });
                      setChatMenuOpen(true);
                    }}
                  >
                    <span
                      className={`cl-avatar${c.kind === "group" ? " group" : ""}`}
                      style={{ background: `hsl(${avatarHue(c.username)} 55% 42%)` }}
                    >
                      {c.kind === "group" ? "G" : initials(c.display_name || c.username)}
                    </span>
                    <span className="cl-contact-meta">
                      <span className="cl-contact-top">
                        <strong>
                          {c.display_name || c.username}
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
            <div className="cl-empty">
              <div className="cl-empty-art" aria-hidden="true">
                <div className="cl-ring r1" />
                <div className="cl-ring r2" />
                <div className="cl-ring r3" />
                <div className="cl-shield" />
              </div>
              <h1>Private by design</h1>
              <p>
                Pick a chat to start messaging. CipherLink keeps your conversations locked with
                end-to-end style encryption.
              </p>
              <p className="cl-empty-lock">AES-256 · RSA · CipherLink Secure</p>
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
                      <strong>{active.display_name || active.username}</strong>
                    </div>
                    <span className="cl-thread-status">
                      {typing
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
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <rect x="5" y="6" width="10" height="10" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
                      <rect x="8" y="8.5" width="10" height="10" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
                    </svg>
                    <span>Add to list</span>
                    <svg className="cl-caret" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M7 10l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                  {active.kind !== "group" ? (
                    <>
                      <button
                        type="button"
                        className="cl-icon-btn"
                        title="Video call"
                        onClick={() => startCall(active.username, "video")}
                        aria-label="Video call"
                      >
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <rect x="3.5" y="7" width="11.5" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="1.7" />
                          <path d="M15 10.2 20.5 7.5v9L15 13.8v-3.6Z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
                        </svg>
                      </button>
                      <button
                        type="button"
                        className="cl-icon-btn"
                        title="Voice call"
                        onClick={() => startCall(active.username, "audio")}
                        aria-label="Voice call"
                      >
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M8.2 4.8c.5-.5 1.3-.5 1.7 0l1.4 1.4c.4.4.5 1.1.2 1.6l-.8 1.3a1.4 1.4 0 0 0 .2 1.7l2.3 2.3a1.4 1.4 0 0 0 1.7.2l1.3-.8c.5-.3 1.2-.2 1.6.2l1.4 1.4c.5.5.5 1.3 0 1.7l-1.1 1.1c-.6.6-1.5.9-2.4.7-2.2-.4-4.8-2-7.1-4.3S5.4 9.2 5 7c-.2-.9.1-1.8.7-2.4l1.1-1.1Z" fill="none" stroke="currentColor" strokeWidth="1.6" />
                        </svg>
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
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
                      <path d="M16.2 16.2 20 20" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                    </svg>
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
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <circle cx="12" cy="6" r="1.5" fill="currentColor" />
                      <circle cx="12" cy="12" r="1.5" fill="currentColor" />
                      <circle cx="12" cy="18" r="1.5" fill="currentColor" />
                    </svg>
                  </button>
                </div>

                {chatMenuOpen && active.kind !== "group" ? (
                  <ChatOverflowMenu
                    muted={!!activeChatMeta?.muted}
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

              <div className={`cl-thread wallpaper-${wallpaper}`} ref={threadRef}>
                {messages.map((m) => (
                  <div key={m.id}>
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
                ))}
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
            <h3>{profile.username === user.username ? "Your profile" : profile.display_name}</h3>
            {profile.username === user.username ? (
              <form className="cl-profile-form" onSubmit={saveMyProfile}>
                <label>
                  Display name
                  <input name="display_name" defaultValue={profile.display_name || ""} />
                </label>
                <label>
                  About
                  <input name="about" defaultValue={profile.about || ""} />
                </label>
                <button type="submit">Save</button>
              </form>
            ) : (
              <div className="cl-profile-view">
                <p><strong>@{profile.username}</strong></p>
                <p>{profile.about}</p>
              </div>
            )}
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
