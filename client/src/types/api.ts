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
  cabId?: string;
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

export interface TaskManagerEmployee {
  id: string;
  _id?: string;
  empId?: string;
  employeeId?: string;
  username?: string;
  realName?: string;
  pseudoName?: string;
  name: string;
  email?: string;
  personalEmailId?: string;
  contactNumber?: string;
  phone?: string;
  department?: string;
  designation?: string;
  officeLocation?: string;
  transportOffice?: string;
  pickupLocation?: string;
  profilePhotoUrl?: string;
  accountType: string;
  isActive?: boolean;
  employmentStatus?: string;
  shift?: string;
  shiftStartHour?: number;
  shiftEndHour?: number;
  dob?: string;
  dateOfJoining?: string;
  permanentAddress?: string;
  currentAddress?: string;
  bloodGroup?: string;
  emergencyContactName?: string;
  emergencyContactNumber?: string;
  emergencyContactRelation?: string;
  employmentType?: string;
  docsStatus?: string;
  isCoreTeam?: boolean;
  isTeamLeader?: boolean;
  policyDocuments?: string[];
  policyAgreed?: boolean;
  createdAt?: string;
  updatedAt?: string;
  [key: string]: unknown;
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
  createdBy: AuthUser | string | null;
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
export type AssignmentOtpStatus = "NOT_GENERATED" | "ACTIVE" | "GENERATED" | "VERIFIED" | "FAILED" | "NOT_REQUIRED";
export type TransportRequestType = "CAB_REASSIGNMENT" | "CAB_ARRANGEMENT" | "PICKUP_DISCONTINUATION";
export type TransportRequestStatus = "PENDING" | "APPROVED" | "REJECTED" | "ARRANGED" | "CANCELLED";

export interface TransportRequest {
  id?: string;
  _id?: string;
  requestType: TransportRequestType;
  status: TransportRequestStatus;
  reason: string;
  comment?: string;
  reviewComment?: string;
  rosterDate: string;
  employeeId: string | TaskManagerEmployee;
  assignmentId: string | RosterAssignment;
  reviewedBy?: string | AuthUser;
  reviewedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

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
  startDropDateTime?: string;
  endDropDateTime?: string;
  rosterStatus?: RosterDailyStatus;
  originalRosterStatus?: string;
  rosterStatusImported?: boolean;
  transportRequestId?: string;
  transportRequestType?: TransportRequestType;
  transportRequestStatus?: TransportRequestStatus;
  transportRequestReason?: string;
  transportRequestComment?: string;
  transportRequestReviewComment?: string;
  transportRequestReviewedAt?: string;
  transportStatus?: TransportStatus;
  exceptionReason?: string;
  exceptionComment?: string;
  pickupStatus?: TripLegStatus;
  dropStatus?: TripLegStatus;
  pickupOtpStatus?: AssignmentOtpStatus;
  dropOtpStatus?: AssignmentOtpStatus;
  endPickupOtpStatus?: AssignmentOtpStatus;
  endDropOtpStatus?: AssignmentOtpStatus;
  startPickupLocation?: TransportTimelineLocation;
  endPickupLocation?: TransportTimelineLocation;
  startDropLocation?: TransportTimelineLocation;
  liveDriverLocation?: TransportTimelineLocation;
  liveTrackingStage?: "PICKUP" | "DROP";
  endDropLocation?: TransportTimelineLocation;
  calledInformed?: boolean;
  calledInformedAt?: string;
  pickupTimestamp?: string;
  dropTimestamp?: string;
  ncnsTimestamp?: string;
  transportInstructions?: string;
  status: "ASSIGNED" | "CANCELLED";
  employee?: TaskManagerEmployee;
  driver?: AuthUser;
  cab?: Cab;
  route?: TransportRoute;
  shift?: Shift;
  roster?: WeeklyRoster;
  createdAt?: string;
  updatedAt?: string;
}

export interface TransportTimelineRow {
  id: string;
  rosterDate: string;
  employee: Pick<TaskManagerEmployee, "id" | "employeeId" | "empId" | "pseudoName" | "name">;
  driverName: string;
  cabNumber: string;
  startPickupTime?: string;
  startPickupLocation?: TransportTimelineLocation;
  startPickupDriverLocation?: TransportTimelineLocation;
  endPickupTime?: string;
  endPickupLocation?: TransportTimelineLocation;
  endPickupDriverLocation?: TransportTimelineLocation;
  startDropTime?: string;
  startDropLocation?: TransportTimelineLocation;
  startDropDriverLocation?: TransportTimelineLocation;
  endDropTime?: string;
  endDropLocation?: TransportTimelineLocation;
  endDropDriverLocation?: TransportTimelineLocation;
}

export interface TransportTimelineLocation {
  latitude?: number;
  longitude?: number;
  accuracy?: number;
  locationText?: string;
  address?: string;
  timestamp?: string;
}

export interface DashboardEmployee {
  id: string;
  employee: TaskManagerEmployee;
  pickupLocation: string;
  pickupDateTime: string;
  dropLocation: string;
  dropDateTime: string;
  startDropDateTime?: string;
  endDropDateTime?: string;
  status: "ASSIGNED" | "CANCELLED";
  transportInstructions?: string;
  rosterStatus?: RosterDailyStatus;
  originalRosterStatus?: string;
  rosterStatusImported?: boolean;
  transportStatus?: TransportStatus;
  transportRequestId?: string;
  transportRequestType?: TransportRequestType;
  transportRequestStatus?: TransportRequestStatus;
  transportRequestReason?: string;
  transportRequestComment?: string;
  transportRequestReviewComment?: string;
  transportRequestReviewedAt?: string;
  pickupStatus?: TripLegStatus;
  dropStatus?: TripLegStatus;
  pickupOtpStatus?: AssignmentOtpStatus;
  dropOtpStatus?: AssignmentOtpStatus;
  endPickupOtpStatus?: AssignmentOtpStatus;
  endDropOtpStatus?: AssignmentOtpStatus;
  endPickupLocation?: TransportTimelineLocation;
  endDropLocation?: TransportTimelineLocation;
  startPickupLocation?: TransportTimelineLocation;
  startDropLocation?: TransportTimelineLocation;
  liveDriverLocation?: TransportTimelineLocation;
  liveTrackingStage?: "PICKUP" | "DROP";
  calledInformed?: boolean;
  exceptionReason?: string;
  exceptionComment?: string;
  pickupTimestamp?: string;
  dropTimestamp?: string;
  ncnsTimestamp?: string;
}

export interface EmployeeAssignment {
  id: string;
  employee: TaskManagerEmployee;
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

export interface Paginated<T> {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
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

export interface UserSummary {
  total: number;
  active: number;
  inactive: number;
  superAdmins: number;
  transportManagers: number;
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

export interface DriverSummary {
  total: number;
  active: number;
  inactive: number;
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


export interface PaginatedTaskManagerEmployees {
  items: TaskManagerEmployee[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface TaskManagerEmployeeSummary {
  total: number;
  active: number;
  inactive: number;
  departments: number;
}
