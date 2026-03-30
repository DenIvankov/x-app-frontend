import { Navigate, Outlet } from "react-router";
import { authStore } from "../store/authStore";

const GuestRoute = () => {
  const token = authStore(
    (s: { access_token: string | null }) => s.access_token,
  );

  return token ? <Navigate to="/Home" replace /> : <Outlet />;
};

export default GuestRoute;
