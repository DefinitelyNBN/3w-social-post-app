import { avatarGradient, initials } from '../lib/format.js';

/** Gradient initials avatar — no image upload needed for a profile picture. */
export default function Avatar({ username = '', size = 44, className = '' }) {
  return (
    <span
      className={`avatar ${className}`.trim()}
      style={{
        width: size,
        height: size,
        background: avatarGradient(username),
        fontSize: Math.round(size * 0.34),
      }}
      aria-hidden="true"
    >
      {initials(username)}
    </span>
  );
}
