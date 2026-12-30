import mongoose from "mongoose";
import { env } from "../config/env";
import { TripLocationPoint } from "../models/TripLocationPoint";
import { TripRecord } from "../models/TripRecord";
import { TripTrackingSummary } from "../models/TripTrackingSummary";

const inFlight = new Set<string>();
const scheduled = new Map<string, NodeJS.Timeout>();
const RETRY_DELAY_MS = 30_000;
const MAX_MATCH_POINTS = 80;

type Coordinate = [number, number];
export type GpsTracePoint = { latitude: number; longitude: number; accuracy?: number; recordedAt: Date };
export type ValhallaMatchResult = { segments: Coordinate[][]; unmatchedPointIndexes: number[]; unmatchedPointCount: number; splitCount: number; distanceMeters: number; durationSeconds: number };

export const validRouteCoordinates = (coordinates: unknown): coordinates is Coordinate[] =>
  Array.isArray(coordinates) && coordinates.length >= 2 && coordinates.every((point) =>
    Array.isArray(point) && point.length >= 2 && Number.isFinite(point[0]) && Number.isFinite(point[1]) &&
    point[0] >= -180 && point[0] <= 180 && point[1] >= -90 && point[1] <= 90);

export const validRouteGeometry = (path: unknown): path is { type: "LineString"; coordinates: Coordinate[] } | { type: "MultiLineString"; coordinates: Coordinate[][] } => {
  if (!path || typeof path !== "object") return false;
  const candidate = path as { type?: unknown; coordinates?: unknown };
  if (candidate.type === "LineString") return validRouteCoordinates(candidate.coordinates);
  return candidate.type === "MultiLineString" && Array.isArray(candidate.coordinates) && candidate.coordinates.length > 0 && candidate.coordinates.every(validRouteCoordinates);
};

// Valhalla edge.shape uses encoded polyline at precision 1e-6 (polyline6).
export const decodePolyline6 = (encoded: string): Coordinate[] => {
  if (typeof encoded !== "string" || !encoded.length) throw new Error("Valhalla returned an empty edge shape.");
  const coordinates: Coordinate[] = [];
  let index = 0, lat = 0, lon = 0;
  const read = () => {
    let result = 0, shift = 0, byte: number;
    do {
      if (index >= encoded.length || shift > 30) throw new Error("Valhalla returned an invalid encoded edge shape.");
      byte = encoded.charCodeAt(index++) - 63;
      if (byte < 0 || byte > 63) throw new Error("Valhalla returned an invalid encoded edge shape.");
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    return (result & 1) ? ~(result >> 1) : result >> 1;
  };
  while (index < encoded.length) {
    lat += read(); lon += read();
    coordinates.push([lon / 1e6, lat / 1e6]);
  }
  if (!validRouteCoordinates(coordinates)) throw new Error("Valhalla returned invalid edge coordinates.");
  return coordinates;
};

type TraceAttributesResponse = {
  shape?: string;
  edges?: Array<{ length?: number; begin_shape_index?: number; end_shape_index?: number; end_node?: { elapsed_time?: number } }>;
  matched_points?: Array<{ lat?: number; lon?: number; type?: string; edge_index?: number; begin_route_discontinuity?: boolean } | null>;
  confidence?: number;
  error?: string;
};

export const checkValhallaHealth = async (options: { baseUrl?: string; fetchImpl?: typeof fetch; timeoutMs?: number } = {}) => {
  const baseUrl = (options.baseUrl ?? env.valhallaBaseUrl).trim().replace(/\/$/, "");
  if (!baseUrl) return false;
  try {
    const response = await (options.fetchImpl ?? fetch)(`${baseUrl}/status`, { signal: AbortSignal.timeout(options.timeoutMs ?? 2_000) });
    return response.ok;
  } catch { return false; }
};

const readJsonLimited = async (response: Response, maximumBytes: number): Promise<TraceAttributesResponse> => {
  const contentLength = Number(response.headers.get("content-length") ?? 0);
  if (contentLength > maximumBytes) throw new Error("Valhalla response exceeded the configured size limit.");
  if (!response.body) throw new Error("Valhalla returned an empty response body.");
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maximumBytes) { await reader.cancel(); throw new Error("Valhalla response exceeded the configured size limit."); }
    chunks.push(value);
  }
  const body = new Uint8Array(size);
  let offset = 0;
  chunks.forEach((chunk) => { body.set(chunk, offset); offset += chunk.byteLength; });
  return JSON.parse(new TextDecoder().decode(body)) as TraceAttributesResponse;
};

export const matchGpsTraceWithValhalla = async (
  points: GpsTracePoint[],
  options: { baseUrl?: string; fetchImpl?: typeof fetch; timeoutMs?: number; maximumResponseBytes?: number } = {},
): Promise<ValhallaMatchResult> => {
  const baseUrl = (options.baseUrl ?? env.valhallaBaseUrl).trim().replace(/\/$/, "");
  if (!baseUrl) throw new Error("VALHALLA_BASE_URL is not configured.");
  if (points.length < 2) throw new Error("Valhalla matching requires at least two ordered GPS points.");
  if (points.some((point) => !Number.isFinite(point.latitude) || !Number.isFinite(point.longitude) || Math.abs(point.latitude) > 90 || Math.abs(point.longitude) > 180 || !(point.recordedAt instanceof Date) || !Number.isFinite(point.recordedAt.getTime()))) {
    throw new Error("Valhalla matching received an invalid GPS observation.");
  }
  const accuracies = points.map((point) => Math.min(100, Math.max(1, point.accuracy ?? 25))).sort((a, b) => a - b);
  const gpsAccuracy = accuracies[Math.floor(accuracies.length / 2)];
  const response = await (options.fetchImpl ?? fetch)(`${baseUrl}/trace_attributes`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ shape: points.map((point, index, all) => {
      const recordedSeconds = Math.floor(point.recordedAt.getTime() / 1000);
      const previousSeconds = index > 0 ? Math.floor(all[index - 1].recordedAt.getTime() / 1000) : Number.NEGATIVE_INFINITY;
      return { lat: point.latitude, lon: point.longitude, time: Math.max(recordedSeconds, previousSeconds + 1) };
    }), costing: "auto", shape_match: "map_snap", units: "kilometers", trace_options: { gps_accuracy: gpsAccuracy, search_radius: Math.min(100, Math.max(20, gpsAccuracy * 2)) }, filters: { action: "include", attributes: ["shape", "edge.length", "edge.begin_shape_index", "node.elapsed_time", "matched.point", "matched.type", "matched.edge_index", "matched.begin_route_discontinuity"] } }),
    signal: AbortSignal.timeout(options.timeoutMs ?? 30_000),
  });
  if (!response.ok) throw new Error(`Valhalla trace_attributes request failed with status ${response.status}.`);
  const data = await readJsonLimited(response, options.maximumResponseBytes ?? 2_000_000);
  if (data.error) throw new Error(`Valhalla trace_attributes failed: ${data.error}`);
  if (!Array.isArray(data.edges) || typeof data.shape !== "string" || !Array.isArray(data.matched_points) || data.matched_points.length !== points.length) throw new Error("Valhalla trace_attributes returned an invalid or incomplete response.");
  if (data.edges.some((edge) => !Number.isFinite(edge.length))) throw new Error("Valhalla trace_attributes returned incomplete edge attributes.");
  const coordinates = decodePolyline6(data.shape);
  const breakIndexes = [...new Set(data.matched_points.flatMap((point) => {
    if (!point?.begin_route_discontinuity || !Number.isInteger(point.edge_index)) return [];
    const edge = data.edges![point.edge_index!];
    return edge && Number.isInteger(edge.begin_shape_index) ? [edge.begin_shape_index!] : [];
  }))].filter((index) => index > 0 && index < coordinates.length).sort((a, b) => a - b);
  const segments: Coordinate[][] = [];
  let segmentStart = 0;
  for (const breakIndex of breakIndexes) {
    const segment = coordinates.slice(segmentStart, breakIndex);
    if (validRouteCoordinates(segment)) segments.push(segment);
    segmentStart = breakIndex;
  }
  const lastSegment = coordinates.slice(segmentStart);
  if (validRouteCoordinates(lastSegment)) segments.push(lastSegment);
  const unmatchedPointIndexes = data.matched_points.flatMap((point, index) => point === null || point.type === "unmatched" ? [index] : []);
  if (!segments.length) throw new Error("Valhalla returned no matched road geometry.");
  return {
    segments, unmatchedPointIndexes, unmatchedPointCount: unmatchedPointIndexes.length,
    splitCount: breakIndexes.length,
    distanceMeters: data.edges!.reduce((sum, edge) => sum + edge.length! * 1000, 0),
    durationSeconds: data.edges!.reduce((maximum, edge) => Math.max(maximum, edge.end_node?.elapsed_time ?? 0), 0),
  };
};

const processTrip = async (tripId: string): Promise<"done" | "busy" | "retry"> => {
  const trip = await TripRecord.findById(tripId).select("status endTimestamp driverId cabId startTimestamp").lean();
  if (!trip || trip.status !== "COMPLETED" || !trip.endTimestamp) return "done";
  let summary = await TripTrackingSummary.findOne({ tripId });
  if (!summary) {
    await TripTrackingSummary.create({ tripId, driverId: trip.driverId, vehicleId: trip.cabId, trackingStatus: "finalizing", routeStatus: "pending", movementStatus: "unknown", startedAt: trip.startTimestamp ?? trip.endTimestamp, completedAt: trip.endTimestamp, expiresAt: new Date(trip.endTimestamp.getTime() + env.tripHistoryRetentionDays * 24 * 60 * 60 * 1000), qrMarkers: [], lowMovementCount: 0 });
    summary = await TripTrackingSummary.findOne({ tripId });
  }
  if (!summary || summary.trackingStatus === "completed") return "done";
  const now = new Date();
  const lock = await TripTrackingSummary.updateOne({ tripId, trackingStatus: { $in: ["active", "finalizing", "retry_pending"] }, $or: [{ finalizationLockUntil: { $exists: false } }, { finalizationLockUntil: { $lt: now } }] }, { $set: { trackingStatus: "finalizing", finalizationLockUntil: new Date(now.getTime() + 10 * 60_000) }, $unset: { finalizationError: 1 } });
  if (lock.modifiedCount === 0) return "busy";
  await TripTrackingSummary.updateOne({ tripId }, { $set: { routeStatus: "processing" } });
  const points = await TripLocationPoint.find({ tripId, pointType: { $in: ["TRIP_START", "LOCATION"] }, expiresAt: { $gt: new Date() } })
    .sort({ recordedAt: 1, _id: 1 }).select("latitude longitude accuracy recordedAt").lean();
  const ordered = points.filter((point) => Number.isFinite(point.latitude) && Number.isFinite(point.longitude) && Math.abs(point.latitude) <= 90 && Math.abs(point.longitude) <= 180 && point.recordedAt instanceof Date);
  if (ordered.length < 2) throw new Error("Trip has fewer than two valid GPS points; raw history was retained.");

  const segments: Coordinate[][] = [];
  const unmatchedPointIndexes = new Set<number>();
  let splitCount = 0;
  // Keep a bad/outlier observation from discarding otherwise usable parts of a trip.
  const groups: typeof ordered[] = [];
  for (const point of ordered) {
    const previous = groups[groups.length - 1];
    if (!previous || point.recordedAt.getTime() - previous[previous.length - 1].recordedAt.getTime() > 10 * 60_000) groups.push([point]);
    else previous.push(point);
  }
  let globalIndex = 0;
  for (const group of groups) {
    for (let start = 0; start < group.length; start += MAX_MATCH_POINTS - 1) {
      const slice = group.slice(start, start + MAX_MATCH_POINTS);
      if (slice.length < 2) break;
      try {
        const result = await matchGpsTraceWithValhalla(slice);
        segments.push(...result.segments);
        result.unmatchedPointIndexes.forEach((index) => unmatchedPointIndexes.add(globalIndex + start + index));
        splitCount += result.splitCount;
      } catch (error) {
        console.error("[TRIP_FINALIZATION] Valhalla trace chunk failed", { tripId, pointIndex: globalIndex + start, error: error instanceof Error ? error.message : String(error) });
        for (let i = 0; i < slice.length; i++) unmatchedPointIndexes.add(globalIndex + start + i);
      }
      if (start + MAX_MATCH_POINTS >= group.length) break;
    }
    globalIndex += group.length;
  }
  if (!segments.length) throw new Error("Valhalla could not match any trip GPS observations; raw history was retained for retry.");
  if (!segments.every(validRouteCoordinates)) throw new Error("Final Valhalla geometry failed validation; raw history was retained.");
  const totalSplits = splitCount + groups.length - 1;
  const partial = unmatchedPointIndexes.size > 0 || totalSplits > 0;
  const geometry = segments.length === 1 ? { type: "LineString" as const, coordinates: segments[0] } : { type: "MultiLineString" as const, coordinates: segments };

  const qrPoints = await TripLocationPoint.find({ tripId, pointType: "QR_SCAN", expiresAt: { $gt: new Date() } })
    .sort({ recordedAt: 1, _id: 1 }).select("latitude longitude accuracy recordedAt stage employeeName").lean();
  const qrMarkers = qrPoints.map((point) => ({ latitude: point.latitude, longitude: point.longitude, accuracy: point.accuracy, recordedAt: point.recordedAt, stage: point.stage, employeeName: point.employeeName }));
  const routeStatus = partial ? "partial" : "matched";
  await TripTrackingSummary.updateOne({ tripId }, { $set: { finalPath: geometry, routeStatus, routeSource: "valhalla_trace_attributes", unmatchedPointCount: unmatchedPointIndexes.size, qrMarkers, completedAt: trip.endTimestamp, expiresAt: new Date(trip.endTimestamp.getTime() + env.tripHistoryRetentionDays * 24 * 60 * 60 * 1000), trackingStatus: partial ? "retry_pending" : "completed", ...(partial ? { finalizationError: `${unmatchedPointIndexes.size} GPS observations were unmatched across ${totalSplits + 1} matched sub-traces.` } : { finalizedAt: new Date() }) }, $unset: { finalizationLockUntil: 1, ...(partial ? {} : { finalizationError: 1 }) } });
  const saved = await TripTrackingSummary.findOne({ tripId, routeStatus }).select("finalPath routeSource routeStatus qrMarkers unmatchedPointCount").lean();
  if (!saved || !validRouteGeometry(saved.finalPath) || saved.routeStatus !== routeStatus || saved.routeSource !== "valhalla_trace_attributes") throw new Error("Saved route verification failed; raw history was retained.");
  if (partial) return "retry";
  await TripLocationPoint.deleteMany({ tripId, pointType: { $in: ["TRIP_START", "LOCATION"] } });
  return "done";
};

const scheduleRetry = (tripId: string) => {
  if (scheduled.has(tripId)) return;
  const timer = setTimeout(() => { scheduled.delete(tripId); void run(tripId); }, RETRY_DELAY_MS);
  timer.unref?.();
  scheduled.set(tripId, timer);
};

const run = async (tripId: string) => {
  if (inFlight.has(tripId)) return;
  inFlight.add(tripId);
  try {
    const result = await processTrip(tripId);
    if (result === "busy" || result === "retry") scheduleRetry(tripId);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Route finalization failed.";
    console.error("[TRIP_FINALIZATION] Retry scheduled", { tripId, error: message });
    await TripTrackingSummary.updateOne({ tripId, trackingStatus: { $ne: "completed" } }, { $set: { trackingStatus: "retry_pending", routeStatus: "failed", finalizationError: message }, $unset: { finalizationLockUntil: 1 } }).catch(() => undefined);
    scheduleRetry(tripId);
  } finally { inFlight.delete(tripId); }
};

export const queueTripRouteFinalization = (tripId: mongoose.Types.ObjectId | string) => { void run(String(tripId)); };
export const recoverPendingTripRouteFinalizations = async () => {
  const pending = await TripTrackingSummary.find({ trackingStatus: { $in: ["active", "finalizing", "retry_pending"] } }).distinct("tripId");
  pending.forEach((tripId) => queueTripRouteFinalization(tripId));
};
