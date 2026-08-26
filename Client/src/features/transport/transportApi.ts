import { apiClient } from "../../api/client";
import type { RosterAssignment } from "../../types/api";

export type TripType = "PICKUP" | "DROP";
export type TransportRequestType = "CAB_ARRANGEMENT" | "PICKUP_DISCONTINUATION";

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
  timestamp?: string;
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
  generateOtp(payload: { assignmentId: string; tripType: TripType }) {
    return apiClient<{ otp: { otpId: string; expiresAt: string } }>("/transport/driver/otp/generate", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  verifyOtp(payload: { assignmentId: string; tripType: TripType; otp: string; location?: LocationPayload }) {
    return apiClient<{ assignment: RosterAssignment }>("/transport/driver/otp/verify", {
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
    return apiClient<{ request: unknown }>("/transport/requests", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
};
