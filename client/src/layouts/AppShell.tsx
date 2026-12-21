import {
  Bell,
  BusFront,
  CarFront,
  CalendarDays,
  Clock3,
  Fingerprint,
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
import { useEffect, useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { PERMISSIONS, ROLE_LABELS, ROLES } from "../constants/access";
import { useAuth } from "../features/auth/AuthProvider";

const navClass = ({ isActive }: { isActive: boolean }) =>
  `group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-all duration-200 ${
    isActive
      ? "bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-md shadow-blue-500/25"
      : "text-slate-600 hover:bg-blue-50 hover:text-blue-700"
  }`;

const navIconClass = ({ isActive }: { isActive: boolean }) =>
  `shrink-0 transition-transform duration-200 ${
    isActive ? "text-white" : "text-slate-400 group-hover:text-blue-600"
  }`;

export const AppShell = () => {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const canManageUsers = user?.role === ROLES.SUPER_ADMIN;
  const canManageEmployees = canManageUsers;
  const canManageDrivers =
    user?.role === ROLES.SUPER_ADMIN || user?.role === ROLES.TRANSPORT_MANAGER;
  const canManageCabs =
    user?.role === ROLES.SUPER_ADMIN ||
    user?.permissions.includes(PERMISSIONS.MANAGE_CABS);
  const canManageRoutes =
    user?.role === ROLES.SUPER_ADMIN ||
    user?.permissions.includes(PERMISSIONS.MANAGE_ROUTES);
  const canManageShifts =
    user?.role === ROLES.SUPER_ADMIN ||
    user?.permissions.includes(PERMISSIONS.MANAGE_SHIFTS);
  const canManageRosters =
    user?.role === ROLES.SUPER_ADMIN ||
    user?.permissions.includes(PERMISSIONS.MANAGE_ROSTERS);
  const canViewTransportTimeline =
    user?.role === ROLES.SUPER_ADMIN || user?.role === ROLES.TRANSPORT_MANAGER;
  const canManageDevices = canViewTransportTimeline;

  const dashboardPath =
    user?.role === ROLES.SUPER_ADMIN
      ? "/super-admin"
      : user?.role === ROLES.TRANSPORT_MANAGER
        ? "/transport-manager"
        : user?.role === ROLES.DRIVER
          ? "/driver"
          : "/employee";

  // Close on Escape + lock body scroll while drawer is open
  useEffect(() => {
    if (!sidebarOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSidebarOpen(false);
    };

    document.addEventListener("keydown", onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [sidebarOpen]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50/30">
      {/* =========================================================
          HEADER — sticky, glassy
      ========================================================= */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            {/* Menu toggle — always visible now */}
            <button
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              aria-expanded={sidebarOpen}
            >
              <Menu size={18} />
            </button>

            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-blue-700 text-white shadow-md shadow-blue-500/25">
              <CarFront size={20} />
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-900">
                Transport Management
              </p>
              <p className="truncate text-[11px] font-medium text-slate-500">
                Operations Console
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <button
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
              aria-label="Notifications"
            >
              <Bell size={17} />
            </button>

            <div className="hidden text-right sm:block">
              <p className="max-w-[160px] truncate text-sm font-semibold text-slate-900">
                {user?.name}
              </p>
              <p className="text-[11px] font-medium text-slate-500">
                {user ? ROLE_LABELS[user.role] : ""}
              </p>
            </div>

            <button
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-red-300 hover:bg-red-50 hover:text-red-600"
              onClick={() => void logout()}
              aria-label="Logout"
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </header>

      {/* =========================================================
          SIDEBAR DRAWER — hidden by default, opens on demand
          (overlay on every breakpoint)
      ========================================================= */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] border-r border-slate-200/80 bg-white p-4 shadow-xl transition-transform duration-300 ease-out ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        aria-hidden={!sidebarOpen}
      >
        {/* Close */}
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-blue-700 text-white shadow-sm shadow-blue-500/25">
              <CarFront size={16} />
            </div>
            <span className="text-sm font-bold text-slate-900">Navigation</span>
          </div>
          <button
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
          >
            <X size={17} />
          </button>
        </div>

        <nav className="space-y-1 overflow-y-auto max-h-[calc(100vh-6rem)] pb-4">
          <NavLink
            to={dashboardPath}
            end
            className={navClass}
            onClick={() => setSidebarOpen(false)}
          >
            {({ isActive }) => (
              <>
                <LayoutDashboard size={18} className={navIconClass({ isActive })} />
                Dashboard
              </>
            )}
          </NavLink>

          {canManageUsers ? (
            <NavLink
              to="/super-admin/users"
              className={navClass}
              onClick={() => setSidebarOpen(false)}
            >
              {({ isActive }) => (
                <>
                  <UsersRound size={18} className={navIconClass({ isActive })} />
                  Users
                </>
              )}
            </NavLink>
          ) : null}

          {user?.role === ROLES.EMPLOYEE ? (
            <NavLink to="/employee/track-driver" className={navClass} onClick={() => setSidebarOpen(false)}>
              {({ isActive }) => <><MapPinned size={18} className={navIconClass({ isActive })} />Track your driver</>}
            </NavLink>
          ) : null}

          {canManageEmployees ? (
            <NavLink
              to="/employees"
              className={navClass}
              onClick={() => setSidebarOpen(false)}
            >
              {({ isActive }) => (
                <>
                  <Users size={18} className={navIconClass({ isActive })} />
                  Employees
                </>
              )}
            </NavLink>
          ) : null}

          {canManageDrivers ? (
            <NavLink
              to="/drivers"
              className={navClass}
              onClick={() => setSidebarOpen(false)}
            >
              {({ isActive }) => (
                <>
                  <Truck size={18} className={navIconClass({ isActive })} />
                  Drivers
                </>
              )}
            </NavLink>
          ) : null}

          {canManageDevices ? (
            <NavLink to="/device-management" className={navClass} onClick={() => setSidebarOpen(false)}>
              {({ isActive }) => <><Fingerprint size={18} className={navIconClass({ isActive })} />Device Management</>}
            </NavLink>
          ) : null}

          {canManageCabs ? (
            <NavLink
              to="/cabs"
              className={navClass}
              onClick={() => setSidebarOpen(false)}
            >
              {({ isActive }) => (
                <>
                  <BusFront size={18} className={navIconClass({ isActive })} />
                  Cabs
                </>
              )}
            </NavLink>
          ) : null}

          {canManageRoutes ? (
            <NavLink
              to="/routes"
              className={navClass}
              onClick={() => setSidebarOpen(false)}
            >
              {({ isActive }) => (
                <>
                  <Route size={18} className={navIconClass({ isActive })} />
                  Routes
                </>
              )}
            </NavLink>
          ) : null}

          {canManageShifts ? (
            <NavLink
              to="/shifts"
              className={navClass}
              onClick={() => setSidebarOpen(false)}
            >
              {({ isActive }) => (
                <>
                  <CalendarDays size={18} className={navIconClass({ isActive })} />
                  Shifts
                </>
              )}
            </NavLink>
          ) : null}

          {canManageRosters ? (
            <NavLink
              to="/rosters"
              className={navClass}
              onClick={() => setSidebarOpen(false)}
            >
              {({ isActive }) => (
                <>
                  <MapPinned size={18} className={navIconClass({ isActive })} />
                  Rosters
                </>
              )}
            </NavLink>
          ) : null}

          {canViewTransportTimeline ? (
            <NavLink
              to="/transport-timeline"
              className={navClass}
              onClick={() => setSidebarOpen(false)}
            >
              {({ isActive }) => (
                <>
                  <Clock3 size={18} className={navIconClass({ isActive })} />
                  Transport Timeline
                </>
              )}
            </NavLink>
          ) : null}

          {canViewTransportTimeline ? (
            <NavLink to="/trip-location-history" className={navClass} onClick={() => setSidebarOpen(false)}>
              {({ isActive }) => <><MapPinned size={18} className={navIconClass({ isActive })} />Trip Location History</>}
            </NavLink>
          ) : null}

          {user?.role === ROLES.SUPER_ADMIN ? (
            <div className="mt-5 rounded-xl border border-blue-200/70 bg-gradient-to-br from-blue-50 to-white p-3.5">
              <div className="flex items-center gap-2 text-sm font-bold text-blue-900">
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-blue-100 text-blue-600">
                  <ShieldCheck size={13} />
                </span>
                System access
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-slate-600">
                Super Admin bypasses role permission checks.
              </p>
            </div>
          ) : null}
        </nav>
      </aside>

      {/* =========================================================
          OVERLAY — dims content & closes drawer on click
      ========================================================= */}
      {sidebarOpen ? (
        <button
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm transition-opacity"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close overlay"
        />
      ) : null}

      {/* =========================================================
          MAIN CONTENT — full width, no sidebar pushing it
      ========================================================= */}
      <main className="min-w-0 p-4 sm:p-6 lg:p-8">
        <Outlet />
      </main>
    </div>
  );
};
