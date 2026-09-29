import { Navigate, Outlet, useLocation } from "react-router-dom";
import type { ReactNode } from "react";
import { ROLES, type Permission, type Role } from "../../constants/access";
import { useAuth } from "./AuthProvider";

interface ProtectedRouteProps {
  children?: ReactNode;
  roles?: Role[];
  permissions?: Permission[];
}

export const ProtectedRoute = ({ children, roles, permissions }: ProtectedRouteProps) => {
  const { user, token, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <div className="grid min-h-screen place-items-center bg-mist text-sm text-steel">Loading session...</div>;
  }

  if (!token || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  if (user.role !== ROLES.SUPER_ADMIN && permissions && !permissions.every((permission) => user.permissions.includes(permission))) {
    return <Navigate to="/dashboard" replace />;
  }

  return children ? <>{children}</> : <Outlet />;
};
