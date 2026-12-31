import { useEffect, useMemo, useRef, useState } from "react";
import type { GeoJSONSource, Map as MapLibreMap, StyleSpecification } from "maplibre-gl";
import type * as GeoJSON from "geojson";

export interface TripTracePoint {
  id: string;
  latitude: number;
  longitude: number;
  accuracy?: number;
  recordedAt: string;
  pointType: "TRIP_START" | "LOCATION" | "QR_SCAN";
  stage?: string;
  employeeName?: string;
}

type MarkerProperties = { kind: "qr" | "start" | "end" | "current" | "location"; title: string };

const validCoordinate = (value: unknown): value is [number, number] =>
  Array.isArray(value) && value.length >= 2 && Number.isFinite(value[0]) && Number.isFinite(value[1]) &&
  value[0] >= -180 && value[0] <= 180 && value[1] >= -90 && value[1] <= 90;

export const validTripRouteSegments = (segments: unknown): segments is [number, number][][] =>
  Array.isArray(segments) && segments.length > 0 && segments.every((segment) =>
    Array.isArray(segment) && segment.length >= 2 && segment.every(validCoordinate));

export const TripTraceMap = ({ points, journeyPath, isActive = false, isLive = false }: { points: TripTracePoint[]; journeyPath?: { type: "LineString"; coordinates: [number, number][] } | { type: "MultiLineString"; coordinates: [number, number][][] }; isActive?: boolean; isLive?: boolean }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const fittedRef = useRef(false);
  const followedPointRef = useRef<[number, number] | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const latestVehiclePointIndex = points.reduce((latest, point, index) =>
    point.pointType === "QR_SCAN" || !validCoordinate([point.longitude, point.latitude]) ? latest : index, -1);
  const initialCenter: [number, number] = latestVehiclePointIndex >= 0
    ? [points[latestVehiclePointIndex].longitude, points[latestVehiclePointIndex].latitude]
    : [0, 0];

  const mapData = useMemo(() => {
    const suppliedSegments = journeyPath
      ? journeyPath.type === "MultiLineString" ? journeyPath.coordinates : [journeyPath.coordinates]
      : undefined;
    const validJourneySegments = suppliedSegments && validTripRouteSegments(suppliedSegments) ? suppliedSegments : undefined;
    const routeSegments = validJourneySegments
      ? validJourneySegments
      : isActive ? [points.filter((point) => point.pointType !== "QR_SCAN" && validCoordinate([point.longitude, point.latitude])).map((point) => [point.longitude, point.latitude] as [number, number])] : [];
    const path = routeSegments.flat();
    const routeGeometry: GeoJSON.LineString | GeoJSON.MultiLineString = journeyPath?.type === "MultiLineString"
      ? { type: "MultiLineString", coordinates: routeSegments }
      : { type: "LineString", coordinates: routeSegments[0] ?? [] };
    const route: GeoJSON.FeatureCollection<GeoJSON.LineString | GeoJSON.MultiLineString> = {
      type: "FeatureCollection",
      features: path.length > 1 ? [{ type: "Feature", properties: {}, geometry: routeGeometry }] : [],
    };
    const features: Array<GeoJSON.Feature<GeoJSON.Point, MarkerProperties>> = points.filter((point) => validCoordinate([point.longitude, point.latitude])).map((point, index) => {
      const kind = point.pointType === "QR_SCAN" ? "qr" : point.pointType === "TRIP_START" ? "start" : isLive && index === latestVehiclePointIndex ? "current" : "location";
      return {
        type: "Feature",
        properties: {
          kind,
          title: kind === "qr" ? `QR scan${point.employeeName ? `: ${point.employeeName}` : ""}${point.stage ? ` (${point.stage.replaceAll("_", " ")})` : ""}` : kind === "start" ? "Trip start" : kind === "current" ? "Latest driver location" : "Driver location",
        },
        geometry: { type: "Point", coordinates: [point.longitude, point.latitude] },
      };
    });
    if (validJourneySegments && path.length) {
      features.push({ type: "Feature", properties: { kind: "start", title: "Trip start" }, geometry: { type: "Point", coordinates: path[0] } });
      features.push({ type: "Feature", properties: { kind: "end", title: "Trip end" }, geometry: { type: "Point", coordinates: path[path.length - 1] } });
    } else if (!isActive) {
      const rawPoints = points.filter((point) => point.pointType !== "QR_SCAN");
      if (rawPoints.length) {
        const first = rawPoints[0];
        const last = rawPoints[rawPoints.length - 1];
        features.push({ type: "Feature", properties: { kind: "start", title: "Trip start (unmatched)" }, geometry: { type: "Point", coordinates: [first.longitude, first.latitude] } });
        features.push({ type: "Feature", properties: { kind: "end", title: "Trip end (unmatched)" }, geometry: { type: "Point", coordinates: [last.longitude, last.latitude] } });
      }
    }
    return { route, markers: { type: "FeatureCollection", features } as GeoJSON.FeatureCollection<GeoJSON.Point, MarkerProperties>, path };
  }, [journeyPath, latestVehiclePointIndex, points, isActive, isLive]);

  useEffect(() => {
    if (!containerRef.current) return;
    let cancelled = false;
    let map: MapLibreMap | null = null;
    void Promise.all([import("maplibre-gl"), import("maplibre-gl/dist/maplibre-gl.css")]).then(([maplibre]) => {
      if (cancelled || !containerRef.current) return;
      const tileUrl = import.meta.env.VITE_MAP_TILE_URL?.trim();
      const attribution = import.meta.env.VITE_MAP_TILE_ATTRIBUTION?.trim() || "";
      const style: StyleSpecification = {
        version: 8,
        sources: tileUrl ? { base: { type: "raster", tiles: [tileUrl], tileSize: 256, attribution } } : {},
        layers: tileUrl ? [{ id: "base", type: "raster", source: "base" }] : [],
      };
      map = new maplibre.Map({ container: containerRef.current, style, center: initialCenter, zoom: latestVehiclePointIndex >= 0 ? 15 : 2, attributionControl: false });
      map.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-right");
      map.addControl(new maplibre.AttributionControl({ compact: true }), "bottom-left");
      map.on("load", () => {
        if (!map) return;
        map.addSource("journey-route", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
        map.addLayer({ id: "journey-route-line", type: "line", source: "journey-route", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#16a34a", "line-width": 5, "line-opacity": 0.9 } });
        map.addSource("journey-markers", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
        map.addLayer({ id: "journey-marker-circles", type: "circle", source: "journey-markers", paint: {
          "circle-color": ["match", ["get", "kind"], "qr", "#dc2626", "start", "#16a34a", "end", "#7c3aed", "current", "#16a34a", "#15803d"],
          "circle-radius": ["match", ["get", "kind"], "qr", 8, "start", 7, "end", 7, "current", 9, 4],
          "circle-stroke-color": "#ffffff", "circle-stroke-width": 2,
        } });
        map.on("click", "journey-marker-circles", (event) => {
          const feature = event.features?.[0];
          const coordinates = feature?.geometry.type === "Point" ? feature.geometry.coordinates.slice() as [number, number] : undefined;
          if (!coordinates) return;
          new maplibre.Popup({ closeButton: false, offset: 10 }).setLngLat(coordinates).setText(String(feature?.properties?.title ?? "Trip location")).addTo(map!);
        });
        map.on("mouseenter", "journey-marker-circles", () => { map?.getCanvas().style && (map.getCanvas().style.cursor = "pointer"); });
        map.on("mouseleave", "journey-marker-circles", () => { if (map) map.getCanvas().style.cursor = ""; });
        setMapReady(true);
      });
      mapRef.current = map;
      followedPointRef.current = latestVehiclePointIndex >= 0 ? initialCenter : null;
    }).catch(() => undefined);
    return () => { cancelled = true; map?.remove(); mapRef.current = null; fittedRef.current = false; };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const update = () => {
      const routeSource = map.getSource("journey-route") as GeoJSONSource | undefined;
      const markerSource = map.getSource("journey-markers") as GeoJSONSource | undefined;
      if (!routeSource || !markerSource) return;
      routeSource.setData(mapData.route);
      markerSource.setData(mapData.markers);
      if (isLive && latestVehiclePointIndex >= 0) {
        const latestPoint: [number, number] = [points[latestVehiclePointIndex].longitude, points[latestVehiclePointIndex].latitude];
        const previous = followedPointRef.current;
        if (!previous || previous[0] !== latestPoint[0] || previous[1] !== latestPoint[1]) {
          map.easeTo({ center: latestPoint, ...(previous ? {} : { zoom: 15 }), duration: 500 });
          followedPointRef.current = latestPoint;
        }
      } else if (!fittedRef.current && mapData.path.length) {
        const longitudes = mapData.path.map(([longitude]) => longitude);
        const latitudes = mapData.path.map(([, latitude]) => latitude);
        const bounds: [[number, number], [number, number]] = [[Math.min(...longitudes), Math.min(...latitudes)], [Math.max(...longitudes), Math.max(...latitudes)]];
        map.fitBounds(bounds, { padding: 50, maxZoom: 16, duration: 0 });
        fittedRef.current = true;
      }
    };
    if (map.isStyleLoaded()) update();
    else map.once("load", update);
  }, [mapData, isLive, mapReady, latestVehiclePointIndex, points]);

  return <div className="relative h-[430px] w-full overflow-hidden rounded-sm bg-slate-100" ref={containerRef} aria-label="Trip route map with location trail and QR scan markers" />;
};
