import { apiClient } from "../../api/client";
import type { AuthUser, LoginResponse } from "../../types/api";
import { deviceMetadata, getDeviceIdentity, signDeviceMessage } from "./deviceIdentity";

export interface LoginRequest {
  identifier: string;
  password: string;
  replacementCode?: string;
}

export const authApi = {
  login(payload: LoginRequest) {
    return (async () => {
    let identity: Awaited<ReturnType<typeof getDeviceIdentity>> | undefined;
    try { identity = await getDeviceIdentity(); } catch { /* Privileged accounts can authenticate without browser device storage. */ }
    const metadata = identity ? deviceMetadata() : undefined;
    const result = await apiClient<LoginResponse | { challengeId: string; challenge: string; purpose: "login" | "registration" }>("/auth/login", {
      method: "POST",
      auth: false,
      body: JSON.stringify({ ...payload, ...(identity ? { deviceId: identity.deviceId, publicKey: identity.publicKey, ...metadata } : {}) }),
    });
    if ("token" in result) return result;
    if (!identity) throw new Error("This browser cannot securely register a device. Use a supported browser with Web Crypto and IndexedDB.");
    const signature = await signDeviceMessage(result.challenge, identity.privateKey);
    return apiClient<LoginResponse>("/auth/device-login/complete", {
      method: "POST",
      auth: false,
      body: JSON.stringify({ challengeId: result.challengeId, signature, deviceId: identity.deviceId, ...(result.purpose === "registration" ? { publicKey: identity.publicKey, ...metadata } : {}) }),
    });
    })();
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
