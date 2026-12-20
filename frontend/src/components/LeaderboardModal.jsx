import { useEffect } from 'react';
import Avatar from './Avatar.jsx';
import { CloseIcon, StarIcon, TrophyIcon } from './Icons.jsx';
import { plural } from '../lib/format.js';

/**
 * Leaderboard modal calculated from loaded posts.
 * Keeps MongoDB at the two required collections (users and posts).
 */
export default function LeaderboardModal({ open, entries, onClose }) {
  useEffect(() => {
    if (!open) return undefined;
    function onKeyDown(event) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="lb-title">
      <div className="card modal-sheet" onClick={(event) => event.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-wrap">
            <span className="modal-trophy" aria-hidden="true">
              <TrophyIcon size={18} />
            </span>
            <div>
              <h2 id="lb-title">Leaderboard</h2>
              <p className="modal-sub">Top contributors from the current feed</p>
            </div>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close leaderboard">
            <CloseIcon size={18} />
          </button>
        </div>

        {entries.length === 0 ? (
          <p className="modal-empty">No activity yet. Create a post to get started.</p>
        ) : (
          <ol className="lb-list">
            {entries.map((entry, index) => (
              <li key={entry.username} className={`lb-row ${index < 3 ? `rank-${index + 1}` : ''}`}>
                <span className="lb-rank">{index + 1}</span>
                <Avatar username={entry.username} size={36} ring />
                <div className="lb-meta">
                  <strong>@{entry.username}</strong>
                  <small>
                    {plural(entry.posts, 'post')} · {plural(entry.likesReceived, 'like')} ·{' '}
                    {plural(entry.commentsGiven, 'comment')}
                  </small>
                </div>
                <span className="lb-score">
                  <StarIcon size={12} />
                  {entry.score}
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
