import { apiClient } from "../../api/client";
import type { PaginatedRoutes, TransportRoute } from "../../types/api";

export interface RoutePayload {
  routeName: string;
  routeCode: string;
  pickupLocations: string[];
  dropLocation: string;
  isActive: boolean;
}

export interface RoutesQueryParams {
  search?: string;
  status?: "active" | "inactive" | "";
  page?: number;
  limit?: number;
}

const toQueryString = (params: RoutesQueryParams) => {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      query.set(key, String(value));
    }
  });

  const value = query.toString();
  return value ? `?${value}` : "";
};

export const routesApi = {
  list(params: RoutesQueryParams) {
    return apiClient<PaginatedRoutes>(`/routes${toQueryString(params)}`);
  },

  get(id: string) {
    return apiClient<{ route: TransportRoute }>(`/routes/${id}`);
  },

  create(payload: RoutePayload) {
    return apiClient<{ route: TransportRoute }>("/routes", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  update(id: string, payload: Partial<RoutePayload>) {
    return apiClient<{ route: TransportRoute }>(`/routes/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  updateStatus(id: string, isActive: boolean) {
    return apiClient<{ route: TransportRoute }>(`/routes/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ isActive }),
    });
  },

  // Delete route from database
  delete(id: string) {
    return apiClient<{ message?: string }>(`/routes/${id}`, {
      method: "DELETE",
    });
  },
};