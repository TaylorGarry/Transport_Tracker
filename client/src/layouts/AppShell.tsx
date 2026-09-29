import {
  Bell,
  BusFront,
  CarFront,
  CalendarDays,
  Clock3,
  LayoutDashboard,
  LogOut,
  MapPinned,
  Menu,
  Route,
  ShieldCheck,
  Truck,
  Users,
  UsersRound,
  X,
} from "lucide-react";
import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { PERMISSIONS, ROLE_LABELS, ROLES } from "../constants/access";
import { useAuth } from "../features/auth/AuthProvider";

const navClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition ${
    isActive ? "bg-blue-600 text-white" : "text-rail hover:bg-mist"
  }`;

export const AppShell = () => {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const canManageUsers = user?.role === ROLES.SUPER_ADMIN;
  const canManageEmployees = canManageUsers;
  const canManageDrivers =
    user?.role === ROLES.SUPER_ADMIN || user?.role === ROLES.TRANSPORT_MANAGER;
  const canManageCabs = user?.role === ROLES.SUPER_ADMIN || user?.permissions.includes(PERMISSIONS.MANAGE_CABS);
  const canManageRoutes = user?.role === ROLES.SUPER_ADMIN || user?.permissions.includes(PERMISSIONS.MANAGE_ROUTES);
  const canManageShifts = user?.role === ROLES.SUPER_ADMIN || user?.permissions.includes(PERMISSIONS.MANAGE_SHIFTS);
  const canManageRosters = user?.role === ROLES.SUPER_ADMIN || user?.permissions.includes(PERMISSIONS.MANAGE_ROSTERS);
  const canViewTransportTimeline = user?.role === ROLES.SUPER_ADMIN || user?.role === ROLES.TRANSPORT_MANAGER;

  const dashboardPath =
    user?.role === ROLES.SUPER_ADMIN
      ? "/super-admin"
      : user?.role === ROLES.TRANSPORT_MANAGER
        ? "/transport-manager"
        : user?.role === ROLES.DRIVER
          ? "/driver"
          : "/employee";

  return (
    <div className="min-h-screen bg-mist">
      <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
        <div className="flex h-16 items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button className="btn-secondary px-2 lg:hidden" onClick={() => setSidebarOpen(true)} aria-label="Open menu">
              <Menu size={18} />
            </button>
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-blue-600 text-white">
              <CarFront size={20} />
            </div>
            <div>
              <p className="text-sm font-bold text-ink">Transport Management</p>
              <p className="text-xs text-steel">Operations Console</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button className="btn-secondary px-2" aria-label="Notifications">
              <Bell size={17} />
            </button>
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-ink">{user?.name}</p>
              <p className="text-xs text-steel">{user ? ROLE_LABELS[user.role] : ""}</p>
            </div>
            <button className="btn-secondary px-2" onClick={() => void logout()} aria-label="Logout">
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </header>

      <div className="flex">
        <aside
          className={`fixed inset-y-0 left-0 z-40 w-72 border-r border-line bg-blue-50 p-4 transition lg:sticky lg:top-16 lg:z-0 lg:h-[calc(100vh-4rem)] ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
          }`}
        >
          <div className="mb-6 flex items-center justify-between lg:hidden">
            <span className="font-semibold text-ink">Navigation</span>
            <button className="btn-secondary px-2" onClick={() => setSidebarOpen(false)} aria-label="Close menu">
              <X size={17} />
            </button>
          </div>
          <nav className="space-y-1">
            <NavLink to={dashboardPath} end className={navClass} onClick={() => setSidebarOpen(false)}>
              <LayoutDashboard size={18} />
              Dashboard
            </NavLink>
            {canManageUsers ? (
              <NavLink to="/super-admin/users" className={navClass} onClick={() => setSidebarOpen(false)}>
                <UsersRound size={18} />
                Users
              </NavLink>
            ) : null}
            {canManageEmployees ? (
              <NavLink to="/employees" className={navClass} onClick={() => setSidebarOpen(false)}>
                <Users size={18} />
                Employees
              </NavLink>
            ) : null}
            {canManageDrivers ? (
              <NavLink to="/drivers" className={navClass} onClick={() => setSidebarOpen(false)}>
                <Truck size={18} />
                Drivers
              </NavLink>
            ) : null}
            {canManageCabs ? (
              <NavLink to="/cabs" className={navClass} onClick={() => setSidebarOpen(false)}>
                <BusFront size={18} />
                Cabs
              </NavLink>
            ) : null}
            {canManageRoutes ? (
              <NavLink to="/routes" className={navClass} onClick={() => setSidebarOpen(false)}>
                <Route size={18} />
                Routes
              </NavLink>
            ) : null}
            {canManageShifts ? (
              <NavLink to="/shifts" className={navClass} onClick={() => setSidebarOpen(false)}>
                <CalendarDays size={18} />
                Shifts
              </NavLink>
            ) : null}
            {canManageRosters ? (
              <NavLink to="/rosters" className={navClass} onClick={() => setSidebarOpen(false)}>
                <MapPinned size={18} />
                Rosters
              </NavLink>
            ) : null}
            {canViewTransportTimeline ? (
              <NavLink to="/transport-timeline" className={navClass} onClick={() => setSidebarOpen(false)}>
                <Clock3 size={18} />
                Transport Timeline
              </NavLink>
            ) : null}
            {user?.role === ROLES.SUPER_ADMIN ? (
              <div className="mt-6 rounded-md border border-line bg-mist p-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-rail">
                  <ShieldCheck size={16} />
                  System access
                </div>
                <p className="mt-2 text-xs leading-5 text-steel">Super Admin bypasses role permission checks.</p>
              </div>
            ) : null}
          </nav>
        </aside>
        {sidebarOpen ? (
          <button
            className="fixed inset-0 z-30 bg-ink/35 lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close overlay"
          />
        ) : null}
        <main className="min-w-0 flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
