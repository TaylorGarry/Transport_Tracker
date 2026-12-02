import { apiClient } from "../../api/client";
import type { Cab, PaginatedCabs } from "../../types/api";

export interface CabPayload {
  cabNumber: string;
  registrationNumber: string;
  capacity: number;
  isActive: boolean;
}

export interface CabsQueryParams {
  search?: string;
  status?: "active" | "inactive" | "";
  page?: number;
  limit?: number;
}

const toQueryString = (params: CabsQueryParams) => {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      query.set(key, String(value));
    }
  });

  const value = query.toString();
  return value ? `?${value}` : "";
};

export const cabsApi = {
  list(params: CabsQueryParams) {
    return apiClient<PaginatedCabs>(
      `/cabs${toQueryString(params)}`
    );
  },

  get(id: string) {
    return apiClient<{ cab: Cab }>(`/cabs/${id}`);
  },

  create(payload: CabPayload) {
    return apiClient<{ cab: Cab }>("/cabs", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  update(id: string, payload: Partial<CabPayload>) {
    return apiClient<{ cab: Cab }>(`/cabs/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  updateStatus(id: string, isActive: boolean) {
    return apiClient<{ cab: Cab }>(`/cabs/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ isActive }),
    });
  },

  delete(id: string) {
  return apiClient<{ message?: string }>(`/cabs/${id}`, {
    method: "DELETE",
  });
},
};