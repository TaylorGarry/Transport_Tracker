import { apiClient } from "../../api/client";
import type { AuthUser, LoginResponse } from "../../types/api";

export interface LoginRequest {
  identifier: string;
  password: string;
}

export const authApi = {
  login(payload: LoginRequest) {
    return apiClient<LoginResponse>("/auth/login", {
      method: "POST",
      auth: false,
      body: JSON.stringify(payload),
    });
  },
  me() {
    return apiClient<{ user: AuthUser }>("/auth/me");
  },
  logout() {
    return apiClient<void>("/auth/logout", { method: "POST" });
  },
  changePassword(payload: { currentPassword: string; newPassword: string }) {
    return apiClient<void>("/auth/change-password", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
};
