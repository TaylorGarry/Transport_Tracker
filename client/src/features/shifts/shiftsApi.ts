import { apiClient } from "../../api/client";
import type { PaginatedShifts, Shift } from "../../types/api";

export interface ShiftPayload {
  shiftName: string;
  shiftCode: string;
  startTime: string;
  endTime: string;
  isOvernight: boolean;
  isActive: boolean;
}

export interface ShiftsQueryParams {
  search?: string;
  status?: "active" | "inactive" | "";
  page?: number;
  limit?: number;
}

const toQueryString = (params: ShiftsQueryParams) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      query.set(key, String(value));
    }
  });
  const value = query.toString();
  return value ? `?${value}` : "";
};

export const shiftsApi = {
  list(params: ShiftsQueryParams) {
    return apiClient<PaginatedShifts>(`/shifts${toQueryString(params)}`);
  },
  get(id: string) {
    return apiClient<{ shift: Shift }>(`/shifts/${id}`);
  },
  create(payload: ShiftPayload) {
    return apiClient<{ shift: Shift }>("/shifts", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  update(id: string, payload: Partial<ShiftPayload>) {
    return apiClient<{ shift: Shift }>(`/shifts/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },
  updateStatus(id: string, isActive: boolean) {
    return apiClient<{ shift: Shift }>(`/shifts/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ isActive }),
    });
  },
};
