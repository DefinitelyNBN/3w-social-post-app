import { useState } from 'react';
import { Link } from 'react-router-dom';
import Avatar from './Avatar.jsx';
import { CommentIcon, HeartIcon, SendIcon } from './Icons.jsx';
import { plural, timeAgo } from '../lib/format.js';

/**
 * One post in the feed: author, content, image, like/comment actions and the
 * comment thread. All state changes are applied by the parent (Feed) so the
 * optimistic updates stay in one place.
 */
export default function PostCard({ post, canInteract, onLike, onComment }) {
  const [showCommentBox, setShowCommentBox] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [lightbox, setLightbox] = useState(false);
  const [expanded, setExpanded] = useState(false);

  async function submitComment(event) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    setDraft('');
    try {
      await onComment(post, text);
    } catch {
      // Restore what they typed so a failed send does not lose the comment.
      setDraft(text);
    } finally {
      setSending(false);
    }
  }

  // Long threads stay compact: show the two newest until the reader asks for all.
  const collapsed = !expanded && post.comments.length > 3;
  const visibleComments = collapsed ? post.comments.slice(-2) : post.comments;
  const hiddenCount = post.comments.length - visibleComments.length;

  return (
    <article className="card post">
      <header className="post-head">
        <Avatar username={post.author.username} size={44} />
        <div className="post-meta">
          <span className="post-author">@{post.author.username}</span>
          <span className="post-time">{timeAgo(post.createdAt)}</span>
        </div>
      </header>

      {post.text && <p className="post-body">{post.text}</p>}

      {post.image && (
        <button type="button" className="post-image-wrap" onClick={() => setLightbox(true)} aria-label="Open image">
          <img className="post-image" src={post.image} alt={`Post by ${post.author.username}`} loading="lazy" />
        </button>
      )}

      {post.likesCount > 0 && (
        <p className="liked-by">
          Liked by <strong>{formatNames(post.likedBy)}</strong>
        </p>
      )}

      <div className="post-actions">
        <button
          type="button"
          className={`action-btn ${post.likedByMe ? 'liked' : ''}`}
          onClick={() => onLike(post)}
          aria-pressed={post.likedByMe}
        >
          <HeartIcon filled={post.likedByMe} />
          <span>{post.likesCount > 0 ? plural(post.likesCount, 'like') : 'Like'}</span>
        </button>
        <button
          type="button"
          className="action-btn"
          onClick={() => setShowCommentBox((open) => !open)}
        >
          <CommentIcon />
          <span>{post.commentsCount > 0 ? plural(post.commentsCount, 'comment') : 'Comment'}</span>
        </button>
      </div>

      {(post.comments.length > 0 || showCommentBox) && (
        <section className="comments">
          {hiddenCount > 0 && (
            <button type="button" className="comments-toggle" onClick={() => setExpanded(true)}>
              View all {post.commentsCount} comments
            </button>
          )}

          {visibleComments.map((comment) => (
            <div key={comment.id} className={`comment ${comment.pending ? 'pending' : ''}`}>
              <Avatar username={comment.username} size={28} />
              <div className="comment-bubble">
                <span className="comment-author">@{comment.username}</span>
                <p className="comment-text">{comment.text}</p>
              </div>
            </div>
          ))}

          {canInteract ? (
            <form className="comment-form" onSubmit={submitComment}>
              <input
                className="input"
                placeholder="Write a comment…"
                value={draft}
                maxLength={500}
                onChange={(event) => setDraft(event.target.value)}
                aria-label="Comment"
              />
              <button type="submit" className="btn btn-primary btn-icon" disabled={!draft.trim() || sending} aria-label="Send comment">
                <SendIcon />
              </button>
            </form>
          ) : (
            showCommentBox && (
              <p className="comment-login">
                <Link to="/login">Log in</Link> to join the conversation.
              </p>
            )
          )}
        </section>
      )}

      {lightbox && (
        <div className="lightbox" onClick={() => setLightbox(false)} role="dialog" aria-modal="true">
          <img src={post.image} alt={`Post by ${post.author.username}`} />
          <button type="button" className="lightbox-close" onClick={() => setLightbox(false)} aria-label="Close image">
            ×
          </button>
        </div>
      )}
    </article>
  );
}

/** "a, b and 2 others" so long like lists stay readable. */
function formatNames(names = []) {
  if (names.length <= 3) {
    if (names.length === 1) return `@${names[0]}`;
    return names.map((name) => `@${name}`).join(', ').replace(/, ([^,]*)$/, ' and $1');
  }
  return `${names.slice(0, 2).map((name) => `@${name}`).join(', ')} and ${names.length - 2} others`;
}
