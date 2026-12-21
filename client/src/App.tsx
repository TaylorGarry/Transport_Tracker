import { Navigate, Route, Routes } from "react-router-dom";
import { PERMISSIONS, ROLES } from "./constants/access";
import { CabManagementPage } from "./features/cabs/CabManagementPage";
import { ProtectedRoute } from "./features/auth/ProtectedRoute";
import { DriverDetailsPage } from "./features/drivers/DriverDetailsPage";
import { DriverManagementPage } from "./features/drivers/DriverManagementPage";
import { EmployeeDetailsPage } from "./features/employees/EmployeeDetailsPage";
import { EmployeeManagementPage } from "./features/employees/EmployeeManagementPage";
import { RosterManagementPage } from "./features/rosters/RosterManagementPage";
import { ShiftManagementPage } from "./features/shifts/ShiftManagementPage";
import { DashboardRedirect } from "./pages/DashboardRedirect";
import { DriverDashboard } from "./pages/DriverDashboard";
import { EmployeeDashboard } from "./pages/EmployeeDashboard";
import { TrackYourDriverPage } from "./pages/TrackYourDriverPage";
import { LoginPage } from "./pages/LoginPage";
import { SuperAdminDashboard } from "./pages/SuperAdminDashboard";
import { TransportManagerDashboard } from "./pages/TransportManagerDashboard";
import { TransportTimelinePage } from "./features/transport/TransportTimelinePage";
import { TripLocationHistoryPage } from "./features/transport/TripLocationHistoryPage";
import { UserManagementPage } from "./features/users/UserManagementPage";
import { AppShell } from "./layouts/AppShell";
import { RouteManagementPage } from "./features/routes/RouteManagementPage";
import { DeviceManagementPage } from "./features/devices/DeviceManagementPage";

export const App = () => {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route path="/dashboard" element={<DashboardRedirect />} />
          <Route
            path="/super-admin"
            element={
              <ProtectedRoute roles={[ROLES.SUPER_ADMIN]}>
                <SuperAdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/super-admin/users"
            element={
              <ProtectedRoute roles={[ROLES.SUPER_ADMIN]}>
                <UserManagementPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/device-management"
            element={
              <ProtectedRoute roles={[ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER]}>
                <DeviceManagementPage />
              </ProtectedRoute>
            }
          />
          
<Route
  path="/employees"
  element={
    <ProtectedRoute
      roles={[ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER]}
      permissions={[PERMISSIONS.MANAGE_EMPLOYEES]}
    >
      <EmployeeManagementPage />
    </ProtectedRoute>
  }
/>

<Route
  path="/employees/task-manager/:id"
  element={
    <ProtectedRoute
      roles={[ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER]}
      permissions={[PERMISSIONS.MANAGE_EMPLOYEES]}
    >
      <EmployeeDetailsPage />
    </ProtectedRoute>
  }
/>

<Route
  path="/super-admin/employees"
  element={
    <ProtectedRoute
      roles={[ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER]}
      permissions={[PERMISSIONS.MANAGE_EMPLOYEES]}
    >
      <EmployeeManagementPage />
    </ProtectedRoute>
  }
/>

<Route
  path="/super-admin/employees/task-manager/:id"
  element={
    <ProtectedRoute
      roles={[ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER]}
      permissions={[PERMISSIONS.MANAGE_EMPLOYEES]}
    >
      <EmployeeDetailsPage />
    </ProtectedRoute>
  }
/>

          <Route
            path="/cabs"
            element={
              <ProtectedRoute roles={[ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER]} permissions={[PERMISSIONS.MANAGE_CABS]}>
                <CabManagementPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/routes"
            element={
              <ProtectedRoute roles={[ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER]} permissions={[PERMISSIONS.MANAGE_ROUTES]}>
                <RouteManagementPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/shifts"
            element={
              <ProtectedRoute roles={[ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER]} permissions={[PERMISSIONS.MANAGE_SHIFTS]}>
                <ShiftManagementPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/rosters"
            element={
              <ProtectedRoute roles={[ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER]} permissions={[PERMISSIONS.MANAGE_ROSTERS]}>
                <RosterManagementPage />
              </ProtectedRoute>
            }
          />
          <Route path="/assignments" element={<Navigate to="/rosters" replace />} />
          <Route path="/super-admin/cabs" element={<Navigate to="/cabs" replace />} />
          <Route path="/super-admin/routes" element={<Navigate to="/routes" replace />} />
          <Route path="/super-admin/shifts" element={<Navigate to="/shifts" replace />} />
          <Route path="/super-admin/rosters" element={<Navigate to="/rosters" replace />} />
          <Route path="/super-admin/assignments" element={<Navigate to="/rosters" replace />} />
          <Route
            path="/drivers"
            element={
              <ProtectedRoute roles={[ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER]}>
                <DriverManagementPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/drivers/:id"
            element={
              <ProtectedRoute roles={[ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER]}>
                <DriverDetailsPage />
              </ProtectedRoute>
            }
          />
          <Route path="/super-admin/drivers" element={<Navigate to="/drivers" replace />} />
          <Route path="/super-admin/drivers/:id" element={<Navigate to="/drivers" replace />} />
          <Route
            path="/transport-manager"
            element={
              <ProtectedRoute roles={[ROLES.TRANSPORT_MANAGER]}>
                <TransportManagerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/transport-timeline"
            element={
              <ProtectedRoute roles={[ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER]}>
                <TransportTimelinePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/trip-location-history"
            element={
              <ProtectedRoute roles={[ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER]}>
                <TripLocationHistoryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/driver"
            element={
              <ProtectedRoute roles={[ROLES.DRIVER]}>
                <DriverDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/employee"
            element={
              <ProtectedRoute roles={[ROLES.EMPLOYEE]}>
                <EmployeeDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/employee/track-driver"
            element={
              <ProtectedRoute roles={[ROLES.EMPLOYEE]}>
                <TrackYourDriverPage />
              </ProtectedRoute>
            }
          />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};
