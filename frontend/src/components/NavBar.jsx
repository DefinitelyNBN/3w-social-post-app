import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Avatar from './Avatar.jsx';
import { HomeIcon, LogoutIcon } from './Icons.jsx';

export default function NavBar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/', { replace: true });
  }

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="brand" aria-label="Social home">
            <span className="brand-mark" aria-hidden="true">
              <HomeIcon size={17} />
            </span>
            <span>Social</span>
          </Link>
          <span className="spacer" />

          {user ? (
            <div className="user-chip">
              <Avatar username={user.username} size={30} />
              <span className="user-name">@{user.username}</span>
              <button type="button" className="icon-btn" onClick={handleLogout} title="Log out" aria-label="Log out">
                <LogoutIcon />
              </button>
            </div>
          ) : (
            <div className="auth-actions">
              <Link to="/login" className="btn btn-ghost">
                Log in
              </Link>
              <Link to="/signup" className="btn btn-primary btn-sm">
                Sign up
              </Link>
            </div>
          )}
        </div>
      </header>

      {/* Mobile-only bottom navigation, echoing the app it takes inspiration from. */}
      <nav className="bottom-nav" aria-label="Primary">
        <Link to="/" className="bottom-nav-item active">
          <HomeIcon />
          <span>Feed</span>
        </Link>
        <Link to={user ? '/' : '/signup'} className="bottom-nav-item">
          <span className="bottom-nav-plus" aria-hidden="true">
            +
          </span>
          <span>{user ? 'Post' : 'Join'}</span>
        </Link>
        <Link to={user ? '/' : '/login'} className="bottom-nav-item">
          <Avatar username={user?.username || 'guest'} size={22} />
          <span>{user ? 'Profile' : 'Log in'}</span>
        </Link>
      </nav>
    </>
  );
}
