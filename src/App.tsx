import { Route, Routes } from "react-router";
import "./App.css";
import Explore from "./pages/Explore";
import HomePage from "./pages/HomePage";
import Messages from "./pages/Messages";
import ProfilePage from "./pages/ProfilePage";
import Bookmarks from "./pages/Bookmarks";
import Notifications from "./pages/Notifications";

function App() {
  return (
    <>
      <Routes>
        <Route path="/Home" element={<HomePage />} />
        <Route path="/Explore" element={<Explore />} />
        <Route path="/Notifications" element={<Notifications />} />
        <Route path="/Messages" element={<Messages />} />
        <Route path="/Bookmarks" element={<Bookmarks />} />
        <Route path="/Profile" element={<ProfilePage />} />
      </Routes>
    </>
  );
}

export default App;
