"""
Secure Chat GUI — register/login and encrypted messaging between users.
"""

from __future__ import annotations

import tkinter as tk
from tkinter import messagebox, ttk
from datetime import datetime

from .chat_service import ChatError, ChatService, Session


class SecureChatApp:
    def __init__(self, root: tk.Tk) -> None:
        self.root = root
        self.root.title("SecureChat — Encrypted Messaging")
        self.root.geometry("920x640")
        self.root.minsize(780, 520)
        self.root.configure(bg="#0f172a")

        self.service = ChatService()
        self.session: Session | None = None
        self.selected_contact: str | None = None
        self._poll_job: str | None = None

        self._setup_styles()
        self.container = ttk.Frame(self.root, style="Root.TFrame")
        self.container.pack(fill=tk.BOTH, expand=True)
        self.show_auth()

    def _setup_styles(self) -> None:
        style = ttk.Style()
        try:
            style.theme_use("clam")
        except tk.TclError:
            pass

        bg = "#0f172a"
        panel = "#1e293b"
        accent = "#38bdf8"
        text = "#e2e8f0"
        muted = "#94a3b8"

        style.configure("Root.TFrame", background=bg)
        style.configure("Panel.TFrame", background=panel)
        style.configure("Card.TFrame", background=panel)
        style.configure("Title.TLabel", background=bg, foreground=text, font=("Segoe UI", 22, "bold"))
        style.configure("Subtitle.TLabel", background=bg, foreground=muted, font=("Segoe UI", 10))
        style.configure("PanelTitle.TLabel", background=panel, foreground=text, font=("Segoe UI", 12, "bold"))
        style.configure("Muted.TLabel", background=panel, foreground=muted, font=("Segoe UI", 9))
        style.configure("Banner.TLabel", background=panel, foreground=accent, font=("Segoe UI", 9))
        style.configure("TLabel", background=bg, foreground=text, font=("Segoe UI", 10))
        style.configure("TButton", font=("Segoe UI", 10), padding=8)
        style.configure("Accent.TButton", font=("Segoe UI", 10, "bold"), padding=8)
        style.configure("TEntry", padding=6)
        style.configure("TLabelframe", background=panel, foreground=text)
        style.configure("TLabelframe.Label", background=panel, foreground=text, font=("Segoe UI", 10, "bold"))

    def _clear(self) -> None:
        if self._poll_job:
            self.root.after_cancel(self._poll_job)
            self._poll_job = None
        for child in self.container.winfo_children():
            child.destroy()

    # ---------- Auth screens ----------
    def show_auth(self) -> None:
        self._clear()
        self.session = None
        self.selected_contact = None

        wrap = ttk.Frame(self.container, style="Root.TFrame", padding=40)
        wrap.pack(fill=tk.BOTH, expand=True)

        ttk.Label(wrap, text="SecureChat", style="Title.TLabel").pack(anchor=tk.W)
        ttk.Label(
            wrap,
            text="End-to-end style messaging • AES-256-GCM + RSA-OAEP • Others see only ciphertext",
            style="Subtitle.TLabel",
        ).pack(anchor=tk.W, pady=(4, 24))

        card = ttk.Frame(wrap, style="Card.TFrame", padding=24)
        card.pack(anchor=tk.W)

        notebook = ttk.Notebook(card)
        notebook.pack(fill=tk.BOTH, expand=True)

        login_tab = ttk.Frame(notebook, style="Panel.TFrame", padding=16)
        register_tab = ttk.Frame(notebook, style="Panel.TFrame", padding=16)
        notebook.add(login_tab, text="  Login  ")
        notebook.add(register_tab, text="  Register  ")

        self._build_login_form(login_tab)
        self._build_register_form(register_tab)

        tip = (
            "Tip: Register two users (e.g. alice & bob), open the app twice, "
            "login as each, and chat. Messages in the database stay encrypted."
        )
        ttk.Label(wrap, text=tip, style="Subtitle.TLabel", wraplength=700).pack(anchor=tk.W, pady=(20, 0))

    def _labeled_entry(self, parent, label: str, show: str | None = None) -> ttk.Entry:
        ttk.Label(parent, text=label, style="Muted.TLabel").pack(anchor=tk.W, pady=(8, 2))
        entry = ttk.Entry(parent, width=36, show=show or "")
        entry.pack(anchor=tk.W, ipady=3)
        return entry

    def _build_login_form(self, parent) -> None:
        user = self._labeled_entry(parent, "Username")
        pwd = self._labeled_entry(parent, "Password", show="*")

        def do_login() -> None:
            try:
                self.session = self.service.login(user.get(), pwd.get())
                self.show_chat()
            except ChatError as exc:
                messagebox.showerror("Login failed", str(exc))

        ttk.Button(parent, text="Login & Unlock Keys", style="Accent.TButton", command=do_login).pack(
            anchor=tk.W, pady=(16, 0)
        )
        pwd.bind("<Return>", lambda _e: do_login())

    def _build_register_form(self, parent) -> None:
        user = self._labeled_entry(parent, "Choose username")
        pwd = self._labeled_entry(parent, "Choose password (min 6 chars)", show="*")
        pwd2 = self._labeled_entry(parent, "Confirm password", show="*")

        def do_register() -> None:
            if pwd.get() != pwd2.get():
                messagebox.showerror("Register failed", "Passwords do not match.")
                return
            try:
                self.session = self.service.register(user.get(), pwd.get())
                messagebox.showinfo(
                    "Account created",
                    "RSA key pair generated.\nPrivate key locked with your password.\nYou are now logged in.",
                )
                self.show_chat()
            except ChatError as exc:
                messagebox.showerror("Register failed", str(exc))

        ttk.Button(parent, text="Create Secure Account", style="Accent.TButton", command=do_register).pack(
            anchor=tk.W, pady=(16, 0)
        )

    # ---------- Chat screen ----------
    def show_chat(self) -> None:
        assert self.session is not None
        self._clear()

        outer = ttk.Frame(self.container, style="Root.TFrame", padding=12)
        outer.pack(fill=tk.BOTH, expand=True)
        outer.columnconfigure(1, weight=1)
        outer.rowconfigure(1, weight=1)

        header = ttk.Frame(outer, style="Root.TFrame")
        header.grid(row=0, column=0, columnspan=2, sticky="ew", pady=(0, 10))
        ttk.Label(
            header,
            text=f"Logged in as {self.session.user.username}",
            style="Title.TLabel",
            font=("Segoe UI", 16, "bold"),
        ).pack(side=tk.LEFT)
        ttk.Button(header, text="Logout", command=self.show_auth).pack(side=tk.RIGHT)
        ttk.Button(header, text="Refresh", command=self.refresh_all).pack(side=tk.RIGHT, padx=(0, 8))

        # Contacts
        left = ttk.Frame(outer, style="Panel.TFrame", padding=10)
        left.grid(row=1, column=0, sticky="nsw", padx=(0, 10))
        ttk.Label(left, text="Contacts", style="PanelTitle.TLabel").pack(anchor=tk.W)
        ttk.Label(left, text="Select a user to chat", style="Muted.TLabel").pack(anchor=tk.W, pady=(0, 8))

        self.contact_list = tk.Listbox(
            left,
            width=24,
            height=24,
            bg="#334155",
            fg="#f8fafc",
            selectbackground="#0284c7",
            selectforeground="#ffffff",
            font=("Segoe UI", 11),
            relief=tk.FLAT,
            highlightthickness=0,
            borderwidth=0,
        )
        self.contact_list.pack(fill=tk.Y, expand=True)
        self.contact_list.bind("<<ListboxSelect>>", self._on_contact_select)

        # Chat panel
        right = ttk.Frame(outer, style="Panel.TFrame", padding=12)
        right.grid(row=1, column=1, sticky="nsew")
        right.rowconfigure(1, weight=1)
        right.columnconfigure(0, weight=1)

        self.chat_title = ttk.Label(right, text="No conversation selected", style="PanelTitle.TLabel")
        self.chat_title.grid(row=0, column=0, sticky="w")
        self.security_banner = ttk.Label(
            right,
            text="Messages are encrypted with AES-256-GCM. Keys wrapped with RSA-OAEP.",
            style="Banner.TLabel",
        )
        self.security_banner.grid(row=0, column=0, sticky="e")

        self.chat_box = tk.Text(
            right,
            wrap=tk.WORD,
            state=tk.DISABLED,
            bg="#0b1220",
            fg="#e2e8f0",
            insertbackground="#e2e8f0",
            font=("Segoe UI", 11),
            relief=tk.FLAT,
            padx=12,
            pady=12,
        )
        self.chat_box.grid(row=1, column=0, sticky="nsew", pady=10)
        self.chat_box.tag_configure("me", foreground="#7dd3fc", spacing3=8)
        self.chat_box.tag_configure("them", foreground="#fcd34d", spacing3=8)
        self.chat_box.tag_configure("meta", foreground="#64748b", font=("Segoe UI", 8))

        composer = ttk.Frame(right, style="Panel.TFrame")
        composer.grid(row=2, column=0, sticky="ew")
        composer.columnconfigure(0, weight=1)

        self.message_entry = ttk.Entry(composer)
        self.message_entry.grid(row=0, column=0, sticky="ew", padx=(0, 8), ipady=4)
        self.message_entry.bind("<Return>", lambda _e: self.send_message())
        ttk.Button(composer, text="Send Encrypted", style="Accent.TButton", command=self.send_message).grid(
            row=0, column=1
        )

        self.status_var = tk.StringVar(value="Select a contact to start a secure chat.")
        ttk.Label(outer, textvariable=self.status_var, style="Subtitle.TLabel").grid(
            row=2, column=0, columnspan=2, sticky="w", pady=(8, 0)
        )

        self.refresh_contacts()
        self._schedule_poll()

    def _schedule_poll(self) -> None:
        if self.session is None:
            return
        self.refresh_conversation(silent=True)
        self._poll_job = self.root.after(2500, self._schedule_poll)

    def refresh_all(self) -> None:
        self.refresh_contacts()
        self.refresh_conversation()

    def refresh_contacts(self) -> None:
        if self.session is None:
            return
        contacts = self.service.list_contacts(self.session)
        current = self.selected_contact
        self.contact_list.delete(0, tk.END)
        for user in contacts:
            self.contact_list.insert(tk.END, user.username)
        if current:
            try:
                idx = [u.username for u in contacts].index(current)
                self.contact_list.selection_set(idx)
            except ValueError:
                self.selected_contact = None

    def _on_contact_select(self, _event=None) -> None:
        selection = self.contact_list.curselection()
        if not selection:
            return
        self.selected_contact = self.contact_list.get(selection[0])
        self.chat_title.configure(text=f"Chat with {self.selected_contact}")
        self.refresh_conversation()

    def refresh_conversation(self, silent: bool = False) -> None:
        if self.session is None or not self.selected_contact:
            return
        try:
            messages = self.service.get_conversation(self.session, self.selected_contact)
        except ChatError as exc:
            if not silent:
                messagebox.showerror("Error", str(exc))
            return

        self.chat_box.configure(state=tk.NORMAL)
        self.chat_box.delete("1.0", tk.END)
        for msg in messages:
            stamp = self._format_time(msg.created_at)
            who = "You" if msg.mine else msg.sender_username
            tag = "me" if msg.mine else "them"
            self.chat_box.insert(tk.END, f"{who}  ", tag)
            self.chat_box.insert(tk.END, f"{stamp}\n", "meta")
            self.chat_box.insert(tk.END, f"{msg.text}\n\n", tag)
        self.chat_box.configure(state=tk.DISABLED)
        self.chat_box.see(tk.END)
        if not silent:
            self.status_var.set(
                f"Conversation with {self.selected_contact} • {len(messages)} encrypted message(s)"
            )

    def send_message(self) -> None:
        if self.session is None:
            return
        if not self.selected_contact:
            messagebox.showwarning("No contact", "Select a contact first.")
            return
        text = self.message_entry.get().strip()
        if not text:
            return
        try:
            self.service.send_message(self.session, self.selected_contact, text)
            self.message_entry.delete(0, tk.END)
            self.refresh_conversation()
            self.status_var.set(f"Encrypted message sent to {self.selected_contact}.")
        except ChatError as exc:
            messagebox.showerror("Send failed", str(exc))

    @staticmethod
    def _format_time(iso_ts: str) -> str:
        try:
            dt = datetime.fromisoformat(iso_ts)
            return dt.astimezone().strftime("%d %b %Y, %I:%M %p")
        except ValueError:
            return iso_ts


def run_app() -> None:
    root = tk.Tk()
    SecureChatApp(root)
    root.mainloop()
