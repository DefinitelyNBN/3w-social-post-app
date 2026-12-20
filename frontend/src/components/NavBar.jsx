import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import Avatar from './Avatar.jsx';
import { LogoutIcon, MoonIcon, StarIcon, SunIcon, TrophyIcon } from './Icons.jsx';

export default function NavBar({ points = null, onOpenLeaderboard }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/', { replace: true });
  }

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Link to="/" className="brand" aria-label="Social home">
          <span>Social</span>
        </Link>

        <span className="spacer" />

        {user && points !== null && (
          <span className="points-pill" title="Points earned from posts, likes & comments">
            <span>{points}</span>
            <span className="points-star" aria-hidden="true">
              <StarIcon size={12} />
            </span>
          </span>
        )}

        {onOpenLeaderboard && (
          <button
            type="button"
            className="nav-circle-btn desktop-only"
            onClick={onOpenLeaderboard}
            title="Leaderboard"
            aria-label="Open leaderboard"
          >
            <TrophyIcon size={17} />
          </button>
        )}

        <button
          type="button"
          className="nav-theme-btn"
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark' ? <MoonIcon size={19} /> : <SunIcon size={19} />}
        </button>

        {user ? (
          <div className="user-chip">
            <Avatar username={user.username} size={32} ring />
            <span className="user-name">@{user.username}</span>
            <button
              type="button"
              className="icon-btn"
              onClick={handleLogout}
              title="Log out"
              aria-label="Log out"
            >
              <LogoutIcon size={17} />
            </button>
          </div>
        ) : (
          <div className="auth-actions">
            <Link to="/login" className="btn btn-ghost btn-sm">
              Log in
            </Link>
            <Link to="/signup" className="btn btn-primary btn-sm">
              Sign up
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
