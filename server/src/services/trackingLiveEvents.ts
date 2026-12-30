type LiveTrackingEvent = {
  tripId: string;
  driverId: string;
  vehicleId: string;
  latitude: number;
  longitude: number;
  accuracy?: number;
  recordedAt: Date;
  receivedAt: Date;
  movementStatus: "moving" | "stationary" | "unknown";
};

const listeners = new Set<(event: LiveTrackingEvent) => void>();

export const publishLiveTrackingEvent = (event: LiveTrackingEvent) => {
  listeners.forEach((listener) => listener(event));
};

export const subscribeLiveTrackingEvents = (listener: (event: LiveTrackingEvent) => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
