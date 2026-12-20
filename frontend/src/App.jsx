import { Navigate, Route, Routes } from 'react-router-dom';
import NavBar from './components/NavBar.jsx';
import Feed from './pages/Feed.jsx';
import Login from './pages/Login.jsx';
import Signup from './pages/Signup.jsx';

/**
 * App shell: Feed renders its own NavBar (to display live points and leaderboard
 * trigger), while Login and Signup share the minimal top bar.
 */
export default function App() {
  return (
    <div className="app-shell">
      <Routes>
        <Route path="/" element={<Feed />} />
        <Route
          path="/login"
          element={
            <>
              <NavBar />
              <Login />
            </>
          }
        />
        <Route
          path="/signup"
          element={
            <>
              <NavBar />
              <Signup />
            </>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}
