import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { useMemo } from "react";
import { AuthPage } from "./pages/AuthPage.jsx";
import { UserMusicPage } from "./pages/UserMusicPage.jsx";
import { clearAccessToken, getAccessToken } from "./services/authStorage.js";

function ProtectedRoute({ children }) {
  const token = getAccessToken();

  if (!token) {
    return <Navigate to="/" replace state={{ sessionExpired: false }} />;
  }

  return children;
}

function App() {
  const location = useLocation();
  const navigate = useNavigate();

  const sessionExpired = useMemo(() => {
    if (location.state && location.state.sessionExpired) {
      return true;
    }

    const query = new URLSearchParams(location.search);
    return query.get("session") === "expired";
  }, [location.search, location.state]);

  function handleSessionExpired() {
    clearAccessToken();
    navigate("/", { replace: true, state: { sessionExpired: true } });
  }

  return (
    <Routes>
      <Route path="/" element={<AuthPage initialSessionExpired={sessionExpired} />} />
      <Route
        path="/music"
        element={
          <ProtectedRoute>
            <UserMusicPage onSessionExpired={handleSessionExpired} />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
