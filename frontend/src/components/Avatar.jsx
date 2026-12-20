import { avatarGradient, initials } from '../lib/format.js';

/** Gradient initials avatar with optional outer ring. */
export default function Avatar({ username = '', size = 44, ring = false, className = '' }) {
  const inner = (
    <span
      className={`avatar ${className}`.trim()}
      style={{
        width: size,
        height: size,
        background: avatarGradient(username),
        fontSize: Math.round(size * 0.36),
      }}
      aria-hidden="true"
    >
      {initials(username)}
    </span>
  );

  if (!ring) return inner;
  return <span className="avatar-ring">{inner}</span>;
}
