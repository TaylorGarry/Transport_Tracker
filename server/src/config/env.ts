
import dotenv from "dotenv";

dotenv.config();

const required = (key: string): string => {
  const value = process.env[key];

  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }

  return value;
};

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT ?? 5000),

  mongoUri: required("MONGO_URI"),
  taskManagerMongoUri: required("TASK_MANAGER_MONGODB_URI"),

  jwtSecret: required("JWT_SECRET"),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "1d",
  clientUrl: process.env.CLIENT_URL ?? "http://localhost:5173",

  smtp: {
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },

  otp: {
    expiresInMinutes: Number(process.env.OTP_EXPIRES_MINUTES ?? 120),
    maxAttempts: Number(process.env.OTP_MAX_ATTEMPTS ?? 5),
    length: Number(process.env.OTP_LENGTH ?? 6),
  },

  cabArrangementDeadlineHours: Number(
    process.env.CAB_ARRANGEMENT_DEADLINE_HOURS ?? 4
  ),

  pickupDiscontinuationDeadlineHours: Number(
    process.env.PICKUP_DISCONTINUATION_DEADLINE_HOURS ?? 2
  ),
};
