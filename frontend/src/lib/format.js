/** "just now", "4m", "3h", "2d", then a short date. */
export function timeAgo(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const seconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (seconds < 45) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d`;
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

/** Deterministic avatar colour so a username always looks the same. */
const AVATAR_COLORS = [
  ['#6a5af9', '#4f7cff'],
  ['#f07167', '#f5a26f'],
  ['#2bb673', '#1f9d8f'],
  ['#8b5cf6', '#d946ef'],
  ['#0ea5e9', '#22d3ee'],
  ['#f59e0b', '#ef4444'],
];

export function avatarGradient(username = '') {
  let hash = 0;
  for (let i = 0; i < username.length; i += 1) {
    hash = (hash * 31 + username.charCodeAt(i)) % 9973;
  }
  const [from, to] = AVATAR_COLORS[hash % AVATAR_COLORS.length];
  return `linear-gradient(135deg, ${from}, ${to})`;
}

export function initials(username = '') {
  const clean = username.replace(/[^a-zA-Z0-9 ]/g, ' ').trim();
  if (!clean) return '?';
  const parts = clean.split(/\s+/);
  if (parts.length > 1) return (parts[0][0] + parts[1][0]).toUpperCase();
  // Single word: one letter reads cleaner than two ("M", not "ME").
  return clean[0].toUpperCase();
}

/** Plural helper: plural(1,'like') -> "1 like", plural(2,'like') -> "2 likes". */
export function plural(count, word) {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}
