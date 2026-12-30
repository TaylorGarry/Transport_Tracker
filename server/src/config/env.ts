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
  valhallaBaseUrl: process.env.VALHALLA_BASE_URL?.trim() || "http://127.0.0.1:8002",
  mapTileUrl: process.env.MAP_TILE_URL?.trim() || "",
  gpsMovementThresholdMeters: Number(process.env.GPS_MOVEMENT_THRESHOLD_METERS ?? 10),
  gpsPoorAccuracyMeters: Number(process.env.GPS_POOR_ACCURACY_METERS ?? 100),
  gpsStationaryObservations: Number(process.env.GPS_STATIONARY_OBSERVATIONS ?? 3),
  gpsRawRetentionSeconds: Number(process.env.GPS_RAW_RETENTION_SECONDS ?? 604800),
  tripHistoryRetentionDays: Number(process.env.TRIP_HISTORY_RETENTION_DAYS ?? 7),

  smtp: {
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },

  cabArrangementDeadlineHours: Number(
    process.env.CAB_ARRANGEMENT_DEADLINE_HOURS ?? 4
  ),

  pickupDiscontinuationDeadlineHours: Number(
    process.env.PICKUP_DISCONTINUATION_DEADLINE_HOURS ?? 2
  ),
};
