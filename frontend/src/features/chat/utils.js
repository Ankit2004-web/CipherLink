export function formatTime(iso) {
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

export function formatClock(iso) {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

export function avatarHue(name = "") {
  let sum = 0;
  for (let i = 0; i < name.length; i += 1) sum += name.charCodeAt(i);
  return 250 + (sum % 40);
}

export function initials(name = "?") {
  return (name.trim()[0] || "?").toUpperCase();
}

export const EMOJIS = [
  "😀", "😂", "😍", "🥰", "😎", "🤔", "😢", "😡",
  "👍", "👎", "👏", "🙏", "🔥", "❤️", "💙", "✨",
  "🎉", "✅", "❌", "👀", "💯", "🤝", "😴", "🥳",
];

export const REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🙏"];
