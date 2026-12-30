import { tokenStore } from "./tokenStore";
import type { ApiEnvelope, ApiErrorBody } from "../types/api";
import { signApiRequest } from "../features/auth/deviceIdentity";

// const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5000/api";
export const API_URL = import.meta.env.VITE_API_URL ?? "https://transport-tracker-ekjal.ondigitalocean.app/api";

export class ApiClientError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, body: ApiErrorBody) {
    super(body.message);
    this.status = status;
    this.code = body.code;
    this.details = body.details;
  }
}

interface RequestOptions extends RequestInit {
  auth?: boolean;
}

const requiresDeviceProof = (token: string): boolean => {
  try {
    const encoded = token.split(".")[1].replaceAll("-", "+").replaceAll("_", "/");
    const payload = JSON.parse(atob(encoded)) as { role?: string };
    return payload.role !== "SUPER_ADMIN" && payload.role !== "TRANSPORT_MANAGER";
  } catch { return true; }
};

export const apiClient = async <T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> => {
  const headers = new Headers(options.headers);
  const token = tokenStore.get();

  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }

  if (options.auth !== false && token) {
    headers.set("Authorization", `Bearer ${token}`);
    if (requiresDeviceProof(token)) {
      const requestUrl = new URL(`${API_URL}${path}`, window.location.origin);
      const requestPath = requestUrl.pathname + requestUrl.search;
      const proof = await signApiRequest(options.method ?? "GET", requestPath, token);
      headers.set("X-Device-Id", proof.deviceId);
      headers.set("X-Device-Timestamp", proof.timestamp);
      headers.set("X-Device-Nonce", proof.nonce);
      headers.set("X-Device-Signature", proof.signature);
    }
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const body: unknown = await response.json();

  if (!response.ok) {
    throw new ApiClientError(
      response.status,
      body as ApiErrorBody,
    );
  }

  // Handle standard API responses:
  // { success: true, data: ... }
  if (
    body !== null &&
    typeof body === "object" &&
    "success" in body &&
    "data" in body
  ) {
    return (body as ApiEnvelope<T>).data;
  }

  // Handle direct API responses:
  // { items: [...], pagination: {...} }
  return body as T;
};

export const streamApi = async (path: string, onEvent: (name: string, data: unknown) => void, signal: AbortSignal) => {
  const token = tokenStore.get();
  if (!token) throw new Error("Authentication is required.");
  const response = await fetch(`${API_URL}${path}`, { headers: { Authorization: `Bearer ${token}`, Accept: "text/event-stream" }, signal });
  if (!response.ok || !response.body) throw new Error("Live tracking stream is unavailable.");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (!signal.aborted) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const messages = buffer.split("\n\n");
    buffer = messages.pop() ?? "";
    for (const message of messages) {
      const event = message.match(/^event: (.+)$/m)?.[1] ?? "message";
      const data = message.match(/^data: (.+)$/m)?.[1];
      if (!data) continue;
      try { onEvent(event, JSON.parse(data)); } catch { /* ignore malformed stream event */ }
    }
  }
};
