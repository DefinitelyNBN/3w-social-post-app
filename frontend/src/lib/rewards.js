/**
 * Calculates daily rewards progress and leaderboard rankings from the loaded
 * posts so we keep MongoDB strictly to the two collections (users and posts).
 */

const DAILY_ENGAGE_GOAL = 15;
const FIRST_POST_POINTS = 100;
const ENGAGE_POINT_EACH = 5;
const STARTER_POINTS = 50;

function isSameLocalDay(value, refDate = new Date()) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;
  return (
    date.getFullYear() === refDate.getFullYear() &&
    date.getMonth() === refDate.getMonth() &&
    date.getDate() === refDate.getDate()
  );
}

export function computeRewards(posts = [], username = null) {
  if (!username) {
    return {
      points: 0,
      postedToday: false,
      engagedCount: 0,
      engageGoal: DAILY_ENGAGE_GOAL,
      leftPoints: FIRST_POST_POINTS + DAILY_ENGAGE_GOAL * ENGAGE_POINT_EACH,
      firstPostPoints: FIRST_POST_POINTS,
      engagePointEach: ENGAGE_POINT_EACH,
      progressPct: 0,
    };
  }

  const lower = username.toLowerCase();
  const postedToday = posts.some(
    (post) => post.author?.username?.toLowerCase() === lower && isSameLocalDay(post.createdAt)
  );

  // Count distinct posts the signed-in user has liked AND commented on,
  // or engaged with (matches the "+5 Pts per post • Like & comment same post" feel).
  const engagedCount = Math.min(
    DAILY_ENGAGE_GOAL,
    posts.filter((post) => {
      const liked = post.likedByMe || (post.likedBy || []).some((n) => n.toLowerCase() === lower);
      const commented = (post.comments || []).some((c) => c.username?.toLowerCase() === lower);
      return liked && commented;
    }).length
  );

  const earnedPostPts = postedToday ? FIRST_POST_POINTS : 0;
  const earnedEngagePts = engagedCount * ENGAGE_POINT_EACH;
  const maxDaily = FIRST_POST_POINTS + DAILY_ENGAGE_GOAL * ENGAGE_POINT_EACH;
  const leftPoints = Math.max(0, maxDaily - earnedPostPts - earnedEngagePts);

  // Total lifetime points from loaded posts (for header pill).
  const totalPosts = posts.filter((p) => p.author?.username?.toLowerCase() === lower).length;
  const totalLikesGiven = posts.filter(
    (p) => p.likedByMe || (p.likedBy || []).some((n) => n.toLowerCase() === lower)
  ).length;
  const totalCommentsGiven = posts.reduce(
    (sum, p) => sum + (p.comments || []).filter((c) => c.username?.toLowerCase() === lower).length,
    0
  );

  return {
    points: STARTER_POINTS + totalPosts * 100 + totalLikesGiven * 5 + totalCommentsGiven * 5,
    postedToday,
    engagedCount,
    engageGoal: DAILY_ENGAGE_GOAL,
    leftPoints,
    firstPostPoints: FIRST_POST_POINTS,
    engagePointEach: ENGAGE_POINT_EACH,
    progressPct: Math.round((engagedCount / DAILY_ENGAGE_GOAL) * 100),
  };
}

export function computeLeaderboard(posts = []) {
  const stats = new Map();

  function ensure(name) {
    if (!stats.has(name)) {
      stats.set(name, { username: name, posts: 0, likesReceived: 0, commentsGiven: 0, score: 0 });
    }
    return stats.get(name);
  }

  for (const post of posts) {
    const author = post.author?.username;
    if (author) {
      const entry = ensure(author);
      entry.posts += 1;
      entry.likesReceived += post.likesCount || 0;
      entry.score += 100 + (post.likesCount || 0) * 10;
    }
    for (const comment of post.comments || []) {
      if (comment.username) {
        const entry = ensure(comment.username);
        entry.commentsGiven += 1;
        entry.score += 10;
      }
    }
  }

  return [...stats.values()].sort((a, b) => b.score - a.score || b.posts - a.posts).slice(0, 10);
}
