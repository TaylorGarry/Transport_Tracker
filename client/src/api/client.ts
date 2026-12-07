import { tokenStore } from "./tokenStore";
import type { ApiEnvelope, ApiErrorBody } from "../types/api";

const API_URL = import.meta.env.VITE_API_URL ?? "https://transport-tracker-ekjal.ondigitalocean.app/api";
// const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5000/api";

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
