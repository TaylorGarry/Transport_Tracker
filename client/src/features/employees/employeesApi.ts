import { apiClient } from "../../api/client";
import type { Employee, PaginatedEmployees } from "../../types/api";

export interface ListEmployeesParams {
  search?: string;
  status?: "active" | "inactive" | "";
  page?: number;
  limit?: number;
}

export interface EmployeePayload {
  employeeId: string;
  pseudoName: string;
  name: string;
  email: string;
  phone?: string;
  department?: string;
  designation?: string;
  isActive: boolean;
}

const toQueryString = (params: ListEmployeesParams) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      query.set(key, String(value));
    }
  });
  const value = query.toString();
  return value ? `?${value}` : "";
};

export const employeesApi = {
  list(params: ListEmployeesParams) {
    return apiClient<PaginatedEmployees>(`/employees${toQueryString(params)}`);
  },
  get(id: string) {
    return apiClient<{ employee: Employee }>(`/employees/${id}`);
  },
  create(payload: EmployeePayload) {
    return apiClient<{ employee: Employee }>("/employees", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  update(id: string, payload: Partial<EmployeePayload>) {
    return apiClient<{ employee: Employee }>(`/employees/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },
  updateStatus(id: string, isActive: boolean) {
    return apiClient<{ employee: Employee }>(`/employees/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ isActive }),
    });
  },
};
