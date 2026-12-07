import { apiClient } from "../../api/client";
import type { RosterAssignment, TransportRequest, TransportRequestStatus, TransportRequestType } from "../../types/api";

export type { TransportRequestType } from "../../types/api";

export type TripType = "PICKUP" | "DROP";
// export type OtpPurpose = "START" | "END";
export type QrStage = "START_PICKUP" | "END_PICKUP" | "START_DROP" | "END_DROP";

export interface TripGroupPayload {
  rosterDate: string;
  shiftId: string;
  cabId: string;
  routeId: string;
  tripType: TripType;
}

export interface LocationPayload {
  latitude?: number;
  longitude?: number;
  accuracy?: number;
  locationText?: string;
  address?: string;
  timestamp?: string;
}

export interface EmployeeLiveDriverLocation {
  assignmentId: string;
  rosterDate: string;
  driver: { name: string };
  cab: { cabNumber: string };
  pickupStatus?: string;
  dropStatus?: string;
  liveTrackingStage?: TripType;
  liveDriverLocation?: LocationPayload;
}

export interface TransportRequestQuery {
  status?: TransportRequestStatus;
  requestType?: TransportRequestType;
  requestTypes?: TransportRequestType[];
  history?: boolean;
  search?: string;
  page?: number;
  limit?: number;
}

export const transportApi = {
  startTrip(payload: TripGroupPayload) {
    return apiClient<{ trip: unknown }>("/transport/driver/trips/start", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  endTrip(payload: TripGroupPayload) {
    return apiClient<{ trip: unknown }>("/transport/driver/trips/end", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  updateLiveLocation(payload: TripGroupPayload & { latitude: number; longitude: number; accuracy?: number }) {
    return apiClient<{ updated: number }>("/transport/driver/location", { method: "POST", body: JSON.stringify(payload) });
  },
  employeeLiveLocations(rosterDate: string) {
    return apiClient<{ items: EmployeeLiveDriverLocation[] }>(`/transport/employee/live-locations?rosterDate=${encodeURIComponent(rosterDate)}`);
  },
  // generateOtp(payload: { assignmentId: string; tripType: TripType; otpPurpose?: OtpPurpose }) {
  //   return apiClient<{ otp: { otpId: string; expiresAt: string; emailSent?: boolean; emailError?: string } }>("/transport/driver/otp/generate", {
  //     method: "POST",
  //     body: JSON.stringify(payload),
  //   });
  // },
  // verifyOtp(payload: { assignmentId: string; tripType: TripType; otpPurpose?: OtpPurpose; otp: string; location?: LocationPayload }) {
  //   return apiClient<{ assignment: RosterAssignment }>("/transport/driver/otp/verify", {
  //     method: "POST",
  //     body: JSON.stringify(payload),
  //   });
  // },
  createEmployeeQr(payload: { assignmentId: string; stage: QrStage; location: LocationPayload }) {
    return apiClient<{ qr: { token: string; expiresAt: string; stage: QrStage; scheduledAt: string; location: string; employeeLocation: LocationPayload } }>("/transport/employee/qr", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  scanQr(payload: { token: string; location: LocationPayload }) {
    return apiClient<{ stage: QrStage; employeeName: string; rosterDate: string; scheduledAt: string; scheduledLocation: string; scannedAt: string; employeeLocation: LocationPayload; driverLocation: LocationPayload }>("/transport/driver/qr/scan", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  employeeInformed(payload: { assignmentId: string; reason: string; comment?: string }) {
    return apiClient<{ assignment: RosterAssignment }>("/transport/driver/employee-informed", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  createRequest(payload: { assignmentId: string; requestType: TransportRequestType; reason: string; comment?: string }) {
    return apiClient<{ request: TransportRequest }>("/transport/requests", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  listRequests(params: TransportRequestQuery = {}) {
    const query = new URLSearchParams();
    if (params.status) query.set("status", params.status);
    if (params.requestType) query.set("requestType", params.requestType);
    if (params.requestTypes?.length) query.set("requestTypes", params.requestTypes.join(","));
    if (params.history) query.set("history", "true");
    if (params.search?.trim()) query.set("search", params.search.trim());
    query.set("page", String(params.page ?? 1));
    query.set("limit", String(params.limit ?? 20));
    return apiClient<{ items: TransportRequest[]; pagination: { page: number; limit: number; total: number; pages: number } }>(
      `/transport/requests${query.toString() ? `?${query.toString()}` : ""}`,
    );
  },
  reviewRequest(payload: { id: string; status: TransportRequestStatus; reviewComment?: string }) {
    return apiClient<{ request: TransportRequest }>(`/transport/requests/${payload.id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: payload.status, reviewComment: payload.reviewComment }),
    });
  },
};
