import { CheckIcon, ChevronRightIcon, EditNoteIcon, HeartIcon, SparklesIcon } from './Icons.jsx';

/**
 * Daily rewards summary card. Numbers are calculated from the loaded posts
 * so we don't need an extra database collection.
 */
export default function RewardsCard({ rewards, isLoggedIn, onFocusComposer, onFocusFeed }) {
  const { postedToday, engagedCount, engageGoal, leftPoints, firstPostPoints, engagePointEach, progressPct } =
    rewards;

  return (
    <section className="card rewards-card" id="rewards-section" aria-label="Daily Social Rewards">
      <div className="rewards-header">
        <span className="rewards-badge-icon" aria-hidden="true">
          <SparklesIcon size={20} />
        </span>
        <div className="rewards-title-group">
          <h2 className="rewards-title">Daily Social Rewards</h2>
          <p className="rewards-subtitle">Complete tasks to earn bonus points</p>
        </div>
        <span className={`rewards-left-pill ${leftPoints === 0 ? 'done' : ''}`}>
          {leftPoints === 0 ? 'All Done' : `+${leftPoints} Pts Left`}
        </span>
      </div>

      <div className="rewards-tasks">
        <button
          type="button"
          className={`reward-row reward-row-amber ${postedToday ? 'completed' : ''}`}
          onClick={onFocusComposer}
        >
          <span className="reward-icon amber" aria-hidden="true">
            {postedToday ? <CheckIcon size={18} /> : <EditNoteIcon size={18} />}
          </span>
          <span className="reward-text">
            <strong>{postedToday ? '1st Post Published!' : 'Publish Your 1st Post'}</strong>
            <small>
              {postedToday
                ? isLoggedIn
                  ? `You earned +${firstPostPoints} points today`
                  : 'Sign up to start earning points'
                : `Share a post today & get +${firstPostPoints} Points!`}
            </small>
          </span>
          <span className={`reward-pill ${postedToday ? 'emerald' : 'amber'}`}>
            {postedToday ? 'Done' : `+${firstPostPoints} Pts`}
          </span>
          <span className="reward-chevron" aria-hidden="true">
            <ChevronRightIcon size={16} />
          </span>
        </button>

        <button type="button" className="reward-row reward-row-blue" onClick={onFocusFeed}>
          <div className="reward-row-main">
            <span className="reward-icon blue" aria-hidden="true">
              <HeartIcon filled size={18} />
            </span>
            <span className="reward-text">
              <strong>Like &amp; Comment on Posts</strong>
              <small>+{engagePointEach} Pts per post • Like &amp; comment same post</small>
            </span>
            <span className="reward-pill blue">
              {engagedCount} / {engageGoal}
            </span>
          </div>
          <div className="reward-progress" aria-hidden="true">
            <div className="reward-progress-fill" style={{ width: `${Math.max(engagedCount > 0 ? progressPct : 4, 0)}%` }} />
          </div>
        </button>
      </div>
    </section>
  );
}
