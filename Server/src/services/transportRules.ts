import type { OtpStatus, RosterDailyStatus, TransportStatus, TripLegStatus } from "../models/RosterAssignment";

export const ROSTER_STATUSES: RosterDailyStatus[] = [
  "P",
  "WO",
  "L",
  "NCNS",
  "UL",
  "LWP",
  "BL",
  "H",
  "LWD",
  "HD",
  "OT",
  "FWO",
  "EXIT",
  "SELF",
  "DID_NOT_BOARD",
  "CAB_MOVED",
  "NO_CHANGE",
];

const statusAliases: Record<string, RosterDailyStatus> = {
  PRESENT: "P",
  P: "P",
  "WEEKLY OFF": "WO",
  WEEKOFF: "WO",
  WO: "WO",
  LEAVE: "L",
  L: "L",
  "NO CALL NO SHOW": "NCNS",
  NCNS: "NCNS",
  "UNPAID LEAVE": "UL",
  UL: "UL",
  "LEAVE WITHOUT PAY": "LWP",
  LWP: "LWP",
  "BIRTHDAY LEAVE": "BL",
  BL: "BL",
  HOLIDAY: "H",
  H: "H",
  "LAST WORKING DAY": "LWD",
  LWD: "LWD",
  "HALF DAY": "HD",
  HD: "HD",
  "OVER TIME": "OT",
  OVERTIME: "OT",
  OT: "OT",
  "FORCE WEEKOFF": "FWO",
  FWO: "FWO",
  EXIT: "EXIT",
  SELF: "SELF",
  "DID NOT BOARD": "DID_NOT_BOARD",
  "CAB MOVED": "CAB_MOVED",
  "NO CHANGE": "NO_CHANGE",
};

export const normalizeRosterStatus = (value: string): RosterDailyStatus | null => {
  const normalized = value.trim().replace(/[_-]+/g, " ").replace(/\s+/g, " ").toUpperCase();
  return statusAliases[normalized] ?? null;
};

export const requiresTransport = (status: RosterDailyStatus): boolean => status === "P";

export const deriveInitialTransportState = (
  rosterStatus: RosterDailyStatus,
): {
  transportStatus: TransportStatus;
  pickupStatus: TripLegStatus;
  dropStatus: TripLegStatus;
  pickupOtpStatus: OtpStatus;
  dropOtpStatus: OtpStatus;
} => {
  if (rosterStatus === "P") {
    return {
      transportStatus: "PENDING",
      pickupStatus: "NOT_STARTED",
      dropStatus: "NOT_STARTED",
      pickupOtpStatus: "NOT_GENERATED",
      dropOtpStatus: "NOT_GENERATED",
    };
  }

  const transportStatus: TransportStatus =
    rosterStatus === "FWO" ? "WO" : rosterStatus === "UL" || rosterStatus === "LWP" || rosterStatus === "BL" ? "L" : rosterStatus;

  return {
    transportStatus,
    pickupStatus: "NOT_REQUIRED",
    dropStatus: "NOT_REQUIRED",
    pickupOtpStatus: "NOT_REQUIRED",
    dropOtpStatus: "NOT_REQUIRED",
  };
};

export const deriveCompletedTransportStatus = (pickupOtpStatus: OtpStatus, dropOtpStatus: OtpStatus): TransportStatus =>
  pickupOtpStatus === "VERIFIED" && dropOtpStatus === "VERIFIED" ? "P" : "PENDING";
