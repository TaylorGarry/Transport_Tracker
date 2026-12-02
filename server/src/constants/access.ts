export const ROLES = {
  SUPER_ADMIN: "SUPER_ADMIN",
  TRANSPORT_MANAGER: "TRANSPORT_MANAGER",
  DRIVER: "DRIVER",
  EMPLOYEE: "EMPLOYEE",
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const normalizeLegacyRole = (value: unknown): Role | null => {
  if (typeof value !== "string") {
    return null;
  }

  const normalized = value.trim().replace(/[\s_-]/g, "").toLowerCase();
  switch (normalized) {
    case "superadmin":
      return ROLES.SUPER_ADMIN;
    case "admin":
    case "transportmanager":
      return ROLES.TRANSPORT_MANAGER;
    case "driver":
      return ROLES.DRIVER;
    case "employee":
      return ROLES.EMPLOYEE;
    default:
      return null;
  }
};

export const isLegacyAdminRole = (value: unknown): boolean =>
  typeof value === "string" && value.trim().toLowerCase() === "admin";

export const PERMISSIONS = {
  CREATE_DRIVER: "CREATE_DRIVER",
  EDIT_DRIVER: "EDIT_DRIVER",
  MANAGE_EMPLOYEES: "MANAGE_EMPLOYEES",
  MANAGE_CABS: "MANAGE_CABS",
  ASSIGN_EMPLOYEES: "ASSIGN_EMPLOYEES",
  ASSIGN_DRIVER: "ASSIGN_DRIVER",
  ASSIGN_CAB: "ASSIGN_CAB",
  MANAGE_ROUTES: "MANAGE_ROUTES",
  MANAGE_ASSIGNMENTS: "MANAGE_ASSIGNMENTS",
  MANAGE_SHIFTS: "MANAGE_SHIFTS",
  MANAGE_ROSTERS: "MANAGE_ROSTERS",
  MANAGE_TRIPS: "MANAGE_TRIPS",
  MANAGE_CAB_REQUESTS: "MANAGE_CAB_REQUESTS",
  MANAGE_DISCONTINUATIONS: "MANAGE_DISCONTINUATIONS",
  MANAGE_NCNS: "MANAGE_NCNS",
  VIEW_DAILY_RECORDS: "VIEW_DAILY_RECORDS",
  VIEW_REPORTS: "VIEW_REPORTS",
  VIEW_DRIVER_INFORMATION: "VIEW_DRIVER_INFORMATION",
  MANAGE_OFFICE_IPS: "MANAGE_OFFICE_IPS",
  VIEW_AUDIT_HISTORY: "VIEW_AUDIT_HISTORY",
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ROLE_VALUES = Object.values(ROLES) as [Role, ...Role[]];
export const PERMISSION_VALUES = Object.values(PERMISSIONS) as [Permission, ...Permission[]];
