export type MovementObservation = "moved" | "low_movement" | "unreliable";

export const haversineMeters = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const rad = (degrees: number) => degrees * Math.PI / 180;
  const dLat = rad(lat2 - lat1);
  const dLon = rad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6_371_000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

export const classifyMovementObservation = (distanceMeters: number, accuracyMeters: number | undefined, thresholdMeters: number, poorAccuracyMeters: number): MovementObservation => {
  if (accuracyMeters !== undefined && accuracyMeters > poorAccuracyMeters) return "unreliable";
  return distanceMeters >= thresholdMeters ? "moved" : "low_movement";
};

export const shouldPersistLowMovementSample = (lowMovementCount: number, interval = 3) =>
  Number.isInteger(lowMovementCount) && lowMovementCount > 0 && Number.isInteger(interval) && interval > 0 && lowMovementCount % interval === 0;
