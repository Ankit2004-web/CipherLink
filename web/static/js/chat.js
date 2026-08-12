(() => {
  const contactList = document.getElementById("contactList");
  const messageList = document.getElementById("messageList");
  const chatTitle = document.getElementById("chatTitle");
  const chatSub = document.getElementById("chatSub");
  const composer = document.getElementById("composer");
  const messageInput = document.getElementById("messageInput");
  const sendBtn = document.getElementById("sendBtn");
  const refreshBtn = document.getElementById("refreshContacts");

  let activeContact = null;
  let pollTimer = null;
  let lastCount = -1;

  function formatTime(iso) {
    try {
      return new Date(iso).toLocaleString([], {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return iso;
    }
  }

  function setActiveButton(username) {
    contactList.querySelectorAll(".person").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.username === username);
    });
  }

  function escapeHtml(text) {
    return String(text)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function renderMessages(messages) {
    if (!activeContact) return;
    if (messages.length === lastCount) return;
    lastCount = messages.length;

    if (!messages.length) {
      messageList.innerHTML = `
        <div class="empty-thread">
          <h3>No messages yet</h3>
          <p>Say hello to <strong>${escapeHtml(activeContact)}</strong>. It will be encrypted automatically.</p>
        </div>`;
      return;
    }

    messageList.innerHTML = messages
      .map((m) => {
        const cls = m.mine ? "mine" : "theirs";
        const who = m.mine ? "You" : m.sender;
        return `
          <article class="bubble ${cls}">
            <span class="meta">${escapeHtml(who)} · ${formatTime(m.created_at)}</span>
            <p>${escapeHtml(m.text)}</p>
          </article>`;
      })
      .join("");
    messageList.scrollTop = messageList.scrollHeight;
  }

  async function loadMessages(silent = false) {
    if (!activeContact) return;
    try {
      const res = await fetch(`/api/messages/${encodeURIComponent(activeContact)}`);
      if (!res.ok) return;
      const data = await res.json();
      renderMessages(data.messages || []);
      if (!silent) {
        chatSub.textContent = `${data.messages.length} encrypted message(s) · syncing live`;
      }
    } catch {
      /* ignore transient poll errors */
    }
  }

  function selectContact(username) {
    activeContact = username;
    lastCount = -1;
    setActiveButton(username);
    chatTitle.textContent = username;
    chatSub.textContent = "Opening encrypted conversation…";
    messageInput.disabled = false;
    sendBtn.disabled = false;
    messageInput.focus();
    loadMessages();
    if (pollTimer) clearInterval(pollTimer);
    pollTimer = setInterval(() => loadMessages(true), 2000);
  }

  contactList.addEventListener("click", (event) => {
    const btn = event.target.closest(".person");
    if (!btn) return;
    selectContact(btn.dataset.username);
  });

  composer.addEventListener("submit", async (event) => {
    event.preventDefault();
    const text = messageInput.value.trim();
    if (!text || !activeContact) return;
    sendBtn.disabled = true;
    try {
      const res = await fetch("/api/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contact: activeContact, text }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Failed to send");
        return;
      }
      messageInput.value = "";
      lastCount = -1;
      await loadMessages();
    } finally {
      sendBtn.disabled = false;
      messageInput.focus();
    }
  });

  refreshBtn.addEventListener("click", async () => {
    const res = await fetch("/api/contacts");
    if (!res.ok) return;
    const data = await res.json();
    if (!data.contacts.length) {
      contactList.innerHTML = `<li class="empty">No other users yet. Ask someone to register.</li>`;
      return;
    }
    contactList.innerHTML = data.contacts
      .map((c) => {
        const initial = (c.username || "?").slice(0, 1).toUpperCase();
        return `
          <li>
            <button type="button" class="person" data-username="${escapeHtml(c.username)}">
              <span class="avatar" aria-hidden="true">${initial}</span>
              <span class="person-meta">
                <span class="person-name">${escapeHtml(c.username)}</span>
                <span class="person-sub">Encrypted chat</span>
              </span>
            </button>
          </li>`;
      })
      .join("");
    if (activeContact) setActiveButton(activeContact);
  });
})();
