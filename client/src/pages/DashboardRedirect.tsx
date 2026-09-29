import { Navigate } from "react-router-dom";
import { useAuth } from "../features/auth/AuthProvider";
import { routeForRole } from "../features/auth/routeForRole";

export const DashboardRedirect = () => {
  const { user } = useAuth();
  return <Navigate to={user ? routeForRole(user.role) : "/login"} replace />;
};
