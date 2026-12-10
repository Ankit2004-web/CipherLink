/** Semantic theme catalog for Infinite Palette — global + page/component tokens. */

function t(id, label, group, inherit, derivedFrom, extra = {}) {
  return {
    id,
    label,
    group,
    inherit,
    derivedFrom,
    role: extra.role || null,
    kind: extra.kind || null,
    property: extra.property || extra.role || null,
    usedIn: extra.usedIn || null,
    reusable: Boolean(extra.reusable),
    ...extra,
  };
}

export const PREVIEW_PAGES = [
  { id: "login", label: "Login", family: "auth" },
  { id: "register", label: "Register", family: "auth" },
  { id: "forgot", label: "Forgot Password", family: "auth" },
  { id: "chat", label: "Chat", family: "app" },
  { id: "calls", label: "Calls", family: "app" },
  { id: "status", label: "Status", family: "app" },
  { id: "settings", label: "Settings", family: "app" },
  { id: "settings-appearance", label: "Appearance", family: "settings" },
  { id: "settings-privacy", label: "Privacy", family: "settings" },
  { id: "settings-chats", label: "Chat Settings", family: "settings" },
  { id: "settings-notifications", label: "Notifications", family: "settings" },
  { id: "settings-storage", label: "Storage", family: "settings" },
  { id: "settings-help", label: "Help", family: "settings" },
  { id: "profile", label: "Profile", family: "app" },
  { id: "contact", label: "Contact Details", family: "app" },
  { id: "media", label: "Media", family: "app" },
  { id: "learn", label: "Help / Learn", family: "auth" },
];

export const GLOBAL_TOKENS = [
  t("global.primary", "Primary", "Global", null, "--cl-primary", { role: "primary" }),
  t("global.secondary", "Secondary", "Global", null, "--color-secondary", { role: "accent" }),
  t("global.accent", "Accent", "Global", null, "--cl-accent", { role: "accent" }),
  t("global.background", "App background", "Global", null, "--cl-bg", { role: "background" }),
  t("global.surface", "Surface", "Global", null, "--cl-pane", { role: "surface" }),
  t("global.text", "Text", "Global", null, "--cl-text", { role: "text" }),
  t("global.text2", "Secondary text", "Global", null, "--cl-text-2", { role: "muted" }),
  t("global.muted", "Muted text", "Global", null, "--cl-muted", { role: "muted" }),
  t("global.border", "Border", "Global", null, "--cl-border", { role: "border" }),
  t("global.divider", "Divider", "Global", "global.border", "--cl-border", { role: "border" }),
  t("global.focus", "Focus", "Global", "global.primary", "--cl-primary", { role: "accent" }),
  t("global.success", "Success", "Global", null, "--cl-online", { role: "success" }),
  t("global.warning", "Warning", "Global", null, "--cl-warning", { role: "warning" }),
  t("global.error", "Error", "Global", null, "--cl-danger", { role: "error" }),
  t("global.info", "Info", "Global", null, "--cl-cyan", { role: "accent" }),
  t("global.overlay", "Overlay", "Global", null, "--cl-bg-2", { role: "background" }),
];

export const PAGE_TOKENS = {
  login: [
    t("login.pageBg", "Page background", "Page", "global.background", "--page-bg", { role: "background", usedIn: ["Login"] }),
    t("login.glow", "Background glow", "Page", "global.primary", "--cl-primary", { role: "accent", usedIn: ["Login"] }),
    t("login.glowBlue", "Background glow blue", "Page", "global.secondary", "--color-secondary", { role: "accent", usedIn: ["Login"] }),
    t("login.card", "Card surface", "Page", "global.surface", "--cl-pane", { role: "surface", usedIn: ["Login"] }),
    t("login.brand", "Logo icon", "Branding", "global.primary", "--cl-primary", { role: "icon", usedIn: ["Login"] }),
    t("login.logoText", "Logo text", "Branding", "global.primary", "--cl-primary", { role: "text", usedIn: ["Login"] }),
    t("login.heroTitle", "Hero heading", "Content", "global.text", "--cl-text", { role: "text", usedIn: ["Login"] }),
    t("login.copy", "Hero description", "Content", "global.text2", "--cl-text-2", { role: "muted", usedIn: ["Login"] }),
    t("login.heroHint", "Technique hint", "Content", "global.muted", "--cl-muted", { role: "muted", usedIn: ["Login"] }),
    t("login.preview", "Encrypted channel", "Preview", "global.surface", "--cl-pane", { role: "surface", usedIn: ["Login"] }),
    t("login.previewBar", "Channel bar", "Preview", "global.surface", "--cl-pane", { role: "surface", usedIn: ["Login"] }),
    t("login.previewIn", "Channel incoming", "Preview", null, "--cl-bubble-theirs", { role: "bubbleIn", usedIn: ["Login"] }),
    t("login.previewOut", "Channel outgoing", "Preview", "global.primary", "--cl-bubble-mine", { role: "bubbleOut", usedIn: ["Login"] }),
    t("login.feature", "Feature card", "Content", "global.surface", "--cl-pane", { role: "surface", usedIn: ["Login"] }),
    t("login.featureLabel", "Feature card label", "Content", "global.muted", "--cl-muted", { role: "muted", usedIn: ["Login"] }),
    t("login.featureValue", "Feature card value", "Content", "global.text", "--cl-text", { role: "text", usedIn: ["Login"] }),
    t("login.heading", "Card heading", "Form", "global.text", "--cl-text", { role: "text", usedIn: ["Login"] }),
    t("login.cardCopy", "Card description", "Form", "global.text2", "--cl-text-2", { role: "muted", usedIn: ["Login"] }),
    t("login.label", "Field label", "Form", "global.text2", "--cl-text-2", { role: "text", usedIn: ["Login"] }),
    t("login.inputBg", "Input background", "Form", "global.surface", "--cl-pane", { role: "surface", usedIn: ["Login"] }),
    t("login.username", "Username input", "Form", "login.inputBg", "--cl-pane", { role: "surface", usedIn: ["Login"] }),
    t("login.password", "Password input", "Form", "login.inputBg", "--cl-pane", { role: "surface", usedIn: ["Login"] }),
    t("login.inputBorder", "Input border", "Form", "global.border", "--cl-input-border", { role: "border", usedIn: ["Login"] }),
    t("login.inputText", "Input text", "Form", "global.text", "--cl-text", { role: "text", usedIn: ["Login"] }),
    t("login.placeholder", "Placeholder", "Form", "global.muted", "--cl-placeholder", { role: "muted", usedIn: ["Login"] }),
    t("login.inputIcon", "Input icon", "Form", "global.muted", "--cl-icon", { role: "icon", usedIn: ["Login"] }),
    t("login.eye", "Password visibility icon", "Form", "global.muted", "--cl-icon", { role: "icon", usedIn: ["Login"] }),
    t("login.link", "Forgot password", "Form", "global.primary", "--cl-primary", { role: "link", usedIn: ["Login"] }),
    t("login.inputFocus", "Input focus", "States", "global.primary", "--cl-primary", { role: "accent", usedIn: ["Login"] }),
    t("login.error", "Error alert", "States", "global.error", "--cl-danger", { role: "error", usedIn: ["Login"] }),
    t("login.fieldError", "Field error", "States", "global.error", "--cl-danger", { role: "error", usedIn: ["Login"] }),
    t("login.signIn", "Sign In button", "Buttons", "global.primary", "--cl-primary", { role: "button", usedIn: ["Login"] }),
    t("login.signInText", "Sign In text", "Buttons", null, "--cl-on-bubble-mine", { role: "onBubble", usedIn: ["Login"] }),
    t("login.create", "Create Account button", "Buttons", "global.surface", "--cl-secondary-btn-bg", { role: "button", usedIn: ["Login"] }),
    t("login.createText", "Create Account text", "Buttons", "global.text", "--cl-text", { role: "text", usedIn: ["Login"] }),
    t("login.google", "Google button", "Buttons", "global.surface", "--cl-pane", { role: "button", usedIn: ["Login"] }),
    t("login.googleText", "Google text", "Buttons", "global.text", "--cl-text", { role: "text", usedIn: ["Login"] }),
    t("login.divider", "Divider", "Buttons", "global.muted", "--cl-muted", { role: "muted", usedIn: ["Login"] }),
    t("login.badge", "Security icon", "Security", "global.muted", "--cl-muted", { role: "icon", usedIn: ["Login"] }),
    t("login.footer", "Footer text", "Footer", "global.muted", "--cl-muted", { role: "muted", usedIn: ["Login"] }),
  ],
  register: [
    t("register.pageBg", "Page background", "Page", "global.background", "--page-bg", { role: "background", usedIn: ["Register"] }),
    t("register.nav", "Top navigation", "Branding", "global.surface", "--surface", { role: "surface", usedIn: ["Register"] }),
    t("register.brand", "Logo text", "Branding", "global.primary", "--primary", { role: "text", usedIn: ["Register"] }),
    t("register.kicker", "Kicker", "Content", "global.muted", "--cl-muted", { role: "muted", usedIn: ["Register"] }),
    t("register.title", "Page title", "Content", "global.text", "--ink", { role: "text", usedIn: ["Register"] }),
    t("register.card", "Card surface", "Form", "global.surface", "--surface", { role: "surface", usedIn: ["Register"] }),
    t("register.heading", "Card heading", "Form", "global.text", "--ink", { role: "text", usedIn: ["Register"] }),
    t("register.label", "Field label", "Form", "global.text2", "--cl-text-2", { role: "text", usedIn: ["Register"] }),
    t("register.input", "Input", "Form", "global.surface", "--surface", { role: "surface", usedIn: ["Register"] }),
    t("register.submit", "Create account button", "Buttons", "global.primary", "--primary", { role: "button", usedIn: ["Register"] }),
    t("register.link", "Sign in link", "Buttons", "global.primary", "--primary", { role: "link", usedIn: ["Register"] }),
    t("register.alert", "Error alert", "States", "global.error", "--cl-danger", { role: "error", usedIn: ["Register"] }),
  ],
  forgot: [
    t("forgot.pageBg", "Page background", "Page", "global.background", "--page-bg", { role: "background", usedIn: ["Forgot Password"] }),
    t("forgot.glow", "Background glow", "Page", "global.primary", "--cl-primary", { role: "accent", usedIn: ["Forgot Password"] }),
    t("forgot.brand", "Logo", "Branding", "global.primary", "--cl-primary", { role: "text", usedIn: ["Forgot Password"] }),
    t("forgot.card", "Card surface", "Content", "global.surface", "--surface", { role: "surface", usedIn: ["Forgot Password"] }),
    t("forgot.heading", "Heading", "Content", "global.text", "--cl-text", { role: "text", usedIn: ["Forgot Password"] }),
    t("forgot.body", "Description", "Content", "global.text2", "--cl-text-2", { role: "muted", usedIn: ["Forgot Password"] }),
    t("forgot.signin", "Back to Sign In", "Buttons", "global.primary", "--cl-primary", { role: "button", usedIn: ["Forgot Password"] }),
    t("forgot.create", "Create account", "Buttons", "global.secondary", "--color-secondary", { role: "button", usedIn: ["Forgot Password"] }),
    t("forgot.footer", "Footer text", "Footer", "global.muted", "--cl-muted", { role: "muted", usedIn: ["Forgot Password"] }),
  ],
  chat: [
    t("nav.rail", "Navigation background", "Navigation", "global.background", "--cl-rail", { role: "background", usedIn: ["Chat", "Calls", "Status", "Settings"] }),
    t("nav.icon", "Nav icon", "Navigation", "global.muted", "--cl-icon", { role: "icon", usedIn: ["Chat"] }),
    t("nav.chat", "Chat icon", "Navigation", "nav.icon", "--cl-icon", { role: "icon", usedIn: ["Chat"] }),
    t("nav.calls", "Calls icon", "Navigation", "nav.icon", "--cl-icon", { role: "icon", usedIn: ["Chat"] }),
    t("nav.status", "Status icon", "Navigation", "nav.icon", "--cl-icon", { role: "icon", usedIn: ["Chat"] }),
    t("nav.media", "Media icon", "Navigation", "nav.icon", "--cl-icon", { role: "icon", usedIn: ["Chat"] }),
    t("nav.settings", "Settings icon", "Navigation", "nav.icon", "--cl-icon", { role: "icon", usedIn: ["Chat"] }),
    t("nav.iconActive", "Active navigation", "Navigation", "global.primary", "--cl-primary", { role: "accent", usedIn: ["Chat"] }),
    t("nav.badge", "Unread badge", "Navigation", "global.primary", "--cl-badge", { role: "accent", usedIn: ["Chat"] }),
    t("nav.profile", "Profile button", "Navigation", "global.primary", "--cl-primary", { role: "button", usedIn: ["Chat"] }),
    t("chat.pane", "Sidebar background", "Sidebar", "global.surface", "--cl-pane", { role: "surface", usedIn: ["Chat"] }),
    t("chat.logo", "CipherLink logo", "Sidebar", "global.primary", "--cl-primary", { role: "text", usedIn: ["Chat"] }),
    t("chat.newChat", "New chat button", "Sidebar", "global.muted", "--cl-icon", { role: "icon", usedIn: ["Chat"] }),
    t("chat.search", "Search background", "Sidebar", "global.surface", "--cl-composer-bg", { role: "surface", usedIn: ["Chat"] }),
    t("chat.searchBorder", "Search border", "Sidebar", "global.border", "--cl-border", { role: "border", usedIn: ["Chat"] }),
    t("chat.searchIcon", "Search icon", "Sidebar", "global.muted", "--cl-icon", { role: "icon", usedIn: ["Chat"] }),
    t("chat.searchText", "Search text", "Sidebar", "global.text", "--cl-text", { role: "text", usedIn: ["Chat"] }),
    t("chat.searchPlaceholder", "Search placeholder", "Sidebar", "global.muted", "--cl-placeholder", { role: "muted", usedIn: ["Chat"] }),
    t("chat.tab", "Filter tab", "Sidebar", "global.text2", "--cl-text-2", { role: "text", usedIn: ["Chat"] }),
    t("chat.tabActive", "Active tab", "Sidebar", "global.primary", "--cl-primary", { role: "accent", usedIn: ["Chat"] }),
    t("chat.add", "Add button", "Sidebar", "global.muted", "--cl-icon", { role: "button", usedIn: ["Chat"] }),
    t("chat.archived", "Archived", "Sidebar", "global.text2", "--cl-text-2", { role: "text", usedIn: ["Chat"] }),
    t("chat.avatar", "Avatar", "Sidebar", "global.primary", "--cl-primary", { role: "accent", usedIn: ["Chat"] }),
    t("chat.contactName", "Conversation name", "Sidebar", "global.text", "--cl-text", { role: "text", usedIn: ["Chat"] }),
    t("chat.lastMessage", "Last message", "Sidebar", "global.muted", "--cl-muted", { role: "muted", usedIn: ["Chat"] }),
    t("chat.itemActive", "Active conversation", "Sidebar", "global.primary", "--cl-selected", { role: "accent", usedIn: ["Chat"] }),
    t("chat.unread", "Unread badge", "Sidebar", "global.primary", "--cl-badge", { role: "accent", usedIn: ["Chat"] }),
    t("chat.header", "Header background", "Chat header", "global.surface", "--cl-pane", { role: "surface", usedIn: ["Chat"] }),
    t("chat.headerName", "Contact name", "Chat header", "global.text", "--cl-text", { role: "text", usedIn: ["Chat"] }),
    t("chat.headerStatus", "Contact status", "Chat header", "global.muted", "--cl-muted", { role: "muted", usedIn: ["Chat"] }),
    t("chat.headerIcon", "Header icons", "Chat header", "global.muted", "--cl-icon", { role: "icon", usedIn: ["Chat"] }),
    t("chat.wallpaper", "Chat background", "Chat area", "global.background", "--cl-thread-bg", { role: "background", usedIn: ["Chat"] }),
    t("chat.dayChip", "Date separator", "Chat area", "global.surface", "--cl-day-bg", { role: "surface", usedIn: ["Chat"] }),
    t("chat.bubbleIn", "Incoming bubble", "Messages", null, "--cl-bubble-theirs", { role: "bubbleIn", usedIn: ["Chat / Conversation"], reusable: true }),
    t("chat.bubbleOut", "Outgoing bubble", "Messages", "global.primary", "--cl-bubble-mine", { role: "bubbleOut", usedIn: ["Chat / Conversation"], reusable: true }),
    t("chat.bubbleInText", "Incoming text", "Messages", "global.text", "--cl-text", { role: "onBubble", usedIn: ["Chat / Conversation"] }),
    t("chat.bubbleOutText", "Outgoing text", "Messages", null, "--cl-on-bubble-mine", { role: "onBubble", usedIn: ["Chat / Conversation"] }),
    t("chat.timeIn", "Incoming timestamp", "Messages", "global.muted", "--cl-muted", { role: "muted", usedIn: ["Chat / Conversation"] }),
    t("chat.timeOut", "Outgoing timestamp", "Messages", null, "--cl-on-bubble-mine-meta", { role: "onBubble", usedIn: ["Chat / Conversation"] }),
    t("chat.reaction", "Reaction", "Messages", "global.surface", "--cl-elevated", { role: "surface", usedIn: ["Chat / Conversation"], reusable: true }),
    t("chat.composer", "Composer background", "Composer", "global.surface", "--cl-composer-bg", { role: "surface", usedIn: ["Chat"] }),
    t("chat.composerInput", "Composer input", "Composer", "global.text", "--cl-text", { role: "text", usedIn: ["Chat"] }),
    t("chat.composerPlaceholder", "Composer placeholder", "Composer", "global.muted", "--cl-placeholder", { role: "muted", usedIn: ["Chat"] }),
    t("chat.attach", "Attachment icon", "Composer", "global.muted", "--cl-icon", { role: "icon", usedIn: ["Chat"] }),
    t("chat.sticker", "Sticker icon", "Composer", "chat.attach", "--cl-icon", { role: "icon", usedIn: ["Chat"] }),
    t("chat.emoji", "Emoji icon", "Composer", "chat.attach", "--cl-icon", { role: "icon", usedIn: ["Chat"] }),
    t("chat.mic", "Microphone icon", "Composer", "chat.attach", "--cl-icon", { role: "icon", usedIn: ["Chat"] }),
    t("chat.send", "Send button", "Composer", "global.primary", "--cl-primary", { role: "button", usedIn: ["Chat"] }),
    t("chat.ticks", "Delivered indicator", "Messages", null, "--cl-on-bubble-mine-meta", { role: "onBubble", usedIn: ["Chat / Conversation"], reusable: true }),
    t("chat.ticksRead", "Read indicator", "Messages", "global.info", "--cl-cyan", { role: "accent", usedIn: ["Chat / Conversation"], reusable: true }),
  ],
  calls: [
    t("calls.bg", "Calls background", "Header", "global.surface", "--cl-pane", { role: "background", usedIn: ["Calls"] }),
    t("calls.header", "Header text", "Header", "global.text", "--cl-text", { role: "text", usedIn: ["Calls"] }),
    t("calls.headerIcon", "Header icon", "Header", "global.muted", "--cl-icon", { role: "icon", usedIn: ["Calls"] }),
    t("calls.create", "Create call card", "Create call", "global.surface", "--cl-pane", { role: "surface", usedIn: ["Calls"] }),
    t("calls.title", "Call title", "Create call", "global.text", "--cl-text", { role: "text", usedIn: ["Calls"] }),
    t("calls.desc", "Call description", "Create call", "global.muted", "--cl-muted", { role: "muted", usedIn: ["Calls"] }),
    t("calls.icon", "Create call icon", "Create call", "global.success", "--cl-online", { role: "icon", usedIn: ["Calls"] }),
    t("calls.section", "Section header", "Recent calls", "global.muted", "--cl-muted", { role: "muted", usedIn: ["Calls"] }),
    t("calls.row", "Call item", "Recent calls", "global.surface", "--cl-pane", { role: "surface", usedIn: ["Calls"] }),
    t("calls.name", "Caller name", "Recent calls", "global.text", "--cl-text", { role: "text", usedIn: ["Calls"] }),
    t("calls.time", "Timestamp", "Recent calls", "global.muted", "--cl-muted", { role: "muted", usedIn: ["Calls"] }),
    t("calls.incoming", "Incoming icon", "Recent calls", "global.success", "--cl-online", { role: "success", usedIn: ["Calls"] }),
    t("calls.outgoing", "Outgoing icon", "Recent calls", "global.muted", "--cl-muted", { role: "muted", usedIn: ["Calls"] }),
    t("calls.missed", "Missed call", "Recent calls", "global.error", "--cl-danger", { role: "error", usedIn: ["Calls"] }),
    t("calls.action", "Call action button", "Recent calls", "global.success", "--cl-online", { role: "success", usedIn: ["Calls"] }),
    t("calls.empty", "Empty state", "States", "global.muted", "--cl-muted", { role: "muted", usedIn: ["Calls"] }),
  ],
  status: [
    t("status.bg", "Status background", "Header", "global.surface", "--cl-pane", { role: "background", usedIn: ["Status"] }),
    t("status.header", "Header text", "Header", "global.text", "--cl-text", { role: "text", usedIn: ["Status"] }),
    t("status.section", "Section header", "Status list", "global.muted", "--cl-muted", { role: "muted", usedIn: ["Status"] }),
    t("status.mine", "My status", "My status", "global.surface", "--cl-pane", { role: "surface", usedIn: ["Status"] }),
    t("status.plus", "Add status button", "My status", "global.primary", "--cl-primary", { role: "button", usedIn: ["Status"] }),
    t("status.item", "Status item", "Status list", "global.surface", "--cl-pane", { role: "surface", usedIn: ["Status"] }),
    t("status.name", "Status name", "Status list", "global.text", "--cl-text", { role: "text", usedIn: ["Status"] }),
    t("status.time", "Status timestamp", "Status list", "global.muted", "--cl-muted", { role: "muted", usedIn: ["Status"] }),
    t("status.ring", "Status ring", "Status list", "global.success", "--cl-online", { role: "success", usedIn: ["Status"] }),
    t("status.empty", "Empty state", "States", "global.muted", "--cl-muted", { role: "muted", usedIn: ["Status"] }),
    t("status.fab", "Create button", "Actions", "global.primary", "--cl-primary", { role: "button", usedIn: ["Status"] }),
  ],
  settings: [
    t("settings.bg", "Settings background", "Settings navigation", "global.background", "--cl-bg", { role: "background", usedIn: ["Settings"] }),
    t("settings.nav", "Sidebar", "Settings navigation", "global.surface", "--cl-pane", { role: "surface", usedIn: ["Settings"] }),
    t("settings.search", "Settings search", "Settings navigation", "global.surface", "--cl-composer-bg", { role: "surface", usedIn: ["Settings"] }),
    t("settings.back", "Back button", "Settings navigation", "global.muted", "--cl-icon", { role: "icon", usedIn: ["Settings"] }),
    t("settings.item", "Category text", "Settings navigation", "global.text", "--cl-text", { role: "text", usedIn: ["Settings"] }),
    t("settings.icon", "Category icon", "Settings navigation", "global.muted", "--cl-icon", { role: "icon", usedIn: ["Settings"] }),
    t("settings.navActive", "Active category", "Settings navigation", "global.primary", "--cl-primary", { role: "accent", usedIn: ["Settings"] }),
    t("settings.header", "Settings header", "Settings content", "global.text", "--cl-text", { role: "text", usedIn: ["Settings"] }),
    t("settings.desc", "Description", "Settings content", "global.muted", "--cl-muted", { role: "muted", usedIn: ["Settings"] }),
    t("settings.card", "Settings card", "Settings content", "global.surface", "--cl-pane", { role: "surface", usedIn: ["Settings"] }),
    t("settings.rowTitle", "Setting title", "Settings content", "global.text", "--cl-text", { role: "text", usedIn: ["Settings"] }),
    t("settings.toggle", "Toggle active", "Controls", "global.primary", "--cl-primary", { role: "success", usedIn: ["Settings"] }),
    t("settings.toggleOff", "Toggle track", "Controls", "global.border", "--cl-border", { role: "border", usedIn: ["Settings"] }),
    t("settings.radio", "Radio", "Controls", "global.primary", "--cl-primary", { role: "accent", usedIn: ["Settings"] }),
    t("settings.rowIcon", "Setting icon", "Settings content", "global.muted", "--cl-icon", { role: "icon", usedIn: ["Settings"] }),
    t("settings.rowValue", "Setting value", "Settings content", "global.muted", "--cl-muted", { role: "muted", usedIn: ["Settings"] }),
    t("settings.logout", "Logout", "Actions", "global.error", "--cl-danger", { role: "error", usedIn: ["Settings"] }),
    t("settings.error", "Error", "States", "global.error", "--cl-danger", { role: "error", usedIn: ["Settings"] }),
  ],
  profile: [
    t("profile.surface", "Profile surface", "Profile", "global.surface", "--cl-pane", { role: "surface", usedIn: ["Profile"] }),
    t("profile.name", "Display name", "Profile", "global.text", "--cl-text", { role: "text", usedIn: ["Profile"] }),
    t("profile.save", "Save button", "Profile", "global.primary", "--cl-primary", { role: "button", usedIn: ["Profile"] }),
    t("profile.action", "Row icon", "Profile", "global.primary", "--cl-primary", { role: "icon", usedIn: ["Profile"] }),
    t("profile.close", "Close button", "Profile", "global.muted", "--cl-icon", { role: "icon", usedIn: ["Profile"] }),
  ],
  contact: [
    t("contact.header", "Contact header", "Contact", "global.surface", "--cl-pane", { role: "surface", usedIn: ["Contact Details"] }),
    t("contact.name", "Contact name", "Contact", "global.text", "--cl-text", { role: "text", usedIn: ["Contact Details"] }),
    t("contact.action", "Quick action", "Contact", "global.primary", "--cl-primary", { role: "icon", usedIn: ["Contact Details"] }),
    t("contact.card", "Info card", "Contact", "global.surface", "--cl-pane", { role: "surface", usedIn: ["Contact Details"] }),
  ],
  media: [
    t("media.surface", "Gallery surface", "Media", "global.surface", "--cl-pane", { role: "surface", usedIn: ["Media"] }),
    t("media.tile", "Media tile", "Media", "global.background", "--cl-bg-2", { role: "surface", usedIn: ["Media"], reusable: true }),
    t("media.state", "Empty / error state", "Media", "global.muted", "--cl-muted", { role: "muted", usedIn: ["Media"] }),
  ],
  learn: [
    t("learn.pageBg", "Learn background", "Learn", "global.background", "--page-bg", { role: "background", usedIn: ["Help / Learn"] }),
    t("learn.card", "Technique card", "Learn", "global.surface", "--surface", { role: "surface", usedIn: ["Help / Learn"] }),
    t("learn.heading", "Technique heading", "Learn", "global.text", "--ink", { role: "text", usedIn: ["Help / Learn"] }),
    t("learn.link", "Back link", "Learn", "global.primary", "--primary", { role: "link", usedIn: ["Help / Learn"] }),
    t("learn.related", "Related card", "Learn", "global.surface", "--surface", { role: "surface", usedIn: ["Help / Learn"] }),
  ],
};

PAGE_TOKENS["settings-appearance"] = PAGE_TOKENS.settings;
PAGE_TOKENS["settings-privacy"] = PAGE_TOKENS.settings;
PAGE_TOKENS["settings-chats"] = PAGE_TOKENS.settings;
PAGE_TOKENS["settings-notifications"] = PAGE_TOKENS.settings;
PAGE_TOKENS["settings-storage"] = PAGE_TOKENS.settings;
PAGE_TOKENS["settings-help"] = PAGE_TOKENS.settings;

export const ALL_TOKENS = [
  ...GLOBAL_TOKENS,
  ...Object.entries(PAGE_TOKENS)
    .filter(([page]) => !page.startsWith("settings-"))
    .flatMap(([, list]) => list),
];

export const TOKEN_BY_ID = Object.fromEntries(ALL_TOKENS.map((item) => [item.id, item]));

export function inheritOptionLabel(token) {
  if (!token?.inherit) return null;
  const parent = TOKEN_BY_ID[token.inherit];
  return parent ? `Use ${parent.label}` : "Use shared token";
}

export function cssVarForToken(id) {
  return `--cl-t-${String(id).replace(/\./g, "-")}`;
}

export function tokensForPage(pageId) {
  if (pageId === "login" || pageId === "register" || pageId === "forgot" || pageId === "learn") {
    return PAGE_TOKENS[pageId] || [];
  }
  const nav = PAGE_TOKENS.chat.filter((token) => token.group === "Navigation" || token.group === "Badges");
  if (String(pageId).startsWith("settings")) return [...nav, ...PAGE_TOKENS.settings];
  if (pageId === "calls") return [...nav, ...PAGE_TOKENS.calls];
  if (pageId === "status") return [...nav, ...PAGE_TOKENS.status];
  if (pageId === "profile") return [...nav, ...PAGE_TOKENS.profile];
  if (pageId === "contact") return [...nav, ...PAGE_TOKENS.contact];
  if (pageId === "media") return [...nav, ...PAGE_TOKENS.media];
  return PAGE_TOKENS.chat;
}

export function groupsForTokens(list) {
  const groups = [];
  const seen = new Set();
  list.forEach((item) => {
    if (seen.has(item.group)) return;
    seen.add(item.group);
    groups.push(item.group);
  });
  return groups;
}

export function uniqueTokens(list) {
  const seen = new Set();
  return (list || []).filter((item) => {
    if (!item?.id || seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

export function searchThemeTokens(query, pageId = null) {
  const q = String(query || "").trim().toLowerCase();
  if (!q) return [];
  const pool = pageId ? uniqueTokens([...GLOBAL_TOKENS, ...tokensForPage(pageId)]) : ALL_TOKENS;
  return pool.filter(
    (item) =>
      item.id.toLowerCase().includes(q) ||
      item.label.toLowerCase().includes(q) ||
      item.group.toLowerCase().includes(q) ||
      (item.usedIn || []).some((path) => String(path).toLowerCase().includes(q))
  ).slice(0, 40);
}

export const USAGE_FILTERS = [
  { id: "All", label: "All" },
  { id: "background", label: "Backgrounds" },
  { id: "text", label: "Text" },
  { id: "button", label: "Buttons" },
  { id: "icon", label: "Icons" },
  { id: "input", label: "Inputs" },
  { id: "message", label: "Messages" },
  { id: "navigation", label: "Navigation" },
  { id: "border", label: "Borders" },
  { id: "state", label: "States" },
];

export function kindForToken(token) {
  if (token?.kind) return token.kind;
  if (token?.group === "Navigation") return "navigation";
  if (token?.group === "Messages") return "message";
  if (token?.group === "Form" || token?.group === "Composer") return /icon|send|mic|attach|emoji|sticker/i.test(token?.id || "") ? "icon" : "input";
  if (token?.group === "States" || token?.group === "Controls") return "state";
  const role = token?.role || inferTokenRole(token);
  if (role === "background" || role === "surface") return "background";
  if (role === "text" || role === "muted" || role === "onBubble" || role === "link") return "text";
  if (role === "button" || role === "primary" || role === "accent") return "button";
  if (role === "icon") return "icon";
  if (role === "border") return "border";
  if (role === "bubbleIn" || role === "bubbleOut") return "message";
  if (role === "error" || role === "success" || role === "warning") return "state";
  return "background";
}

export function tokenMatchesFilter(token, filter) {
  if (!filter || filter === "All") return true;
  return kindForToken(token) === filter;
}

export function pageUsageStats(pageId, overrides = {}) {
  const components = tokensForPage(pageId);
  const custom = components.filter((token) => overrides[token.id]).length;
  return {
    components: components.length,
    custom,
    inherited: components.length - custom,
  };
}

export function pageLabel(pageId) {
  return PREVIEW_PAGES.find((item) => item.id === pageId)?.label || pageId || "Page";
}

export function propertyLabel(token) {
  const role = token?.role || "";
  if (role === "background" || role === "surface" || role === "bubbleIn" || role === "bubbleOut") return "Background";
  if (role === "text" || role === "muted" || role === "onBubble") return "Text";
  if (role === "icon") return "Icon";
  if (role === "border") return "Border";
  if (role === "button" || role === "link") return "Fill";
  return "Color";
}

export function searchPageTokens(query, pageId) {
  const q = String(query || "").trim().toLowerCase();
  const list = uniqueTokens([...GLOBAL_TOKENS, ...tokensForPage(pageId)]);
  if (!q) return list;
  return list.filter(
    (item) =>
      item.id.toLowerCase().includes(q) ||
      item.label.toLowerCase().includes(q) ||
      item.group.toLowerCase().includes(q) ||
      (item.usedIn || []).some((path) => String(path).toLowerCase().includes(q))
  );
}

export const TOKEN_SELECTORS = [
  { id: "login.signIn", selector: ".cl-login-form .cl-btn.primary, .cl-btn.primary" },
  { id: "login.create", selector: ".cl-login-form .cl-btn.secondary, .cl-btn.secondary" },
  { id: "login.google", selector: ".btn.google, .cl-google-btn" },
  { id: "login.link", selector: ".cl-forgot, .cl-field-forgot, a.forgot, a[href='/forgot-password']" },
  { id: "login.eye", selector: ".cl-eye-btn" },
  { id: "login.inputIcon", selector: ".cl-input-icon" },
  { id: "login.label", selector: ".cl-field label, .cl-label-row label" },
  { id: "login.username", selector: "#username, .cl-field:has(#username)" },
  { id: "login.password", selector: "#password, .cl-field:has(#password)" },
  { id: "login.inputBg", selector: ".cl-field .cl-input-wrap, .cl-field input" },
  { id: "login.fieldError", selector: ".cl-field-error" },
  { id: "login.error", selector: ".cl-alert" },
  { id: "login.heading", selector: ".cl-login-head h2" },
  { id: "login.cardCopy", selector: ".cl-login-head p" },
  { id: "login.heroTitle", selector: ".hero-title" },
  { id: "login.copy", selector: ".hero-copy" },
  { id: "login.heroHint", selector: ".hero-spec-hint" },
  { id: "login.previewOut", selector: ".hero-msg.out" },
  { id: "login.previewIn", selector: ".hero-msg.in" },
  { id: "login.previewBar", selector: ".hero-preview-bar" },
  { id: "login.preview", selector: ".hero-preview" },
  { id: "login.featureValue", selector: ".hero-spec-value" },
  { id: "login.featureLabel", selector: ".hero-spec-label" },
  { id: "login.feature", selector: ".hero-spec-btn" },
  { id: "login.divider", selector: ".cl-divider" },
  { id: "login.logoText", selector: ".brand-wordmark, .brand-cipher, .brand-link" },
  { id: "login.brand", selector: ".mobile-brand, .brand-row, .brand-logo" },
  { id: "login.badge", selector: ".cl-login-icon" },
  { id: "login.card", selector: ".cl-login-card" },
  { id: "login.footer", selector: ".security-footer, .cl-security-footer, footer" },
  { id: "login.glow", selector: ".bg-glow.purple, .bg-glow" },
  { id: "login.pageBg", selector: ".login-page" },
  { id: "register.submit", selector: ".cl-reg-submit, .auth-form .btn.primary, .auth-card .btn.primary" },
  { id: "register.link", selector: ".cl-reg-switch a, .switch a" },
  { id: "register.alert", selector: ".register-page .cl-alert, .auth-form .alert" },
  { id: "register.input", selector: ".register-page .cl-field input, .auth-form input" },
  { id: "register.label", selector: ".register-page .cl-field label, .auth-form label span" },
  { id: "register.heading", selector: ".cl-reg-card-head h2, .auth-card h2" },
  { id: "register.title", selector: ".cl-reg-title, .auth-hero h1" },
  { id: "register.kicker", selector: ".cl-reg-kicker, .kicker" },
  { id: "register.brand", selector: ".cl-reg-brand, .topnav-brand" },
  { id: "register.nav", selector: ".cl-reg-header, .topnav" },
  { id: "register.card", selector: ".cl-reg-card, .auth-card" },
  { id: "register.pageBg", selector: ".register-page, .auth-page" },
  { id: "forgot.signin", selector: ".btn.signin" },
  { id: "forgot.create", selector: ".btn.microsoft" },
  { id: "forgot.body", selector: ".forgot-body" },
  { id: "forgot.heading", selector: ".login-card-head h2" },
  { id: "forgot.brand", selector: ".forgot-panel .brand-wordmark, .forgot-panel .brand-row" },
  { id: "forgot.card", selector: ".login-card" },
  { id: "forgot.footer", selector: ".login-page.compact .security-footer" },
  { id: "nav.chat", selector: '.cl-rail button[aria-label="Chat"]' },
  { id: "nav.calls", selector: '.cl-rail button[aria-label="Call"]' },
  { id: "nav.status", selector: '.cl-rail button[aria-label="Status"]' },
  { id: "nav.media", selector: '.cl-rail button[aria-label="Media"]' },
  { id: "nav.settings", selector: '.cl-rail button[aria-label="Settings"]' },
  { id: "nav.profile", selector: ".cl-rail-avatar" },
  { id: "nav.badge", selector: ".cl-rail-badge" },
  { id: "nav.iconActive", selector: ".cl-rail button.active" },
  { id: "nav.icon", selector: ".cl-rail button" },
  { id: "nav.rail", selector: ".cl-rail" },
  { id: "chat.send", selector: ".cl-composer-ico.send" },
  { id: "chat.mic", selector: ".cl-composer-ico.mic" },
  { id: "chat.sticker", selector: '.cl-composer-ico[aria-label="Stickers"]' },
  { id: "chat.emoji", selector: '.cl-composer-ico[aria-label="Emoji and GIFs"]' },
  { id: "chat.ticksRead", selector: ".cl-ticks.read" },
  { id: "chat.ticks", selector: ".cl-ticks" },
  { id: "chat.attach", selector: '.cl-composer-ico[aria-label="Attach"]' },
  { id: "chat.composerPlaceholder", selector: ".cl-composer input" },
  { id: "chat.composerInput", selector: ".cl-composer input" },
  { id: "chat.composer", selector: ".cl-composer" },
  { id: "chat.reaction", selector: ".cl-msg-reactions" },
  { id: "chat.timeOut", selector: ".cl-msg.mine .cl-msg-meta" },
  { id: "chat.timeIn", selector: ".cl-msg.theirs .cl-msg-meta" },
  { id: "chat.bubbleOutText", selector: ".cl-msg.mine .cl-msg-text" },
  { id: "chat.bubbleInText", selector: ".cl-msg.theirs .cl-msg-text" },
  { id: "chat.bubbleOut", selector: ".cl-msg.mine" },
  { id: "chat.bubbleIn", selector: ".cl-msg.theirs" },
  { id: "chat.dayChip", selector: ".cl-day-chip" },
  { id: "chat.searchPlaceholder", selector: ".cl-search input" },
  { id: "chat.searchText", selector: ".cl-search input" },
  { id: "chat.searchIcon", selector: ".cl-search svg" },
  { id: "chat.search", selector: ".cl-search" },
  { id: "chat.unread", selector: ".cl-unread" },
  { id: "chat.lastMessage", selector: ".cl-contact-bottom em" },
  { id: "chat.contactName", selector: ".cl-contact-top strong" },
  { id: "chat.avatar", selector: ".cl-pane .cl-avatar" },
  { id: "chat.itemActive", selector: ".cl-contact.active" },
  { id: "chat.archived", selector: ".cl-archived-row" },
  { id: "chat.add", selector: ".cl-filter-add" },
  { id: "chat.tabActive", selector: ".cl-filter-tabs button.active" },
  { id: "chat.tab", selector: ".cl-filter-tabs button" },
  { id: "chat.newChat", selector: '.cl-pane-header .cl-icon-btn[aria-label="New chat"]' },
  { id: "chat.logo", selector: ".cl-pane-title.brand-wordmark, .cl-pane-title" },
  { id: "chat.headerStatus", selector: ".cl-thread-status" },
  { id: "chat.headerName", selector: ".cl-thread-identity strong" },
  { id: "chat.headerIcon", selector: ".cl-thread-actions .cl-icon-btn" },
  { id: "chat.header", selector: ".cl-thread-header" },
  { id: "chat.wallpaper", selector: ".cl-conversation-wallpaper, .cl-conversation" },
  { id: "chat.pane", selector: ".cl-pane" },
  { id: "calls.title", selector: ".cl-wa-create-call strong" },
  { id: "calls.desc", selector: ".cl-wa-create-call small" },
  { id: "calls.create", selector: ".cl-wa-create-call" },
  { id: "calls.headerIcon", selector: ".cl-wa-calls .cl-wa-pane-actions .cl-icon-btn" },
  { id: "calls.section", selector: ".cl-wa-calls .cl-wa-section" },
  { id: "calls.name", selector: ".cl-wa-calls .cl-wa-row strong" },
  { id: "calls.time", selector: ".cl-wa-calls .cl-wa-row-sub" },
  { id: "calls.incoming", selector: ".cl-wa-call-arrow.in" },
  { id: "calls.outgoing", selector: ".cl-wa-call-arrow.out" },
  { id: "calls.missed", selector: ".cl-wa-row strong.missed, .cl-wa-call-arrow.missed" },
  { id: "calls.icon", selector: ".cl-wa-create-call-ico" },
  { id: "calls.row", selector: ".cl-wa-calls .cl-wa-row" },
  { id: "calls.bg", selector: ".cl-wa-calls" },
  { id: "status.fab", selector: ".cl-wa-fab" },
  { id: "status.section", selector: ".cl-wa-status .cl-wa-section" },
  { id: "status.mine", selector: ".cl-wa-my-status" },
  { id: "status.name", selector: ".cl-wa-status .cl-wa-row-main strong" },
  { id: "status.time", selector: ".cl-wa-status .cl-wa-row-sub" },
  { id: "status.item", selector: ".cl-wa-status .cl-wa-row" },
  { id: "status.bg", selector: ".cl-wa-status" },
  { id: "settings.search", selector: ".cl-set-search" },
  { id: "settings.back", selector: ".cl-set-back, .cl-set-close" },
  { id: "settings.desc", selector: ".cl-set-content-head p" },
  { id: "settings.rowValue", selector: ".cl-set-row-value" },
  { id: "settings.rowIcon", selector: ".cl-set-row-ico" },
  { id: "settings.rowTitle", selector: ".cl-set-row strong, .cl-set-card strong" },
  { id: "settings.radio", selector: ".cl-set-radio" },
  { id: "settings.error", selector: ".cl-set-error" },
  { id: "settings.icon", selector: ".cl-set-nav-item svg" },
  { id: "settings.bg", selector: ".cl-settings-shell, .cl-settings, .cl-set-shell" },
  { id: "settings.item", selector: ".cl-set-nav-item" },
  { id: "settings.toggleOff", selector: ".cl-set-toggle-ui" },
  { id: "calls.action", selector: ".cl-wa-redial" },
  { id: "calls.header", selector: ".cl-wa-calls .cl-wa-pane-top h2" },
  { id: "calls.empty", selector: ".cl-wa-calls .cl-wa-empty" },
  { id: "status.plus", selector: ".cl-wa-status-plus" },
  { id: "status.ring", selector: ".cl-wa-status-avatar-wrap.unread, .cl-wa-status-avatar-wrap.mine" },
  { id: "status.header", selector: ".cl-wa-status .cl-wa-pane-top h2" },
  { id: "status.empty", selector: ".cl-wa-status .cl-wa-empty" },
  { id: "settings.navActive", selector: ".cl-set-nav-item.active" },
  { id: "settings.logout", selector: ".cl-set-logout" },
  { id: "settings.toggle", selector: ".cl-set-toggle, .cl-set-toggle-ui, .toggle" },
  { id: "settings.card", selector: ".cl-set-card" },
  { id: "settings.header", selector: ".cl-set-main-bar h2, .cl-set-content-head h2" },
  { id: "settings.nav", selector: ".cl-set-nav" },
  { id: "profile.save", selector: ".cl-profile-save" },
  { id: "profile.close", selector: ".cl-profile-close" },
  { id: "profile.name", selector: ".cl-prof-name, .cl-profile-hero h2, .cl-profile h2" },
  { id: "profile.action", selector: ".cl-prof-row-ico" },
  { id: "profile.surface", selector: ".cl-profile-page, .cl-profile, .cl-prof-card" },
  { id: "contact.card", selector: ".cl-contact-card" },
  { id: "contact.name", selector: ".cl-contact-name, .cl-contact-hero h2" },
  { id: "contact.action", selector: ".cl-contact-quick-btn, .cl-contact-quick-ico, .cl-contact-ico" },
  { id: "contact.header", selector: ".cl-contact-panel, .cl-contact-hero" },
  { id: "media.tile", selector: ".cl-gallery-tile, .cl-gallery-item" },
  { id: "media.state", selector: ".cl-gallery-state" },
  { id: "media.surface", selector: ".cl-gallery-modal-card, .cl-gallery" },
  { id: "learn.related", selector: ".technique-related-card" },
  { id: "learn.link", selector: ".technique-back" },
  { id: "learn.heading", selector: ".technique-card h1" },
  { id: "learn.card", selector: ".technique-card" },
];

export function pageIdForToken(tokenId) {
  if (!tokenId) return null;
  const id = String(tokenId);
  if (id.startsWith("global.")) return null;
  const prefix = id.split(".")[0];
  if (prefix === "nav") return "chat";
  if (prefix === "login") return "login";
  if (prefix === "register") return "register";
  if (prefix === "forgot") return "forgot";
  if (prefix === "chat") return "chat";
  if (prefix === "calls") return "calls";
  if (prefix === "status") return "status";
  if (prefix === "settings") return "settings";
  if (prefix === "profile") return "profile";
  if (prefix === "contact") return "contact";
  if (prefix === "media") return "media";
  if (prefix === "learn") return "learn";
  return null;
}

export function tokenBelongsToPage(tokenId, pageId) {
  if (!tokenId) return false;
  if (tokenId.startsWith("global.")) return true;
  const page = pageIdForToken(tokenId);
  if (pageId === page) return true;
  if (String(pageId).startsWith("settings") && tokenId.startsWith("settings.")) return true;
  if (tokenId.startsWith("nav.") && ["chat", "calls", "status", "settings", "profile", "contact", "media"].some((id) => String(pageId).startsWith(id) || pageId === id)) {
    return true;
  }
  if (String(pageId).startsWith("settings") && page === "settings") return true;
  return false;
}

export function findTokenFromTarget(target, pageId) {
  if (!target?.closest) return null;
  for (const item of TOKEN_SELECTORS) {
    if (!tokenBelongsToPage(item.id, pageId)) continue;
    try {
      if (target.closest(item.selector)) return item.id;
    } catch {
      /* ignore invalid selectors */
    }
  }
  return null;
}

const TOKEN_TYPE_ROLES = {
  outgoingBackground: "bubbleOut",
  incomingBackground: "bubbleIn",
  outgoingText: "onBubble",
  incomingText: "onBubble",
  background: "background",
  surface: "surface",
  text: "text",
  muted: "muted",
  border: "border",
  button: "button",
  icon: "icon",
  success: "success",
  error: "error",
  warning: "warning",
  accent: "accent",
  primary: "primary",
  link: "link",
};

const COMPONENT_TYPE_ROLES = {
  message: "bubbleOut",
  button: "button",
  icon: "icon",
  background: "background",
  text: "text",
  border: "border",
  input: "surface",
};

export function roleFromTypes(componentType, tokenType) {
  return TOKEN_TYPE_ROLES[tokenType] || COMPONENT_TYPE_ROLES[componentType] || null;
}

function tokenHaystack(token) {
  if (typeof token === "string") {
    const known = TOKEN_BY_ID[token];
    return `${token} ${known?.label || ""} ${known?.group || ""}`.toLowerCase();
  }
  return `${token?.id || ""} ${token?.label || ""} ${token?.group || ""}`.toLowerCase();
}

export function inferTokenRole(token, extras = {}) {
  if (extras.tokenType || extras.componentType) {
    const mapped = roleFromTypes(extras.componentType, extras.tokenType);
    if (mapped) return mapped;
  }
  if (typeof token === "string" && TOKEN_BY_ID[token]?.role) return TOKEN_BY_ID[token].role;
  if (token && typeof token === "object" && token.role) return token.role;
  const hay = tokenHaystack(token);
  if (/error|missed|logout|danger/.test(hay)) return "error";
  if (/warning/.test(hay)) return "warning";
  if (/success|online|status ring|status icon/.test(hay)) return "success";
  if (/outgoing timestamp|timeout|on-bubble-mine-meta/.test(hay)) return "onBubble";
  if (/incoming timestamp|timein/.test(hay)) return "muted";
  if (/outgoing text|bubbleouttext|on-bubble/.test(hay)) return "onBubble";
  if (/incoming text|bubbleintext/.test(hay)) return "onBubble";
  if (/outgoing message|bubbleout/.test(hay)) return "bubbleOut";
  if (/incoming message|bubblein/.test(hay)) return "bubbleIn";
  if (/placeholder|muted|footer|empty|copy|description|secondary text|search text/.test(hay)) return "muted";
  if (/border|divider|inputborder|toggle off/.test(hay)) return "border";
  if (/icon|attach|nav icon|settings icon/.test(hay)) return "icon";
  if (/link|forgot/.test(hay)) return "link";
  if (/button|sign in|signin|send|submit|toggle|plus|action|google|create account/.test(hay)) return "button";
  if (/badge|glow|accent|focus|active/.test(hay)) return "accent";
  if (/primary/.test(hay)) return "primary";
  if (/heading|text|name|header|logo text/.test(hay) && !/background|bg|surface|card|pane|search background/.test(hay)) {
    return "text";
  }
  if (/background|pagebg|wallpaper|overlay/.test(hay)) return "background";
  if (/surface|card|pane|composer|search|row|tile|item(?! active)/.test(hay)) return "surface";
  if (/secondary/.test(hay)) return "accent";
  return "accent";
}

export function dependentsOf(tokenId) {
  if (!tokenId) return [];
  return ALL_TOKENS.filter((item) => item.inherit === tokenId);
}

export function usageForToken(tokenId, overrides = {}) {
  const token = TOKEN_BY_ID[tokenId];
  if (!token) return [];
  const used = [];
  dependentsOf(tokenId).forEach((item) => {
    if (!overrides[item.id]) used.push(item);
  });
  return used;
}

export const THEME_USAGE_ITEMS = [
  { key: "Primary", tokenId: "global.primary", cssVar: "--cl-primary" },
  { key: "Secondary", tokenId: "global.secondary", cssVar: "--color-secondary" },
  { key: "Background", tokenId: "global.background", cssVar: "--cl-bg" },
  { key: "Surface", tokenId: "global.surface", cssVar: "--cl-pane" },
  { key: "Text", tokenId: "global.text", cssVar: "--cl-text" },
  { key: "Border", tokenId: "global.border", cssVar: "--cl-border" },
  { key: "Accent", tokenId: "global.accent", cssVar: "--cl-accent" },
];

export function contrastAgainstTokenId(token) {
  const id = typeof token === "string" ? token : token?.id || "";
  const role = inferTokenRole(token);
  if (role === "onBubble" && /out/i.test(id)) return "chat.bubbleOut";
  if (role === "onBubble" && /in/i.test(id)) return "chat.bubbleIn";
  if (role === "text" || role === "muted" || role === "icon" || role === "link") {
    if (id.startsWith("login.")) return "login.card";
    if (id.startsWith("chat.") || id.startsWith("nav.")) return "chat.pane";
    if (id.startsWith("settings.")) return "settings.card";
    return "global.surface";
  }
  if (role === "border") return "global.background";
  if (role === "background") return "global.text";
  if (role === "surface") return "global.background";
  return "global.background";
}
