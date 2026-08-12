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
      return new Date(iso).toLocaleString();
    } catch {
      return iso;
    }
  }

  function setActiveButton(username) {
    contactList.querySelectorAll(".contact-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.username === username);
    });
  }

  function renderMessages(messages) {
    if (!activeContact) return;
    if (messages.length === lastCount) return;
    lastCount = messages.length;

    if (!messages.length) {
      messageList.innerHTML =
        `<div class="placeholder">No messages yet. Say hello to <strong>${activeContact}</strong> — it will be encrypted.</div>`;
      return;
    }

    messageList.innerHTML = messages
      .map((m) => {
        const cls = m.mine ? "mine" : "theirs";
        const who = m.mine ? "You" : m.sender;
        return `<div class="bubble ${cls}"><span class="meta">${who} · ${formatTime(m.created_at)}</span>${escapeHtml(m.text)}</div>`;
      })
      .join("");
    messageList.scrollTop = messageList.scrollHeight;
  }

  function escapeHtml(text) {
    return String(text)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  async function loadMessages(silent = false) {
    if (!activeContact) return;
    try {
      const res = await fetch(`/api/messages/${encodeURIComponent(activeContact)}`);
      if (!res.ok) return;
      const data = await res.json();
      renderMessages(data.messages || []);
      if (!silent) {
        chatSub.textContent = `${data.messages.length} encrypted message(s) · auto-refreshing`;
      }
    } catch {
      /* ignore transient network errors while polling */
    }
  }

  function selectContact(username) {
    activeContact = username;
    lastCount = -1;
    setActiveButton(username);
    chatTitle.textContent = `Chat with ${username}`;
    chatSub.textContent = "Loading encrypted conversation…";
    messageInput.disabled = false;
    sendBtn.disabled = false;
    messageInput.focus();
    loadMessages();
    if (pollTimer) clearInterval(pollTimer);
    pollTimer = setInterval(() => loadMessages(true), 2000);
  }

  contactList.addEventListener("click", (event) => {
    const btn = event.target.closest(".contact-btn");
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
      contactList.innerHTML = `<li class="empty">No other users yet. Ask a friend to register.</li>`;
      return;
    }
    contactList.innerHTML = data.contacts
      .map(
        (c) =>
          `<li><button type="button" class="contact-btn" data-username="${c.username}">${c.username}</button></li>`
      )
      .join("");
    if (activeContact) setActiveButton(activeContact);
  });
})();
