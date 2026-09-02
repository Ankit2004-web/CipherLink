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

export function dayKey(iso) {
  try {
    const d = new Date(iso);
    return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  } catch {
    return "";
  }
}

export function formatDayLabel(iso) {
  try {
    const d = new Date(iso);
    const now = new Date();
    const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startMsg = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const diffDays = Math.round((startToday - startMsg) / 86400000);
    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "Yesterday";
    return d.toLocaleDateString([], { month: "numeric", day: "numeric", year: "numeric" });
  } catch {
    return "";
  }
}

export function avatarHue(name = "") {
  let sum = 0;
  for (let i = 0; i < name.length; i += 1) sum += name.charCodeAt(i);
  return 255 + (sum % 18);
}

export function initials(name = "?") {
  return (name.trim()[0] || "?").toUpperCase();
}

export const EMOJIS = [
  "😀", "😂", "😍", "🥰", "😎", "🤔", "😢", "😡",
  "👍", "👎", "👏", "🙏", "🔥", "❤️", "💙", "✨",
  "🎉", "✅", "❌", "👀", "💯", "🤝", "😴", "🥳",
];

export const EMOJI_CATEGORIES = [
  {
    id: "smileys",
    label: "Smileys",
    items: [
      "😀", "😃", "😄", "😁", "😅", "😂", "🤣", "😊", "😇", "🙂", "😉", "😍", "🥰", "😘",
      "😗", "😚", "😋", "😜", "🤪", "😝", "🤑", "🤗", "🤭", "🤫", "🤔", "🤐", "🤨", "😐",
      "😑", "😶", "😏", "😒", "🙄", "😬", "😮", "😯", "😲", "😳", "🥺", "😢", "😭", "😤",
      "😠", "😡", "🤬", "😈", "👿", "💀", "☠️", "💩", "🤡", "👹", "👺", "👻", "👽", "🤖",
    ],
  },
  {
    id: "gestures",
    label: "Gestures",
    items: [
      "👋", "🤚", "🖐", "✋", "🖖", "👌", "🤌", "🤏", "✌️", "🤞", "🤟", "🤘", "🤙", "👈",
      "👉", "👆", "👇", "☝️", "👍", "👎", "✊", "👊", "🤛", "🤜", "👏", "🙌", "👐", "🤲",
      "🤝", "🙏", "💪", "🦾", "💅", "🤳", "💃", "🕺", "Leg‍♀️", "🏃", "🧘", "🧗",
    ],
  },
  {
    id: "hearts",
    label: "Hearts",
    items: [
      "❤️", "🧡", "💛", "💚", "💙", "💜", "🖤", "🤍", "🤎", "💔", "❣️", "💕", "💞", "💓",
      "💗", "💖", "💘", "💝", "💟", "☮️", "✝️", "☪️", "🕉", "☸️", "✡️", "🔯", "🕎", "☯️",
      "☦️", "🛐", "⛎", "♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓",
    ],
  },
  {
    id: "animals",
    label: "Animals",
    items: [
      "🐶", "🐱", "🐭", "🐹", "🐰", "🦊", "🐻", "🐼", "🐨", "🐯", "🦁", "🐮", "🐷", "🐸",
      "🐵", "🙈", "🙉", "🙊", "🐒", "🐔", "🐧", "🐦", "🐤", "🦆", "🦅", "🦉", "🦇", "🐺",
      "🐗", "🐴", "🦄", "🐝", "🪱", "🐛", "🦋", "🐌", "🐞", "🐜", "🪰", "🪲", "🪳", "🦟",
    ],
  },
  {
    id: "food",
    label: "Food",
    items: [
      "🍎", "🍐", "🍊", "🍋", "🍌", "🍉", "🍇", "🍓", "🫐", "🍈", "🍒", "🍑", "🥭", "🍍",
      "🥥", "🥝", "🍅", "🍆", "🥑", "🥦", "🥬", "🥒", "🌶", "🫑", "🌽", "🥕", "🫒", "🧄",
      "🧅", "🥔", "🍠", "🥐", "🥯", "🍞", "🥖", "🥨", "🧀", "🥚", "🍳", "🧈", "🥞", "🧇",
    ],
  },
  {
    id: "activity",
    label: "Activity",
    items: [
      "⚽️", "🏀", "🏈", "⚾️", "🥎", "🎾", "🏐", "🏉", "🥏", "🎱", "🪀", "🏓", "🏸", "🏒",
      "🏑", "🥍", "🏏", "🪃", "🥅", "⛳️", "🪁", "🏹", "🎣", "🤿", "🥊", "🥋", "🎽", "🛹",
      "🛼", "🛷", "⛸", "🥌", "🎿", "⛷", "🏂", "🪂", "🏋️", "🤼", "🤸", "⛹️", "🤺", "🤾",
    ],
  },
  {
    id: "objects",
    label: "Objects",
    items: [
      "⌚️", "📱", "💻", "⌨️", "🖥", "🖨", "🖱", "🖲", "🕹", "🗜", "💾", "💿", "📷", "📸",
      "📹", "🎥", "📽", "🎞", "📞", "☎️", "📟", "📠", "📺", "📻", "🎙", "🎚", "🎛", "🧭",
      "⏱", "⏲", "⏰", "🕰", "⌛️", "⏳", "📡", "🔋", "🔌", "💡", "🔦", "🕯", "🪔", "🧯",
    ],
  },
];

export const STICKER_PACKS = [
  {
    id: "classic",
    label: "Classic",
    stickers: ["😂", "🤣", "😅", "😆", "😊", "😍", "🥰", "😘", "😜", "🤪", "😎", "🤓", "🧐", "🥳", "😤", "😭"],
  },
  {
    id: "react",
    label: "React",
    stickers: ["👍", "👎", "👏", "🙌", "🤝", "🙏", "💪", "🔥", "✨", "⭐️", "💯", "✅", "❌", "🎉", "🥳", "👀"],
  },
  {
    id: "love",
    label: "Love",
    stickers: ["❤️", "🧡", "💛", "💚", "💙", "💜", "🖤", "🤍", "💕", "💞", "💓", "💗", "💖", "💘", "💝", "❣️"],
  },
  {
    id: "faces",
    label: "Faces",
    stickers: ["😺", "😸", "😹", "😻", "😼", "😽", "🙀", "😿", "😾", "🐶", "🐱", "🐭", "🐹", "🐰", "🦊", "🐻"],
  },
  {
    id: "mood",
    label: "Mood",
    stickers: ["😴", "🥱", "😪", "😮‍💨", "🥵", "🥶", "🥴", "😵", "🤯", "🤠", "🥸", "😈", "👻", "💀", "🤖", "👽"],
  },
  {
    id: "foodie",
    label: "Foodie",
    stickers: ["🍕", "🍔", "🍟", "🌭", "🍿", "🧂", "🥓", "🥚", "🍳", "🧇", "🥞", "🧈", "🍞", "🥐", "🥨", "🥯"],
  },
];

export const GIF_TRENDING = [
  "happy", "lol", "love", "yes", "no", "wow", "clap", "dance", "cry", "fire", "ok", "thanks",
];

/** Local tagged GIF pack (no API key). Search matches tags. */
export const GIF_PACK = [
  { id: "g1", title: "Happy dance", tags: ["happy", "dance", "lol", "yes"], url: "https://media.giphy.com/media/111ebonMs90YLu/giphy.gif" },
  { id: "g2", title: "Thumbs up", tags: ["ok", "yes", "thanks", "clap"], url: "https://media.giphy.com/media/3o7abKhOpu0NwenH3O/giphy.gif" },
  { id: "g3", title: "Love hearts", tags: ["love", "heart", "cute"], url: "https://media.giphy.com/media/l0MYt5jPR6QX5pnqM/giphy.gif" },
  { id: "g4", title: "Clapping", tags: ["clap", "yes", "wow", "thanks"], url: "https://media.giphy.com/media/7rj2ZgttXXjAExS0YB/giphy.gif" },
  { id: "g5", title: "Mind blown", tags: ["wow", "omg", "fire"], url: "https://media.giphy.com/media/xT0xeJpnrWC4XWblEk/giphy.gif" },
  { id: "g6", title: "Crying laugh", tags: ["lol", "happy", "cry", "funny"], url: "https://media.giphy.com/media/10JhviFuU2dRC/giphy.gif" },
  { id: "g7", title: "No no no", tags: ["no", "nope", "deny"], url: "https://media.giphy.com/media/6Q3q4b6f9X0YI/giphy.gif" },
  { id: "g8", title: "Yes excited", tags: ["yes", "happy", "wow", "ok"], url: "https://media.giphy.com/media/5GoVLqeAOo6PK/giphy.gif" },
  { id: "g9", title: "Thank you", tags: ["thanks", "love", "ok"], url: "https://media.giphy.com/media/osjgIQjR8Zg1W/giphy.gif" },
  { id: "g10", title: "Fire", tags: ["fire", "hot", "wow"], url: "https://media.giphy.com/media/l41lGvinEgARjB1vy/giphy.gif" },
  { id: "g11", title: "Sad cry", tags: ["cry", "sad", "no"], url: "https://media.giphy.com/media/ROF8OQvDgtXlW/giphy.gif" },
  { id: "g12", title: "Party", tags: ["dance", "happy", "lol", "party"], url: "https://media.giphy.com/media/l0MYt5jPR6QX5pnqM/giphy.gif" },
  { id: "g13", title: "Wave hello", tags: ["hi", "hello", "thanks", "ok"], url: "https://media.giphy.com/media/ASd0UJj7EdECQ/giphy.gif" },
  { id: "g14", title: "Facepalm", tags: ["no", "lol", "omg"], url: "https://media.giphy.com/media/XIqCQx02E1U9W/giphy.gif" },
  { id: "g15", title: "High five", tags: ["clap", "yes", "thanks", "ok"], url: "https://media.giphy.com/media/3oEjI6SIIHBdRxXI40/giphy.gif" },
  { id: "g16", title: "Applause", tags: ["clap", "wow", "thanks"], url: "https://media.giphy.com/media/l0MYuxPCjhwfZvx5m/giphy.gif" },
  { id: "g17", title: "Excited jump", tags: ["happy", "dance", "yes", "wow"], url: "https://media.giphy.com/media/Is1O1TWV0LEJi/giphy.gif" },
  { id: "g18", title: "Heart eyes", tags: ["love", "cute", "happy"], url: "https://media.giphy.com/media/3o7TKnx4f7q1YqF1YI/giphy.gif" },
  { id: "g19", title: "Shrug", tags: ["no", "ok", "lol"], url: "https://media.giphy.com/media/a5viI92PAU89q/giphy.gif" },
  { id: "g20", title: "Victory", tags: ["yes", "wow", "fire", "ok"], url: "https://media.giphy.com/media/3oz8xAFtqoOUUrshVk/giphy.gif" },
  { id: "g21", title: "Sleepy", tags: ["tired", "no", "ok"], url: "https://media.giphy.com/media/NTur7XlVDUdqM/giphy.gif" },
  { id: "g22", title: "Celebrate", tags: ["happy", "party", "dance", "yes"], url: "https://media.giphy.com/media/g9582DNuQppxC/giphy.gif" },
  { id: "g23", title: "Mic drop", tags: ["wow", "fire", "yes", "clap"], url: "https://media.giphy.com/media/26u4cqiYI30juCOGY/giphy.gif" },
  { id: "g24", title: "Hug", tags: ["love", "thanks", "cute", "happy"], url: "https://media.giphy.com/media/l41lFw057lAJQMwg0/giphy.gif" },
];

export function searchGifPack(query) {
  const q = (query || "").trim().toLowerCase();
  if (!q) return GIF_PACK.slice(0, 18);
  return GIF_PACK.filter(
    (g) =>
      g.title.toLowerCase().includes(q) ||
      g.tags.some((t) => t.includes(q) || q.includes(t))
  );
}

export const REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🙏"];
