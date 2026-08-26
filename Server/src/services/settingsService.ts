import { env } from "../config/env";
import { SystemSetting } from "../models/SystemSetting";
import type { AuthUser } from "../models/User";
import { ApiError } from "../utils/apiError";
import { logAudit } from "./auditService";

const OFFICE_IPS_KEY = "office.allowedIps";
const BUSINESS_RULES_KEY = "transport.businessRules";

export interface TransportBusinessRules {
  otpExpiresInMinutes: number;
  otpMaxAttempts: number;
  otpLength: number;
  cabArrangementDeadlineHours: number;
  pickupDiscontinuationDeadlineHours: number;
}

export const getOfficeIps = async (): Promise<string[]> => {
  const setting = await SystemSetting.findOne({ key: OFFICE_IPS_KEY });
  return Array.isArray(setting?.value) ? setting.value.map(String).filter(Boolean) : [];
};

export const setOfficeIps = async (ips: string[], actor: AuthUser, ip?: string) => {
  if (ips.length > 4) {
    throw new ApiError(400, "A maximum of four office IP addresses can be configured.", "OFFICE_IP_LIMIT");
  }
  const cleanIps = ips.map((value) => value.trim()).filter(Boolean);
  const previous = await getOfficeIps();
  const setting = await SystemSetting.findOneAndUpdate(
    { key: OFFICE_IPS_KEY },
    { value: cleanIps, updatedBy: actor.id },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
  );
  await logAudit({ actor, action: "OFFICE_IPS_UPDATED", entity: "SystemSetting", entityId: setting._id.toString(), oldValue: previous, newValue: cleanIps, ip });
  return cleanIps;
};

export const isOfficeIp = async (ip?: string): Promise<boolean> => {
  if (!ip) return false;
  const allowed = await getOfficeIps();
  const normalized = ip.replace(/^::ffff:/, "");
  return allowed.includes(normalized) || allowed.includes(ip);
};

export const getBusinessRules = async (): Promise<TransportBusinessRules> => {
  const setting = await SystemSetting.findOne({ key: BUSINESS_RULES_KEY });
  const stored = (setting?.value ?? {}) as Partial<TransportBusinessRules>;
  return {
    otpExpiresInMinutes: stored.otpExpiresInMinutes ?? env.otp.expiresInMinutes,
    otpMaxAttempts: stored.otpMaxAttempts ?? env.otp.maxAttempts,
    otpLength: stored.otpLength ?? env.otp.length,
    cabArrangementDeadlineHours: stored.cabArrangementDeadlineHours ?? env.cabArrangementDeadlineHours,
    pickupDiscontinuationDeadlineHours: stored.pickupDiscontinuationDeadlineHours ?? env.pickupDiscontinuationDeadlineHours,
  };
};
