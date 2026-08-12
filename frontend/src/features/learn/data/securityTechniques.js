export const SECURITY_TECHNIQUES = {
  cipher: {
    id: "cipher",
    slug: "aes-256-gcm",
    label: "Cipher",
    value: "AES-256-GCM",
    title: "AES-256-GCM — locking your message",
    summary:
      "Think of this as a very strong digital lock on the words you send. Only someone with the right key can open it and read the message.",
    body: "When you send a chat in CipherLink, your message is not stored or sent as plain readable text. AES-256-GCM scrambles it into secret code first. “AES-256” means the lock uses a very large secret key (hard for outsiders to guess). “GCM” means the system also checks that nobody changed the message on the way — like a seal on an envelope.",
    points: [
      "Your message becomes unreadable gibberish to anyone without the key.",
      "If someone tries to alter the locked message, CipherLink can detect that and reject it.",
      "This is the same family of strong encryption used widely in modern apps and websites.",
      "In short: it protects what you wrote, not just who you are.",
    ],
    howItWorks: [
      "You type a normal message, like “See you at 5.”",
      "CipherLink locks that text with AES-256-GCM before sending.",
      "Your friend unlocks it on their side with the matching key and reads the original words.",
      "Anyone watching the network only sees locked data, not your real message.",
    ],
  },
  keywrap: {
    id: "keywrap",
    slug: "rsa-oaep",
    label: "Key wrap",
    value: "RSA-OAEP",
    title: "RSA-OAEP — safely sharing the key",
    summary:
      "If AES is the lock on your message, RSA-OAEP is how CipherLink safely hands the key to the right person — and only them.",
    body: "A lock is only useful if the right person gets the key. RSA-OAEP is a public-key method: everyone can have a “mailbox slot” (public key) that others use to send them a sealed key, but only the owner has the private opener. CipherLink uses this so the secret AES key for a chat is delivered safely, without putting that key on the open internet.",
    points: [
      "Public key = anyone can put a sealed key into your mailbox.",
      "Private key = only you can open that mailbox and take the key out.",
      "So the chat lock key reaches your friend securely, even over a public network.",
      "RSA-OAEP is a careful packing method so the sealed key is harder to attack than older RSA styles.",
    ],
    howItWorks: [
      "CipherLink creates a message lock key (AES) for the chat content.",
      "That lock key is sealed with your friend’s public key (RSA-OAEP).",
      "Only your friend’s private key can unwrap it.",
      "Once unwrapped on their device, they can unlock and read the AES-encrypted message.",
    ],
  },
  scope: {
    id: "scope",
    slug: "private-chats",
    label: "Scope",
    value: "Private chats",
    title: "Private chats — who can talk to whom",
    summary:
      "CipherLink is built for private one-to-one conversations, not public posts that anyone can scroll through.",
    body: "Some apps are like town squares: posts and chats can be seen by many people. CipherLink is more like a locked room for two people. You sign in, choose someone you know, and talk privately. There is no public feed. That design choice matters because encryption works best when messages are meant for a clear recipient — not broadcast to the world.",
    points: [
      "No public timeline where strangers can browse your conversations.",
      "Chats are tied to signed-in users, so messages go to a specific person.",
      "Private by default: the product is shaped around confidential messaging.",
      "Encryption (AES + RSA) and private chat scope work together to protect both content and audience.",
    ],
    howItWorks: [
      "You log in so CipherLink knows who you are.",
      "You open a chat with one contact — not a public channel.",
      "Messages are encrypted for that conversation.",
      "Only the intended people in that private chat can unlock and read them.",
    ],
  },
};

export const SECURITY_TECHNIQUE_LIST = Object.values(SECURITY_TECHNIQUES);

export function getTechniqueBySlug(slug) {
  return SECURITY_TECHNIQUE_LIST.find((item) => item.slug === slug) || null;
}

export function getTechniqueById(id) {
  return SECURITY_TECHNIQUES[id] || null;
}
