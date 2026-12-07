import { env } from "../config/env";
import { SystemSetting } from "../models/SystemSetting";

const BUSINESS_RULES_KEY = "transport.businessRules";

export interface TransportBusinessRules { 
  cabArrangementDeadlineHours: number;
  pickupDiscontinuationDeadlineHours: number;
}

export const getBusinessRules = async (): Promise<TransportBusinessRules> => {
  const setting = await SystemSetting.findOne({ key: BUSINESS_RULES_KEY });
  const stored = (setting?.value ?? {}) as Partial<TransportBusinessRules>;
  return {
    cabArrangementDeadlineHours: stored.cabArrangementDeadlineHours ?? env.cabArrangementDeadlineHours,
    pickupDiscontinuationDeadlineHours: stored.pickupDiscontinuationDeadlineHours ?? env.pickupDiscontinuationDeadlineHours,
  };
};
