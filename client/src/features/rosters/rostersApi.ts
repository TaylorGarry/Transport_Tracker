// import { apiClient } from "../../api/client";
// import type {
//   DriverDashboardGroup,
//   EmployeeDashboardGroup,
//   ManagerSummary,
//   PaginatedRosterAssignments,
//   PaginatedRosters,
//   RosterAssignment,
//   WeeklyRoster,
// } from "../../types/api";

// export interface RosterPayload {
//   weekStartDate: string;
//   weekEndDate: string;
// }

// export interface RosterAssignmentPayload {
//   rosterId: string;
//   rosterDate: string;
//   employeeId: string;
//   driverId: string;
//   cabId: string;
//   routeId: string;
//   shiftId: string;
//   pickupLocation: string;
//   pickupDateTime: string;
//   dropLocation: string;
//   dropDateTime: string;
//   transportInstructions?: string;
//   status: "ASSIGNED" | "CANCELLED";
// }

// export interface BulkRosterAssignmentPayload extends Omit<RosterAssignmentPayload, "employeeId" | "pickupLocation" | "rosterDate"> {
//   rosterDates: string[];
//   employeeAssignments: Array<{
//     employeeId: string;
//     pickupLocation: string;
//   }>;
// }

// export interface RostersQueryParams {
//   search?: string;
//   status?: "DRAFT" | "PUBLISHED" | "";
//   rosterDate?: string;
//   page?: number;
//   limit?: number;
// }

// export interface RosterAssignmentsQueryParams {
//   search?: string;
//   driverId?: string;
//   cabId?: string;
//   routeId?: string;
//   shiftId?: string;
//   status?: "ASSIGNED" | "CANCELLED" | "";
//   rosterDate?: string;
//   page?: number;
//   limit?: number;
// }

// const toQueryString = (params: object) => {
//   const query = new URLSearchParams();
//   Object.entries(params as Record<string, string | number | undefined | "">).forEach(([key, value]) => {
//     if (value !== undefined && value !== "") {
//       query.set(key, String(value));
//     }
//   });
//   const value = query.toString();
//   return value ? `?${value}` : "";
// };

// export const rostersApi = {
//   list(params: RostersQueryParams) {
//     return apiClient<PaginatedRosters>(`/rosters${toQueryString(params)}`);
//   },
//   get(id: string) {
//     return apiClient<{ roster: WeeklyRoster & { assignments: RosterAssignment[] } }>(`/rosters/${id}`);
//   },
//   create(payload: RosterPayload) {
//     return apiClient<{ roster: WeeklyRoster }>("/rosters", {
//       method: "POST",
//       body: JSON.stringify(payload),
//     });
//   },
//   update(id: string, payload: Partial<RosterPayload> & { status?: "DRAFT" | "PUBLISHED" }) {
//     return apiClient<{ roster: WeeklyRoster }>(`/rosters/${id}`, {
//       method: "PATCH",
//       body: JSON.stringify(payload),
//     });
//   },
//   publish(id: string) {
//     return apiClient<{ roster: WeeklyRoster }>(`/rosters/${id}/publish`, {
//       method: "POST",
//       body: JSON.stringify({}),
//     });
//   },
//   summary(rosterDate?: string) {
//     return apiClient<ManagerSummary>(`/rosters/summary${rosterDate ? `?rosterDate=${encodeURIComponent(rosterDate)}` : ""}`);
//   },
//   driverDashboard(rosterDate?: string) {
//     return apiClient<DriverDashboardGroup[]>(`/rosters/driver${rosterDate ? `?rosterDate=${encodeURIComponent(rosterDate)}` : ""}`);
//   },
//   employeeDashboard(rosterDate?: string) {
//     return apiClient<EmployeeDashboardGroup[]>(`/rosters/my${rosterDate ? `?rosterDate=${encodeURIComponent(rosterDate)}` : ""}`);
//   },
// };

// export const rosterAssignmentsApi = {
//   list(params: RosterAssignmentsQueryParams) {
//     return apiClient<PaginatedRosterAssignments>(`/roster-assignments${toQueryString(params)}`);
//   },
//   create(payload: RosterAssignmentPayload) {
//     return apiClient<{ rosterAssignment: RosterAssignment }>("/roster-assignments", {
//       method: "POST",
//       body: JSON.stringify(payload),
//     });
//   },
//   createBulk(payload: BulkRosterAssignmentPayload) {
//     return apiClient<{ rosterAssignments: RosterAssignment[]; assignmentCount: number }>("/roster-assignments/bulk", {
//       method: "POST",
//       body: JSON.stringify(payload),
//     });
//   },
//   update(id: string, payload: Partial<RosterAssignmentPayload>) {
//     return apiClient<{ rosterAssignment: RosterAssignment }>(`/roster-assignments/${id}`, {
//       method: "PATCH",
//       body: JSON.stringify(payload),
//     });
//   },
//   delete(id: string) {
//     return apiClient<void>(`/roster-assignments/${id}`, {
//       method: "DELETE",
//     });
//   },
// };




import { apiClient } from "../../api/client";
import type {
  DriverDashboardGroup,
  EmployeeDashboardGroup,
  ManagerSummary,
  PaginatedRosterAssignments,
  PaginatedRosters,
  RosterAssignment,
  WeeklyRoster,
} from "../../types/api";

export interface RosterPayload {
  weekStartDate: string;
  weekEndDate: string;
}

export interface RosterAssignmentPayload {
  rosterId: string;
  rosterDate: string;
  employeeId: string;
  driverId: string;
  cabId: string;
  routeId: string;
  shiftId: string;
  pickupLocation: string;
  pickupDateTime: string;
  dropLocation: string;
  dropDateTime: string;
  startDropDateTime?: string;
  endDropDateTime?: string;
  transportInstructions?: string;
  status: "ASSIGNED" | "CANCELLED";
  // Add these for full update support
  rosterStatus?: string;
  shiftStartDateTime?: string;
  shiftEndDateTime?: string;
}

export interface BulkRosterAssignmentPayload {
  rosterId: string;
  rosterDates: string[];
  employeeAssignments: Array<{
    employeeId: string;
    pickupLocation: string;
    pickupTime: string;
    startDropTime: string;
    endDropTime: string;
  }>;
  driverId: string;
  cabId: string;
  routeId: string;
  shiftId: string;
  pickupDateTime: string;
  dropLocation: string;
  dropDateTime: string;
  startDropDateTime?: string;
  endDropDateTime?: string;
  transportInstructions?: string;
  status: "ASSIGNED" | "CANCELLED";
  rosterStatus?: string;
  shiftStartDateTime?: string;
  shiftEndDateTime?: string;
}

export interface RosterStatusImportPayload {
  rows: Array<{
    employeeId: string;
    rosterDate: string;
    rosterStatus: string;
  }>;
  sourceFileName?: string;
}

export interface RostersQueryParams {
  search?: string;
  status?: "DRAFT" | "PUBLISHED" | "";
  rosterDate?: string;
  page?: number;
  limit?: number;
}

export interface RosterAssignmentsQueryParams {
  search?: string;
  driverId?: string;
  cabId?: string;
  routeId?: string;
  shiftId?: string;
  status?: "ASSIGNED" | "CANCELLED" | "";
  rosterDate?: string;
  page?: number;
  limit?: number;
}

const toQueryString = (params: object) => {
  const query = new URLSearchParams();
  Object.entries(params as Record<string, string | number | undefined | "">).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      query.set(key, String(value));
    }
  });
  const value = query.toString();
  return value ? `?${value}` : "";
};

export const rostersApi = {
  list(params: RostersQueryParams) {
    return apiClient<PaginatedRosters>(`/rosters${toQueryString(params)}`);
  },
  get(id: string) {
    return apiClient<{ roster: WeeklyRoster & { assignments: RosterAssignment[] } }>(`/rosters/${id}`);
  },
  create(payload: RosterPayload) {
    return apiClient<{ roster: WeeklyRoster }>("/rosters", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  delete(id: string) {
    return apiClient<void>(`/rosters/${id}`, {
      method: "DELETE",
    });
  },
  update(id: string, payload: Partial<RosterPayload> & { status?: "DRAFT" | "PUBLISHED" }) {
    return apiClient<{ roster: WeeklyRoster }>(`/rosters/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },
  publish(id: string) {
    return apiClient<{ roster: WeeklyRoster }>(`/rosters/${id}/publish`, {
      method: "POST",
      body: JSON.stringify({}),
    });
  },
  importStatuses(id: string, payload: RosterStatusImportPayload) {
    return apiClient<{
      rosterId: string;
      sourceFileName: string;
      totalRows: number;
      uniqueRows: number;
      matchedRows: number;
      updatedAssignments: number;
      skippedRows: number;
      issues: string[];
    }>(`/rosters/${id}/status-import`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  summary(rosterDate?: string) {
    return apiClient<ManagerSummary>(`/rosters/summary${rosterDate ? `?rosterDate=${encodeURIComponent(rosterDate)}` : ""}`);
  },
  driverDashboard(rosterDate?: string) {
    return apiClient<DriverDashboardGroup[]>(`/rosters/driver${rosterDate ? `?rosterDate=${encodeURIComponent(rosterDate)}` : ""}`);
  },
  employeeDashboard(rosterDate?: string) {
    return apiClient<EmployeeDashboardGroup[]>(`/rosters/my${rosterDate ? `?rosterDate=${encodeURIComponent(rosterDate)}` : ""}`);
  },
};

export const rosterAssignmentsApi = {
  list(params: RosterAssignmentsQueryParams) {
    return apiClient<PaginatedRosterAssignments>(`/roster-assignments${toQueryString(params)}`);
  },
  create(payload: RosterAssignmentPayload) {
    return apiClient<{ rosterAssignment: RosterAssignment }>("/roster-assignments", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  createBulk(payload: BulkRosterAssignmentPayload) {
    return apiClient<{ rosterAssignments: RosterAssignment[]; assignmentCount: number }>("/roster-assignments/bulk", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  update(id: string, payload: Partial<RosterAssignmentPayload>) {
    return apiClient<{ rosterAssignment: RosterAssignment }>(`/roster-assignments/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },
  delete(id: string) {
    return apiClient<void>(`/roster-assignments/${id}`, {
      method: "DELETE",
    });
  },
};
