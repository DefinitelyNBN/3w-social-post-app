import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Composer from '../components/Composer.jsx';
import PostCard from '../components/PostCard.jsx';
import { useToast } from '../components/Toast.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';

const PAGE_SIZE = 8;

export default function Feed() {
  const { token, user, booting } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [posts, setPosts] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const sentinelRef = useRef(null);

  const loadFirstPage = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.listPosts({ limit: PAGE_SIZE, token });
      setPosts(data.posts);
      setCursor(data.nextCursor);
      setHasMore(data.hasMore);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  // Reload when the token changes so "liked by me" is correct after login/logout.
  useEffect(() => {
    if (booting) return;
    loadFirstPage();
  }, [booting, loadFirstPage]);

  const loadMore = useCallback(async () => {
    if (!hasMore || loadingMore || !cursor) return;
    setLoadingMore(true);
    try {
      const data = await api.listPosts({ limit: PAGE_SIZE, cursor, token });
      setPosts((current) => {
        // Guard against duplicates if a scroll fires twice before state settles.
        const seen = new Set(current.map((post) => post.id));
        return [...current, ...data.posts.filter((post) => !seen.has(post.id))];
      });
      setCursor(data.nextCursor);
      setHasMore(data.hasMore);
    } catch (requestError) {
      toast(requestError.message);
    } finally {
      setLoadingMore(false);
    }
  }, [cursor, hasMore, loadingMore, token, toast]);

  // Infinite scroll: load the next page when the sentinel scrolls into view.
  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasMore) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) loadMore();
      },
      { rootMargin: '300px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, loadMore]);

  function requireLogin() {
    toast('Log in to like and comment.');
    navigate('/login');
  }

  /** Optimistic like: the count flips immediately, then the server answer wins. */
  async function handleLike(post) {
    if (!user) {
      requireLogin();
      return;
    }
    const snapshot = posts;
    setPosts((current) =>
      current.map((item) =>
        item.id === post.id
          ? {
              ...item,
              likedByMe: !item.likedByMe,
              likesCount: item.likesCount + (item.likedByMe ? -1 : 1),
              likedBy: item.likedByMe
                ? item.likedBy.filter((name) => name !== user.username)
                : [...item.likedBy, user.username],
            }
          : item
      )
    );
    try {
      const data = await api.toggleLike(post.id, token);
      setPosts((current) =>
        current.map((item) =>
          item.id === post.id
            ? { ...item, likedByMe: data.liked, likesCount: data.likesCount, likedBy: data.likedBy }
            : item
        )
      );
    } catch (likeError) {
      setPosts(snapshot);
      toast(likeError.message);
    }
  }

  /** Optimistic comment: appears at once with a temporary id, then is replaced. */
  async function handleComment(post, text) {
    if (!user) {
      requireLogin();
      return;
    }
    const tempId = `temp-${Date.now()}`;
    const optimistic = {
      id: tempId,
      username: user.username,
      text,
      createdAt: new Date().toISOString(),
      pending: true,
    };
    setPosts((current) =>
      current.map((item) =>
        item.id === post.id
          ? { ...item, comments: [...item.comments, optimistic], commentsCount: item.commentsCount + 1 }
          : item
      )
    );
    try {
      const data = await api.addComment(post.id, text, token);
      setPosts((current) =>
        current.map((item) =>
          item.id === post.id
            ? {
                ...item,
                comments: item.comments.map((comment) => (comment.id === tempId ? data.comment : comment)),
                commentsCount: data.commentsCount,
              }
            : item
        )
      );
    } catch (commentError) {
      setPosts((current) =>
        current.map((item) =>
          item.id === post.id
            ? {
                ...item,
                comments: item.comments.filter((comment) => comment.id !== tempId),
                commentsCount: Math.max(0, item.commentsCount - 1),
              }
            : item
        )
      );
      toast(commentError.message);
      throw commentError;
    }
  }

  function handleCreated(post) {
    setPosts((current) => [post, ...current]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <main className="container">
      <Composer onCreated={handleCreated} />

      {loading && (
        <div className="feed-skeleton" aria-hidden="true">
          {[0, 1, 2].map((key) => (
            <div className="card skeleton-card" key={key}>
              <div className="skeleton-row">
                <span className="skeleton skeleton-avatar" />
                <span className="skeleton skeleton-line short" />
              </div>
              <span className="skeleton skeleton-line" />
              <span className="skeleton skeleton-line" />
            </div>
          ))}
        </div>
      )}

      {error && !loading && (
        <div className="card empty-state">
          <h2>Could not load the feed</h2>
          <p>{error}</p>
          <button type="button" className="btn btn-primary" onClick={loadFirstPage}>
            Try again
          </button>
        </div>
      )}

      {!loading && !error && posts.length === 0 && (
        <div className="card empty-state">
          <h2>No posts yet</h2>
          <p>{user ? 'Be the first to post something.' : 'Sign up and be the first to post something.'}</p>
        </div>
      )}

      {posts.map((post) => (
        <PostCard
          key={post.id}
          post={post}
          canInteract={Boolean(user)}
          onLike={handleLike}
          onComment={handleComment}
        />
      ))}

      {hasMore && <div ref={sentinelRef} className="feed-sentinel" aria-hidden="true" />}

      {hasMore && (
        <button type="button" className="btn btn-ghost load-more" onClick={loadMore} disabled={loadingMore}>
          {loadingMore ? 'Loading…' : 'Load more posts'}
        </button>
      )}

      {!hasMore && posts.length > 0 && <p className="feed-end">You're all caught up.</p>}
    </main>
  );
}
