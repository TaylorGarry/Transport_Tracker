import type { Permission, Role } from "../constants/access";

export interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
}

export interface ApiErrorBody {
  success: false;
  message: string;
  code: string;
  details?: unknown;
}

export interface AuthUser {
  id: string;
  employeeId?: string;
  vehicleNumber?: string;
  name: string;
  email: string;
  phone?: string;
  role: Role;
  permissions: Permission[];
  isActive: boolean;
  lastLoginAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Employee {
  id: string;
  employeeId: string;
  pseudoName: string;
  name: string;
  email: string;
  phone?: string;
  department?: string;
  designation?: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Cab {
  id: string;
  cabNumber: string;
  registrationNumber: string;
  capacity: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface TransportRoute {
  id: string;
  routeName: string;
  routeCode: string;
  pickupLocations: string[];
  dropLocation: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Shift {
  id: string;
  shiftName: string;
  shiftCode: string;
  startTime: string;
  endTime: string;
  isOvernight: boolean;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface WeeklyRoster {
  id: string;
  weekStartDate: string;
  weekEndDate: string;
  status: "DRAFT" | "PUBLISHED";
  createdBy: AuthUser | string;
  createdAt?: string;
  updatedAt?: string;
  assignments?: RosterAssignment[];
}

export type RosterDailyStatus =
  | "P"
  | "WO"
  | "L"
  | "NCNS"
  | "UL"
  | "LWP"
  | "BL"
  | "H"
  | "LWD"
  | "HD"
  | "OT"
  | "FWO"
  | "EXIT"
  | "SELF"
  | "DID_NOT_BOARD"
  | "CAB_MOVED"
  | "NO_CHANGE";

export type TransportStatus = "PENDING" | RosterDailyStatus | "CAB_ARRANGED";
export type TripLegStatus = "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED" | "NOT_REQUIRED" | "SKIPPED";
export type AssignmentOtpStatus = "NOT_GENERATED" | "GENERATED" | "VERIFIED" | "FAILED" | "NOT_REQUIRED";

export interface RosterAssignment {
  id: string;
  rosterId: string;
  rosterDate: string;
  employeeId: string;
  driverId: string;
  cabId: string;
  routeId: string;
  shiftId: string;
  pickupLocation: string;
  shiftStartDateTime?: string;
  shiftEndDateTime?: string;
  pickupDateTime: string;
  dropLocation: string;
  dropDateTime: string;
  rosterStatus?: RosterDailyStatus;
  originalRosterStatus?: string;
  transportStatus?: TransportStatus;
  exceptionReason?: string;
  exceptionComment?: string;
  pickupStatus?: TripLegStatus;
  dropStatus?: TripLegStatus;
  pickupOtpStatus?: AssignmentOtpStatus;
  dropOtpStatus?: AssignmentOtpStatus;
  calledInformed?: boolean;
  calledInformedAt?: string;
  pickupTimestamp?: string;
  dropTimestamp?: string;
  ncnsTimestamp?: string;
  transportInstructions?: string;
  status: "ASSIGNED" | "CANCELLED";
  employee?: Employee;
  driver?: AuthUser;
  cab?: Cab;
  route?: TransportRoute;
  shift?: Shift;
  roster?: WeeklyRoster;
  createdAt?: string;
  updatedAt?: string;
}

export interface DashboardEmployee {
  id: string;
  employee: Employee;
  pickupLocation: string;
  pickupDateTime: string;
  dropLocation: string;
  dropDateTime: string;
  status: "ASSIGNED" | "CANCELLED";
  transportInstructions?: string;
  rosterStatus?: RosterDailyStatus;
  originalRosterStatus?: string;
  transportStatus?: TransportStatus;
  pickupStatus?: TripLegStatus;
  dropStatus?: TripLegStatus;
  pickupOtpStatus?: AssignmentOtpStatus;
  dropOtpStatus?: AssignmentOtpStatus;
  calledInformed?: boolean;
  exceptionReason?: string;
  exceptionComment?: string;
  pickupTimestamp?: string;
  dropTimestamp?: string;
  ncnsTimestamp?: string;
}

export interface EmployeeAssignment {
  id: string;
  employee: Employee;
  route: TransportRoute;
  cab: Cab;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface LoginResponse {
  token: string;
  user: AuthUser;
}

export interface PaginatedUsers {
  items: AuthUser[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface PaginatedEmployees {
  items: Employee[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface PaginatedDrivers {
  items: AuthUser[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface PaginatedCabs {
  items: Cab[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface PaginatedRoutes {
  items: TransportRoute[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface PaginatedAssignments {
  items: EmployeeAssignment[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface PaginatedShifts {
  items: Shift[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface PaginatedRosters {
  items: WeeklyRoster[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface PaginatedRosterAssignments {
  items: RosterAssignment[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface DriverDashboardGroup {
  rosterDate: string;
  shiftId: string;
  cabId: string;
  routeId: string;
  cab: Cab;
  route: TransportRoute;
  shift: Shift;
  driver: AuthUser;
  employees: DashboardEmployee[];
}

export interface EmployeeDashboardGroup {
  rosterDate: string;
  shiftId: string;
  cabId: string;
  routeId: string;
  cab: Cab;
  route: TransportRoute;
  shift: Shift;
  driver: AuthUser;
  employees: DashboardEmployee[];
}

export interface ManagerSummary {
  rosterDate: string;
  totalEmployeesAssigned: number;
  driversAssigned: number;
  cabsUsed: number;
  routes: number;
  groups: Array<{
    rosterDate: string;
    shiftId: string;
    cabId: string;
    routeId: string;
    driverId: string;
    driver: AuthUser;
    cab: Cab;
    route: TransportRoute;
    shift: Shift;
    employees: DashboardEmployee[];
  }>;
}
