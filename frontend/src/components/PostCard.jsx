import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Avatar from './Avatar.jsx';
import { CommentIcon, FlameIcon, HeartIcon, SendIcon } from './Icons.jsx';
import { plural, timeAgo } from '../lib/format.js';

/**
 * Single post card: author info, text/image, liked-by usernames, instant
 * like/comment buttons, and inline comment thread.
 */
export default function PostCard({ post, canInteract, isTopPost = false, currentUsername, onLike, onComment }) {
  const [showCommentBox, setShowCommentBox] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [lightbox, setLightbox] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!lightbox) return undefined;
    function onKeyDown(event) {
      if (event.key === 'Escape') setLightbox(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightbox]);

  async function submitComment(event) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    setDraft('');
    try {
      await onComment(post, text);
    } catch {
      setDraft(text);
    } finally {
      setSending(false);
    }
  }

  const collapsed = !expanded && post.comments.length > 3;
  const visibleComments = collapsed ? post.comments.slice(-2) : post.comments;
  const hiddenCount = post.comments.length - visibleComments.length;
  const isMine = currentUsername && post.author.username.toLowerCase() === currentUsername.toLowerCase();

  return (
    <article className={`card post ${isTopPost ? 'post-featured' : ''}`}>
      {isTopPost && (
        <div className="post-eyebrow">
          <FlameIcon size={13} />
          <span>Top Post</span>
        </div>
      )}

      <header className="post-head">
        <Avatar username={post.author.username} size={44} ring />
        <div className="post-meta">
          <div className="post-author-row">
            <span className="post-author">{post.author.username}</span>
            {isMine && <span className="author-badge">You</span>}
          </div>
          <span className="post-handle">
            @{post.author.username} · {timeAgo(post.createdAt)}
          </span>
        </div>
        {post.image && <span className="post-type-tag">Photo</span>}
      </header>

      {post.text && <p className="post-body">{post.text}</p>}

      {post.image && (
        <button
          type="button"
          className="post-image-wrap"
          onClick={() => setLightbox(true)}
          aria-label="Open full-size image"
        >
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
          <HeartIcon filled={post.likedByMe} size={19} />
          <span>{post.likesCount > 0 ? plural(post.likesCount, 'like') : 'Like'}</span>
        </button>
        <button
          type="button"
          className={`action-btn ${showCommentBox ? 'active' : ''}`}
          onClick={() => setShowCommentBox((open) => !open)}
        >
          <CommentIcon size={19} />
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
                id={`comment-${post.id}`}
                name="comment"
                className="input input-pill"
                placeholder="Write a comment…"
                value={draft}
                maxLength={500}
                onChange={(event) => setDraft(event.target.value)}
                aria-label="Comment"
              />
              <button
                type="submit"
                className="btn btn-primary btn-icon"
                disabled={!draft.trim() || sending}
                aria-label="Send comment"
              >
                <SendIcon size={16} />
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
          <button
            type="button"
            className="lightbox-close"
            onClick={() => setLightbox(false)}
            aria-label="Close image"
          >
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
