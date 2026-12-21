import jwt, { type SignOptions } from "jsonwebtoken";
import { env } from "../config/env";
import type { Role } from "../constants/access";

export interface TokenPayload {
  userId: string;
  role: Role;
  source?: "legacy" | "taskManager";
  deviceId?: string;
  deviceVersion?: number;
}

export const signAccessToken = (payload: TokenPayload): string => {
  const options: SignOptions = { expiresIn: env.jwtExpiresIn as SignOptions["expiresIn"] };
  return jwt.sign(payload, env.jwtSecret, options);
};

export const verifyAccessToken = (token: string): TokenPayload => {
  return jwt.verify(token, env.jwtSecret) as TokenPayload;
};
