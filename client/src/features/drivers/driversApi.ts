import { apiClient } from "../../api/client";
import type { AuthUser, DriverSummary, PaginatedDrivers } from "../../types/api";

export interface ListDriversParams {
  search?: string;
  status?: "active" | "inactive" | "";
  page?: number;
  limit?: number;
}

export interface DriverPayload {
  vehicleNumber?: string;
  name: string;
  email: string;
  phone?: string;
  password?: string;
  confirmPassword?: string;
  isActive: boolean;
}

const toQueryString = (params: ListDriversParams) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      query.set(key, String(value));
    }
  });
  const value = query.toString();
  return value ? `?${value}` : "";
};

export const driversApi = {
  list(params: ListDriversParams) {
    return apiClient<PaginatedDrivers>(`/drivers${toQueryString(params)}`);
  },
  summary() {
    return apiClient<DriverSummary>("/drivers/summary");
  },
  get(id: string) {
    return apiClient<{ driver: AuthUser }>(`/drivers/${id}`);
  },
  create(payload: DriverPayload & { password: string; confirmPassword: string }) {
    return apiClient<{ driver: AuthUser }>("/drivers", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  update(id: string, payload: Partial<DriverPayload>) {
    return apiClient<{ driver: AuthUser }>(`/drivers/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },
  updateStatus(id: string, isActive: boolean) {
    return apiClient<{ driver: AuthUser }>(`/drivers/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ isActive }),
    });
  },
  delete(id: string) {
    return apiClient<void>(`/drivers/${id}`, {
      method: "DELETE",
    });
  },
};
