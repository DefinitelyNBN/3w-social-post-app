import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Composer from '../components/Composer.jsx';
import {
  CheckListIcon,
  CloseIcon,
  GlobeIcon,
  HomeIcon,
  PlusIcon,
  SearchIcon,
  TrophyIcon,
  UserIcon,
} from '../components/Icons.jsx';
import LeaderboardModal from '../components/LeaderboardModal.jsx';
import NavBar from '../components/NavBar.jsx';
import PostCard from '../components/PostCard.jsx';
import RewardsCard from '../components/RewardsCard.jsx';
import { useToast } from '../components/Toast.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';
import { computeLeaderboard, computeRewards } from '../lib/rewards.js';

const PAGE_SIZE = 10;

const FILTERS = [
  { id: 'all', label: 'All Posts' },
  { id: 'images', label: 'With Images' },
  { id: 'liked', label: 'Most Liked' },
  { id: 'commented', label: 'Most Commented' },
  { id: 'mine', label: 'My Posts', authOnly: true },
];

export default function Feed() {
  const { token, user, booting, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [posts, setPosts] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [activeNav, setActiveNav] = useState('social');
  const [showLeaderboard, setShowLeaderboard] = useState(false);

  const sentinelRef = useRef(null);
  const composerInputRef = useRef(null);
  const searchInputRef = useRef(null);
  const feedListRef = useRef(null);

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

  // Reload when the token changes so "liked by me" is accurate after login/logout.
  useEffect(() => {
    if (booting) return;
    loadFirstPage();
  }, [booting, loadFirstPage]);

  // Fall back from "My Posts" if the user logs out.
  useEffect(() => {
    if (!user && activeFilter === 'mine') setActiveFilter('all');
  }, [user, activeFilter]);

  const loadMore = useCallback(async () => {
    if (!hasMore || loadingMore || !cursor) return;
    setLoadingMore(true);
    try {
      const data = await api.listPosts({ limit: PAGE_SIZE, cursor, token });
      setPosts((current) => {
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

  // Infinite scroll: fetch next page when the bottom sentinel nears viewport.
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

  const rewards = useMemo(() => computeRewards(posts, user?.username), [posts, user?.username]);
  const leaderboard = useMemo(() => computeLeaderboard(posts), [posts]);

  const visiblePosts = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = posts.filter((post) => {
      if (activeFilter === 'images' && !post.image) return false;
      if (activeFilter === 'mine' && user && post.author.username.toLowerCase() !== user.username.toLowerCase()) {
        return false;
      }
      if (!q) return true;
      const inText = (post.text || '').toLowerCase().includes(q);
      const inAuthor = (post.author?.username || '').toLowerCase().includes(q);
      const inComments = (post.comments || []).some(
        (c) => c.text.toLowerCase().includes(q) || c.username.toLowerCase().includes(q)
      );
      return inText || inAuthor || inComments;
    });

    if (activeFilter === 'liked') {
      list = [...list].sort((a, b) => b.likesCount - a.likesCount);
    } else if (activeFilter === 'commented') {
      list = [...list].sort((a, b) => b.commentsCount - a.commentsCount);
    }

    return list;
  }, [posts, search, activeFilter, user]);

  // Highlight the single most-liked post (only if it has at least 1 like).
  const topPostId = useMemo(() => {
    let best = null;
    for (const post of posts) {
      if (post.likesCount > 0 && (!best || post.likesCount > best.likesCount)) {
        best = post;
      }
    }
    return best?.id || null;
  }, [posts]);

  function requireLogin() {
    toast('Log in to like and comment.');
    navigate('/login');
  }

  function focusComposer() {
    if (!user) {
      navigate('/signup');
      return;
    }
    setActiveNav('social');
    const el = document.getElementById('composer-section');
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => composerInputRef.current?.focus({ preventScroll: true }), 260);
  }

  function scrollToRewards() {
    setActiveNav('tasks');
    document.getElementById('rewards-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function scrollToFeed() {
    setActiveNav('social');
    feedListRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /** Optimistic like: flips immediately in the UI, then reconciles with server. */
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

  /** Optimistic comment: renders instantly with a temp id, then swaps server copy. */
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
    setActiveFilter('all');
    setSearch('');
  }

  const availableFilters = FILTERS.filter((f) => !f.authOnly || Boolean(user));

  return (
    <>
      <NavBar
        points={user ? rewards.points : null}
        onOpenLeaderboard={() => setShowLeaderboard(true)}
      />

      <main className="container">
        {/* Search Bar Row */}
        <div className="search-row">
          <input
            ref={searchInputRef}
            id="feed-search"
            name="search"
            type="search"
            className="search-input"
            placeholder="Search posts, users…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search posts and users"
          />
          <button
            type="button"
            className="search-circle-btn"
            onClick={() => (search ? setSearch('') : searchInputRef.current?.focus())}
            aria-label={search ? 'Clear search' : 'Focus search'}
          >
            {search ? <CloseIcon size={17} /> : <SearchIcon size={18} />}
          </button>
        </div>

        {/* Daily Social Rewards */}
        <RewardsCard
          rewards={rewards}
          isLoggedIn={Boolean(user)}
          onFocusComposer={focusComposer}
          onFocusFeed={scrollToFeed}
        />

        {/* Create Post Composer */}
        <Composer
          onCreated={handleCreated}
          postedToday={rewards.postedToday}
          inputRef={composerInputRef}
        />

        {/* Horizontal Filter Pills */}
        <div ref={feedListRef} className="filter-bar" role="tablist" aria-label="Filter posts">
          {availableFilters.map((filter) => (
            <button
              key={filter.id}
              type="button"
              role="tab"
              aria-selected={activeFilter === filter.id}
              className={`filter-pill ${activeFilter === filter.id ? 'active' : ''}`}
              onClick={() => setActiveFilter(filter.id)}
            >
              {filter.label}
            </button>
          ))}
        </div>

        {search.trim() && !loading && (
          <p className="search-status">
            Showing {visiblePosts.length} {visiblePosts.length === 1 ? 'result' : 'results'} for “{search.trim()}”
          </p>
        )}

        {/* Loading Skeleton */}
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

        {/* Error State */}
        {error && !loading && (
          <div className="card empty-state">
            <h2>Could not load the feed</h2>
            <p>{error}</p>
            <button type="button" className="btn btn-primary btn-sm" onClick={loadFirstPage}>
              Try again
            </button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && visiblePosts.length === 0 && (
          <div className="card empty-state">
            <h2>{search.trim() || activeFilter !== 'all' ? 'No matching posts' : 'No posts yet'}</h2>
            <p>
              {search.trim() || activeFilter !== 'all'
                ? 'Try clearing your filter or loading more posts.'
                : user
                  ? 'Publish your first post above to earn +100 Points!'
                  : 'Sign up and be the first to share something.'}
            </p>
            {(search.trim() || activeFilter !== 'all') && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setSearch('');
                  setActiveFilter('all');
                }}
              >
                Reset filters
              </button>
            )}
          </div>
        )}

        {/* Feed Posts */}
        {!loading &&
          visiblePosts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              canInteract={Boolean(user)}
              isTopPost={post.id === topPostId && posts.length > 1}
              currentUsername={user?.username}
              onLike={handleLike}
              onComment={handleComment}
            />
          ))}

        {hasMore && <div ref={sentinelRef} className="feed-sentinel" aria-hidden="true" />}

        {hasMore && (
          <button type="button" className="btn btn-ghost btn-sm load-more" onClick={loadMore} disabled={loadingMore}>
            {loadingMore ? 'Loading…' : 'Load more posts'}
          </button>
        )}

        {!hasMore && posts.length > 0 && <p className="feed-end">You&apos;re all caught up.</p>}
      </main>

      {/* Floating Action Button */}
      <button
        type="button"
        className="fab-btn"
        onClick={focusComposer}
        title={user ? 'Create post' : 'Sign up to post'}
        aria-label={user ? 'Create post' : 'Sign up to post'}
      >
        <PlusIcon size={24} />
      </button>

      {/* Mobile Bottom Navigation */}
      <nav className="bottom-nav" aria-label="Primary">
        <button
          type="button"
          className={`bottom-nav-item ${activeNav === 'home' ? 'active' : ''}`}
          onClick={() => {
            setActiveNav('home');
            setActiveFilter('all');
            setSearch('');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        >
          <HomeIcon size={20} />
          <span>Home</span>
        </button>

        <button
          type="button"
          className={`bottom-nav-item ${activeNav === 'tasks' ? 'active' : ''}`}
          onClick={scrollToRewards}
        >
          <CheckListIcon size={20} />
          <span>Tasks</span>
        </button>

        <button
          type="button"
          className={`bottom-nav-item ${activeNav === 'social' ? 'active' : ''}`}
          onClick={scrollToFeed}
        >
          <GlobeIcon size={21} />
          <span>Social</span>
        </button>

        <button
          type="button"
          className={`bottom-nav-item ${showLeaderboard ? 'active' : ''}`}
          onClick={() => setShowLeaderboard(true)}
        >
          <TrophyIcon size={20} />
          <span>Leaderboard</span>
        </button>

        {user ? (
          <button
            type="button"
            className="bottom-nav-item"
            onClick={() => {
              logout();
              toast('Logged out');
            }}
          >
            <UserIcon size={20} />
            <span>Log out</span>
          </button>
        ) : (
          <Link to="/login" className="bottom-nav-item">
            <UserIcon size={20} />
            <span>Log in</span>
          </Link>
        )}
      </nav>

      <LeaderboardModal
        open={showLeaderboard}
        entries={leaderboard}
        onClose={() => setShowLeaderboard(false)}
      />
    </>
  );
}
