import { apiClient } from "../../api/client";
import type { EmployeeAssignment, PaginatedAssignments } from "../../types/api";

export interface AssignmentPayload {
  employeeId: string;
  routeId: string;
  cabId: string;
  isActive: boolean;
}

export interface AssignmentsQueryParams {
  search?: string;
  status?: "active" | "inactive" | "";
  page?: number;
  limit?: number;
}

const toQueryString = (params: AssignmentsQueryParams) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      query.set(key, String(value));
    }
  });
  const value = query.toString();
  return value ? `?${value}` : "";
};

export const assignmentsApi = {
  list(params: AssignmentsQueryParams) {
    return apiClient<PaginatedAssignments>(`/assignments${toQueryString(params)}`);
  },
  get(id: string) {
    return apiClient<{ assignment: EmployeeAssignment }>(`/assignments/${id}`);
  },
  create(payload: AssignmentPayload) {
    return apiClient<{ assignment: EmployeeAssignment }>("/assignments", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  update(id: string, payload: Partial<AssignmentPayload>) {
    return apiClient<{ assignment: EmployeeAssignment }>(`/assignments/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },
  delete(id: string) {
    return apiClient<void>(`/assignments/${id}`, {
      method: "DELETE",
    });
  },
};
