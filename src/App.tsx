import { Navigate, Route, Routes } from "react-router";
import "./App.css";
import Explore from "./pages/Explore";
import HomePage from "./pages/HomePage";
import Messages from "./pages/Messages";
import ProfilePage from "./pages/ProfilePage";
import Bookmarks from "./pages/Bookmarks";
import Notifications from "./pages/Notifications";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import PostPage from "./pages/PostPage";
import GuestRoute from "./app/router/GuestRoute";
import ProtectedRoute from "./app/router/ProtectedRoute";
import ProfileConnectionsPage from "./pages/ProfileConnectionsPage";

function App() {
  return (
    <Routes>
      <Route element={<GuestRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<Navigate to="/Home" replace />} />
        <Route path="/Home" element={<HomePage />} />
        <Route path="/Explore" element={<Explore />} />
        <Route path="/Notifications" element={<Notifications />} />
        <Route path="/Messages" element={<Messages />} />
        <Route path="/Bookmarks" element={<Bookmarks />} />
        <Route path="/Profile" element={<ProfilePage />} />
        <Route path="/Profile/:id" element={<ProfilePage />} />
        <Route
          path="/Profile/followers"
          element={<ProfileConnectionsPage tab="followers" />}
        />
        <Route
          path="/Profile/following"
          element={<ProfileConnectionsPage tab="following" />}
        />
        <Route
          path="/Profile/:id/followers"
          element={<ProfileConnectionsPage tab="followers" />}
        />
        <Route
          path="/Profile/:id/following"
          element={<ProfileConnectionsPage tab="following" />}
        />
        <Route path="/post/:id" element={<PostPage />} />
      </Route>
    </Routes>
  );
}

export default App;
