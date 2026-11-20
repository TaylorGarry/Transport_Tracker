import { apiClient } from "../../api/client";
import type { Permission, Role } from "../../constants/access";
import type { AuthUser, PaginatedUsers, UserSummary } from "../../types/api";

export interface ListUsersParams {
  search?: string;
  role?: Role | "";
  status?: "active" | "inactive" | "";
  page?: number;
  limit?: number;
}

export interface UserPayload {
  employeeId?: string;
  name: string;
  email: string;
  phone?: string;
  password?: string;
  confirmPassword?: string;
  role: Role;
  permissions: Permission[];
  isActive: boolean;
}

const toQueryString = (params: ListUsersParams) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      query.set(key, String(value));
    }
  });
  const value = query.toString();
  return value ? `?${value}` : "";
};

export const usersApi = {
  list(params: ListUsersParams) {
    return apiClient<PaginatedUsers>(`/users${toQueryString(params)}`);
  },
  summary() {
    return apiClient<UserSummary>("/users/summary");
  },
  create(payload: UserPayload & { password: string; confirmPassword: string }) {
    return apiClient<{ user: AuthUser }>("/users", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  update(id: string, payload: Partial<UserPayload>) {
    return apiClient<{ user: AuthUser }>(`/users/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },
  updateStatus(id: string, isActive: boolean) {
    return apiClient<{ user: AuthUser }>(`/users/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ isActive }),
    });
  },
  updatePermissions(id: string, permissions: Permission[]) {
    return apiClient<{ user: AuthUser }>(`/users/${id}/permissions`, {
      method: "PUT",
      body: JSON.stringify({ permissions }),
    });
  },
  permissions() {
    return apiClient<{ permissions: Permission[] }>("/permissions");
  },
};
