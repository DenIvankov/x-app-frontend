import { Navigate, Outlet } from "react-router";
import { authStore } from "../store/authStore";

const ProtectedRoute = () => {
  const token = authStore(
    (state: { access_token: string | null }) => state.access_token,
  );

  return token ? <Outlet /> : <Navigate to="/login" replace />;
};

export default ProtectedRoute;
