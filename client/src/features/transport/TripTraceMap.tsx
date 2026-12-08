import { useEffect, useMemo, useRef, useState } from "react";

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

const HEIGHT = 430;
const TILE_SIZE = 256;
const clampLatitude = (latitude: number) => Math.max(-85.05112878, Math.min(85.05112878, latitude));
const mercator = (latitude: number, longitude: number, zoom: number) => {
  const scale = TILE_SIZE * 2 ** zoom;
  const lat = (clampLatitude(latitude) * Math.PI) / 180;
  return {
    x: ((longitude + 180) / 360) * scale,
    y: ((1 - Math.asinh(Math.tan(lat)) / Math.PI) / 2) * scale,
  };
};

export const TripTraceMap = ({ points }: { points: TripTracePoint[] }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(960);
  const [zoomOffset, setZoomOffset] = useState(0);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(320, Math.floor(entry.contentRect.width))));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const map = useMemo(() => {
    if (!points.length) return null;
    const projectedAtZero = points.map((point) => mercator(point.latitude, point.longitude, 0));
    const minX = Math.min(...projectedAtZero.map((point) => point.x));
    const maxX = Math.max(...projectedAtZero.map((point) => point.x));
    const minY = Math.min(...projectedAtZero.map((point) => point.y));
    const maxY = Math.max(...projectedAtZero.map((point) => point.y));
    const spanX = Math.max(maxX - minX, 0.0001);
    const spanY = Math.max(maxY - minY, 0.0001);
    const fitScale = Math.min((width - 96) / spanX, (HEIGHT - 96) / spanY);
    const fitZoom = Math.floor(Math.log2(Math.max(1, fitScale)));
    const zoom = Math.max(4, Math.min(18, fitZoom + zoomOffset));
    const projected = points.map((point) => mercator(point.latitude, point.longitude, zoom));
    const centerX = (Math.min(...projected.map((point) => point.x)) + Math.max(...projected.map((point) => point.x))) / 2;
    const centerY = (Math.min(...projected.map((point) => point.y)) + Math.max(...projected.map((point) => point.y))) / 2;
    const leftWorld = centerX - width / 2;
    const topWorld = centerY - HEIGHT / 2;
    const placed = points.map((point, index) => ({
      ...point,
      x: projected[index].x - leftWorld,
      y: projected[index].y - topWorld,
    }));
    const firstTileX = Math.floor(leftWorld / TILE_SIZE);
    const lastTileX = Math.floor((leftWorld + width) / TILE_SIZE);
    const firstTileY = Math.floor(topWorld / TILE_SIZE);
    const lastTileY = Math.floor((topWorld + HEIGHT) / TILE_SIZE);
    const tileCount = 2 ** zoom;
    const tiles = [];
    for (let tileY = firstTileY; tileY <= lastTileY; tileY += 1) {
      if (tileY < 0 || tileY >= tileCount) continue;
      for (let tileX = firstTileX; tileX <= lastTileX; tileX += 1) {
        const wrappedX = ((tileX % tileCount) + tileCount) % tileCount;
        tiles.push({ key: `${zoom}/${wrappedX}/${tileY}`, x: tileX * TILE_SIZE - leftWorld, y: tileY * TILE_SIZE - topWorld, src: `https://tile.openstreetmap.org/${zoom}/${wrappedX}/${tileY}.png` });
      }
    }
    return { zoom, placed, tiles };
  }, [points, width, zoomOffset]);

  return <div className="relative overflow-hidden bg-slate-100" ref={containerRef}>
    <div className="relative h-[430px] w-full" role="img" aria-label="Trip route map with location trail and QR scan markers">
      {map?.tiles.map((tile) => <img key={tile.key} src={tile.src} alt="" className="absolute h-64 w-64 max-w-none" style={{ left: tile.x, top: tile.y }} draggable={false} />)}
      {map && <svg className="absolute inset-0 h-full w-full" viewBox={`0 0 ${width} ${HEIGHT}`} aria-hidden="true">
        {map.placed.length > 1 && <polyline points={map.placed.map((point) => `${point.x},${point.y}`).join(" ")} fill="none" stroke="#16a34a" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" opacity="0.88" />}
        {map.placed.map((point, index) => {
          const isQr = point.pointType === "QR_SCAN";
          const isStart = point.pointType === "TRIP_START";
          const isCurrent = index === map.placed.length - 1 && !isQr;
          return <g key={point.id} transform={`translate(${point.x} ${point.y})`}>
            <title>{isQr ? `QR scan${point.employeeName ? `: ${point.employeeName}` : ""}${point.stage ? ` (${point.stage.replaceAll("_", " ")})` : ""}` : isStart ? "Trip start" : isCurrent ? "Latest driver location" : "Driver location"} · {new Date(point.recordedAt).toLocaleTimeString()}</title>
            {isQr ? <><circle r="15" fill="#dc2626" stroke="white" strokeWidth="4" /><circle r="4" fill="white" /></> : isStart ? <><circle r="12" fill="#16a34a" stroke="white" strokeWidth="4" /><circle r="3" fill="white" /></> : isCurrent ? <><circle r="15" fill="#2563eb" opacity="0.22" /><circle r="9" fill="#2563eb" stroke="white" strokeWidth="3" /></> : <circle r="4" fill="#15803d" stroke="white" strokeWidth="1.5" />}
          </g>;
        })}
      </svg>}
      <div className="absolute right-3 top-3 flex flex-col overflow-hidden rounded-lg border border-slate-300 bg-white shadow">
        <button type="button" aria-label="Zoom in" className="h-9 w-9 text-lg font-bold text-slate-700 hover:bg-slate-50" onClick={() => setZoomOffset((value) => Math.min(5, value + 1))}>+</button>
        <button type="button" aria-label="Zoom out" className="h-9 w-9 border-t text-lg font-bold text-slate-700 hover:bg-slate-50" onClick={() => setZoomOffset((value) => Math.max(-5, value - 1))}>−</button>
      </div>
      <div className="absolute bottom-2 left-2 rounded bg-white/90 px-2 py-1 text-[10px] text-slate-700 shadow">© OpenStreetMap contributors</div>
    </div>
  </div>;
};
