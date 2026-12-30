import test from "node:test";
import assert from "node:assert/strict";
import { TripLocationPoint } from "../src/models/TripLocationPoint";
import { TripTrackingSummary } from "../src/models/TripTrackingSummary";
import { classifyMovementObservation, haversineMeters, shouldPersistLowMovementSample } from "../src/services/gpsMovement";
import { checkValhallaHealth, decodePolyline6, matchGpsTraceWithValhalla, validRouteCoordinates, validRouteGeometry } from "../src/services/tripRouteFinalizationService";

const gpsPoints = [
  { latitude: 28.6, longitude: 77.2, accuracy: 7, recordedAt: new Date("2026-12-28T10:00:00Z") },
  { latitude: 28.601, longitude: 77.201, accuracy: 14, recordedAt: new Date("2026-12-28T10:00:05Z") },
  { latitude: 28.602, longitude: 77.202, recordedAt: new Date("2026-12-28T10:00:10Z") },
];

const mockFetch = (payload: unknown, capture?: (url: URL, init?: RequestInit) => void): typeof fetch => async (input, init) => {
  capture?.(new URL(String(input)), init);
  return new Response(JSON.stringify(payload), { status: 200, headers: { "Content-Type": "application/json" } });
};

const encodePolyline6 = (points: Array<[number, number]>) => {
  let lat = 0, lon = 0;
  const encodeValue = (value: number) => {
    let current = value < 0 ? ~(value << 1) : value << 1;
    let encoded = "";
    while (current >= 0x20) { encoded += String.fromCharCode((0x20 | (current & 0x1f)) + 63); current >>= 5; }
    return encoded + String.fromCharCode(current + 63);
  };
  return points.map(([lng, latitude]) => {
    const nextLat = Math.round(latitude * 1e6), nextLon = Math.round(lng * 1e6);
    const result = encodeValue(nextLat - lat) + encodeValue(nextLon - lon);
    lat = nextLat; lon = nextLon;
    return result;
  }).join("");
};

test("movement detection uses distance and rejects poor accuracy", () => {
  const lowMovementDistance = haversineMeters(0, 0, 0.00008, 0);
  assert.ok(lowMovementDistance > 8 && lowMovementDistance < 10);
  assert.equal(classifyMovementObservation(lowMovementDistance, 5, 10, 100), "low_movement");
  assert.equal(classifyMovementObservation(11, 5, 10, 100), "moved");
  assert.equal(classifyMovementObservation(40, 180, 10, 100), "unreliable");
  assert.equal(shouldPersistLowMovementSample(1), false);
  assert.equal(shouldPersistLowMovementSample(3), true);
  assert.equal(shouldPersistLowMovementSample(0), false);
});

test("saved route geometry requires valid GeoJSON longitude-latitude coordinates", () => {
  assert.equal(validRouteCoordinates([[77.59, 12.97], [77.6, 12.98]]), true);
  assert.equal(validRouteCoordinates([[181, 12], [77, 13]]), false);
  assert.equal(validRouteGeometry({ type: "MultiLineString", coordinates: [[[77, 12], [78, 13]]] }), true);
  assert.equal(validRouteCoordinates([[77, 12]]), false);
});

test("polyline6 edge geometry converts to longitude-latitude GeoJSON", () => {
  const encoded = encodePolyline6([[77.2, 28.6], [77.202, 28.602]]);
  assert.deepEqual(decodePolyline6(encoded), [[77.2, 28.6], [77.202, 28.602]]);
});

test("Valhalla trace_attributes request preserves ordered observations and converts edge metrics", async () => {
  let requestUrl: URL | undefined;
  let requestBody: any;
  const shape = encodePolyline6([[77.2, 28.6], [77.202, 28.602]]);
  const result = await matchGpsTraceWithValhalla(gpsPoints, {
    baseUrl: "http://valhalla.test",
    fetchImpl: mockFetch({ shape, edges: [{ length: 1.25, end_node: { elapsed_time: 30 } }], matched_points: [{ type: "matched" }, { type: "matched" }, { type: "matched" }] }, (url, init) => { requestUrl = url; requestBody = JSON.parse(String(init?.body)); }),
  });
  assert.equal(requestUrl?.pathname, "/trace_attributes");
  assert.deepEqual(requestBody.shape.map((point: any) => [point.lon, point.lat]), gpsPoints.map((point) => [point.longitude, point.latitude]));
  assert.equal(requestBody.trace_options.gps_accuracy, 14);
  assert.equal(requestBody.costing, "auto");
  assert.equal(requestBody.shape_match, "map_snap");
  assert.equal(requestBody.trace_options.search_radius, 28);
  assert.deepEqual(requestBody.shape.map((point: any) => point.time), gpsPoints.map((point) => Math.floor(point.recordedAt.getTime() / 1000)));
  assert.deepEqual(requestBody.filters.attributes, ["shape", "edge.length", "edge.begin_shape_index", "node.elapsed_time", "matched.point", "matched.type", "matched.edge_index", "matched.begin_route_discontinuity"]);
  assert.deepEqual(result.segments, [[[77.2, 28.6], [77.202, 28.602]]]);
  assert.equal(result.distanceMeters, 1250);
  assert.equal(result.durationSeconds, 30);
  assert.equal(result.unmatchedPointCount, 0);
});

test("partial Valhalla trace reports unmatched observations without connecting fake segments", async () => {
  const result = await matchGpsTraceWithValhalla(gpsPoints, {
    baseUrl: "http://valhalla.test",
    fetchImpl: mockFetch({ shape: encodePolyline6([[77.2, 28.6], [77.201, 28.601], [77.202, 28.602], [77.203, 28.603]]), edges: [{ length: 1, end_node: { elapsed_time: 20 } }, { length: 2, end_node: { elapsed_time: 60 } }], matched_points: [{ type: "matched" }, { type: "unmatched" }, { type: "matched" }] }),
  });
  assert.equal(result.unmatchedPointCount, 1);
  assert.deepEqual(result.unmatchedPointIndexes, [1]);
  assert.deepEqual(result.segments, [[[77.2, 28.6], [77.201, 28.601], [77.202, 28.602], [77.203, 28.603]]]);
});

test("Valhalla route discontinuity splits matched shape into separate lines", async () => {
  const result = await matchGpsTraceWithValhalla(gpsPoints, {
    baseUrl: "http://valhalla.test",
    fetchImpl: mockFetch({
      shape: encodePolyline6([[77.2, 28.6], [77.201, 28.601], [77.21, 28.61], [77.211, 28.611]]),
      edges: [{ length: 1, begin_shape_index: 0, end_shape_index: 1 }, { length: 1, begin_shape_index: 2, end_shape_index: 3 }],
      matched_points: [{ type: "matched", edge_index: 0 }, { type: "matched", edge_index: 1, begin_route_discontinuity: true }, { type: "matched", edge_index: 1 }],
    }),
  });
  assert.deepEqual(result.segments, [[[77.2, 28.6], [77.201, 28.601]], [[77.21, 28.61], [77.211, 28.611]]]);
  assert.equal(result.splitCount, 1);
});

test("duplicate-second GPS timestamps are adjusted to a strictly increasing trace sequence", async () => {
  const duplicateTimePoints = [gpsPoints[0], { ...gpsPoints[1], recordedAt: gpsPoints[0].recordedAt }, gpsPoints[2]];
  let requestBody: any;
  const shape = encodePolyline6([[77.2, 28.6], [77.201, 28.601]]);
  await matchGpsTraceWithValhalla(duplicateTimePoints, {
    baseUrl: "http://valhalla.test",
    fetchImpl: mockFetch({ shape, edges: [{ length: 1, begin_shape_index: 0, end_shape_index: 1 }], matched_points: [{ type: "matched" }, { type: "matched" }, { type: "matched" }] }, (_url, init) => { requestBody = JSON.parse(String(init?.body)); }),
  });
  assert.deepEqual(requestBody.shape.map((point: any) => point.time), [Math.floor(gpsPoints[0].recordedAt.getTime() / 1000), Math.floor(gpsPoints[0].recordedAt.getTime() / 1000) + 1, Math.floor(gpsPoints[2].recordedAt.getTime() / 1000)]);
});

test("invalid GPS observations and insufficient traces are rejected", async () => {
  await assert.rejects(matchGpsTraceWithValhalla(gpsPoints.slice(0, 1), { baseUrl: "http://valhalla.test", fetchImpl: mockFetch({}) }), /at least two/);
  await assert.rejects(matchGpsTraceWithValhalla([{ ...gpsPoints[0], longitude: 181 }, gpsPoints[1]], { baseUrl: "http://valhalla.test", fetchImpl: mockFetch({}) }), /invalid GPS/);
});

test("Valhalla timeout, HTTP failure, invalid geometry, and oversized response propagate", async () => {
  await assert.rejects(matchGpsTraceWithValhalla(gpsPoints, { baseUrl: "http://valhalla.test", fetchImpl: async () => { throw new Error("request timed out"); } }), /timed out/);
  await assert.rejects(matchGpsTraceWithValhalla(gpsPoints, { baseUrl: "http://valhalla.test", fetchImpl: async () => new Response("unavailable", { status: 503 }) }), /503/);
  await assert.rejects(matchGpsTraceWithValhalla(gpsPoints, { baseUrl: "http://valhalla.test", fetchImpl: mockFetch({ shape: "?", edges: [{ length: 1 }], matched_points: [{ type: "matched" }, { type: "matched" }, { type: "matched" }] }) }), /invalid encoded edge shape/);
  await assert.rejects(matchGpsTraceWithValhalla(gpsPoints, { baseUrl: "http://valhalla.test", maximumResponseBytes: 10, fetchImpl: mockFetch({ edges: [], matched_points: [] }) }), /size limit/);
});

test("Valhalla health endpoint helper reports connection status and timeout as unavailable", async () => {
  assert.equal(await checkValhallaHealth({ baseUrl: "http://valhalla.test", fetchImpl: async () => new Response("{}", { status: 200 }) }), true);
  assert.equal(await checkValhallaHealth({ baseUrl: "http://valhalla.test", fetchImpl: async () => { throw new Error("offline"); } }), false);
});

test("raw GPS and completed journey summary have TTL indexes and retain legacy route source values", () => {
  const rawTtl = TripLocationPoint.schema.indexes().find(([keys, options]) => keys.expiresAt === 1 && options.expireAfterSeconds === 0);
  const historyTtl = TripTrackingSummary.schema.indexes().find(([keys, options]) => keys.expiresAt === 1 && options.expireAfterSeconds === 0);
  assert.ok(rawTtl);
  assert.ok(historyTtl);
  assert.ok((TripTrackingSummary.schema.path("routeSource") as any).enumValues.includes("valhalla_trace_attributes"));
  assert.ok((TripTrackingSummary.schema.path("routeSource") as any).enumValues.includes("osrm_match"));
});
