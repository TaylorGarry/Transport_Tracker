import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, Clock3, MapPin, Radio } from "lucide-react";
import { transportApi, type ManagerTripLocationDetail, type ManagerTripLocationRecord } from "./transportApi";
import { TripTraceMap } from "./TripTraceMap";
import { streamApi } from "../../api/client";

const displayEntity = <T extends { [key: string]: unknown }>(value: T | string, key: keyof T) =>
  typeof value === "string" ? value : String(value[key] ?? "-");
const formatTime = (value?: string) => value ? new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "-";
const formatStage = (value?: string) => value?.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase()) ?? "";

export const TripLocationHistoryPage = () => {
  const queryClient = useQueryClient();
  const [rosterDate, setRosterDate] = useState("");
  const [selectedTripId, setSelectedTripId] = useState("");
  const [clock, setClock] = useState(Date.now());
  const listQuery = useQuery({
    queryKey: ["manager-trip-location-history", rosterDate],
    queryFn: () => transportApi.managerTripLocationHistory(rosterDate || undefined),
    refetchInterval: 15_000,
  });
  const trips = listQuery.data?.items ?? [];
  useEffect(() => {
    if (!trips.length) { setSelectedTripId(""); return; }
    if (!trips.some((trip) => trip._id === selectedTripId)) setSelectedTripId(trips[0]._id);
  }, [trips, selectedTripId]);
  const selectedSummary = trips.find((trip) => trip._id === selectedTripId);
  const detailQuery = useQuery({
    queryKey: ["manager-trip-location-detail", selectedTripId],
    queryFn: () => transportApi.managerTripLocationDetail(selectedTripId),
    enabled: Boolean(selectedTripId),
    refetchInterval: false,
  });
  const trip = detailQuery.data?.trip && selectedSummary
    ? { ...detailQuery.data.trip, status: selectedSummary.status, endTimestamp: selectedSummary.endTimestamp ?? detailQuery.data.trip.endTimestamp }
    : detailQuery.data?.trip ?? selectedSummary;
  const points = detailQuery.data?.points ?? [];
  const latestLocationAt = detailQuery.data?.tracking?.latestLocation?.recordedAt;
  const lastHeartbeatAt = detailQuery.data?.tracking?.heartbeatAt ?? latestLocationAt;
  const locationFresh = Boolean(lastHeartbeatAt && clock - new Date(lastHeartbeatAt).getTime() <= 20_000);
  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), 5000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!selectedTripId || selectedSummary?.status !== "IN_PROGRESS") return;
    const controller = new AbortController();
    let retryTimer = 0;
    const handleEvent = (eventName: string, value: unknown) => {
      if (eventName !== "location" || !value || typeof value !== "object") return;
      const update = value as { tripId?: string; latitude?: number; longitude?: number; accuracy?: number; recordedAt?: string; receivedAt?: string; movementStatus?: string };
      if (update.tripId !== selectedTripId || typeof update.latitude !== "number" || typeof update.longitude !== "number" || !update.recordedAt) return;
      queryClient.setQueryData<ManagerTripLocationDetail>(["manager-trip-location-detail", selectedTripId], (current) => {
        if (!current) return current;
        const point = { id: `live-${update.recordedAt}`, latitude: update.latitude!, longitude: update.longitude!, accuracy: update.accuracy, recordedAt: update.recordedAt!, pointType: "LOCATION" as const };
        return { ...current, tracking: current.tracking ? { ...current.tracking, movementStatus: update.movementStatus ?? current.tracking.movementStatus, heartbeatAt: update.receivedAt ?? point.recordedAt, latestLocation: { latitude: point.latitude, longitude: point.longitude, accuracy: point.accuracy, recordedAt: point.recordedAt } } : current.tracking, points: [...current.points.filter((candidate) => candidate.id !== point.id && candidate.id !== "latest-live"), point].sort((a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime()) };
      });
    };
    const connect = () => { void streamApi("/transport/tracking/live", handleEvent, controller.signal).catch(() => { if (!controller.signal.aborted) retryTimer = window.setTimeout(connect, 3000); }); };
    connect();
    return () => { controller.abort(); window.clearTimeout(retryTimer); };
  }, [queryClient, selectedTripId, selectedSummary?.status]);

  return <section className="mx-auto w-full max-w-7xl space-y-5 px-4 py-6 sm:px-6 lg:px-8">
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">Operations · seven day retention</p><h1 className="mt-1 text-2xl font-bold text-slate-900">Trip location history</h1><p className="mt-1 text-sm text-slate-600">Review driver routes and employee QR scan points. Route history is automatically removed after seven days.</p></div>
      <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600"><span className="flex items-center gap-1"><CalendarDays size={14} /> Roster date <span className="font-normal">(optional)</span></span><input className="field min-w-44 text-sm" type="date" value={rosterDate} onChange={(event) => { setRosterDate(event.target.value); setSelectedTripId(""); }} /></label>
    </header>

    <div className="grid gap-5 xl:grid-cols-[320px_minmax(0,1fr)]">
      <aside className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-4 py-3"><h2 className="font-bold text-slate-900">Trips with saved locations</h2><p className="mt-0.5 text-xs text-slate-500">{rosterDate || "Last seven days"} · {trips.length} trip{trips.length === 1 ? "" : "s"}</p></div>
        {listQuery.isLoading ? <p className="p-5 text-sm text-slate-500">Loading trip history…</p> : listQuery.isError ? <p className="p-5 text-sm text-red-700">Trip history could not be loaded.</p> : trips.length ? <div className="max-h-[620px] divide-y divide-slate-100 overflow-y-auto">{trips.map((item) => {
          const active = item._id === selectedTripId;
          return <button key={item._id} type="button" onClick={() => setSelectedTripId(item._id)} className={`w-full px-4 py-3 text-left transition ${active ? "bg-blue-50" : "hover:bg-slate-50"}`}>
            <div className="flex items-center justify-between gap-2"><span className="font-bold text-slate-900">{displayEntity(item.driverId, "name")}</span><span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${item.status === "IN_PROGRESS" ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"}`}>{item.status === "IN_PROGRESS" ? "LIVE" : "ENDED"}</span></div>
            <p className="mt-1 text-xs text-slate-600">{item.tripType} · {displayEntity(item.cabId, "cabNumber")} · {displayEntity(item.routeId, "routeCode")}</p>
            <p className="mt-1 text-[11px] text-slate-500">{formatTime(item.startTimestamp)}</p>
          </button>;
        })}</div> : <div className="p-6 text-center text-sm text-slate-500">No trip locations found for this date range.</div>}
      </aside>

      <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {trip ? <>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
            <div><p className="text-xs font-bold uppercase tracking-wide text-blue-700">{trip.tripType} trip · {formatStage(points[0]?.stage)}</p><h2 className="mt-1 text-lg font-bold text-slate-900">{displayEntity(trip.driverId, "name")} · {displayEntity(trip.cabId, "cabNumber")}</h2><p className="mt-1 text-xs text-slate-500">Started {formatTime(trip.startTimestamp)}{trip.endTimestamp ? ` · Ended ${formatTime(trip.endTimestamp)}` : " · In progress"}</p><p className="mt-1 text-xs text-slate-500">{trip.status === "IN_PROGRESS" && !locationFresh ? "Status unknown (location stale)" : detailQuery.data?.tracking?.movementStatus ?? "Status unknown"} · Last location {formatTime(latestLocationAt)}{detailQuery.data?.tracking?.latestLocation?.accuracy !== undefined ? ` · ±${Math.round(detailQuery.data.tracking.latestLocation.accuracy)} m accuracy` : ""}{detailQuery.data?.tracking?.routeStatus ? ` · Route: ${detailQuery.data.tracking.routeStatus === "matched" ? detailQuery.data.tracking.routeSource === "valhalla_trace_attributes" ? "Valhalla matched" : "Legacy matched" : detailQuery.data.tracking.routeStatus === "partial" ? `partially matched (${detailQuery.data.tracking.unmatchedPointCount ?? 0} unmatched)` : detailQuery.data.tracking.routeStatus === "raw_unmatched" ? "raw/unmatched; retained for retry" : detailQuery.data.tracking.routeStatus}` : detailQuery.data?.tracking?.finalPath ? " · Legacy route; provider status unavailable" : ""}</p></div>
            <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-800"><Radio size={14} /> {detailQuery.data?.tracking?.finalPath?.coordinates.length ?? points.length} map points</span>
          </div>
          {detailQuery.isLoading ? <div className="p-10 text-center text-sm text-slate-500">Loading route points…</div> : points.length ? <>
            <TripTraceMap points={points} journeyPath={detailQuery.data?.tracking?.finalPath} isActive={trip.status === "IN_PROGRESS"} isLive={trip.status === "IN_PROGRESS" && locationFresh} />
            <div className="flex flex-wrap gap-x-5 gap-y-2 border-t border-slate-100 px-4 py-3 text-xs font-medium text-slate-600"><span className="inline-flex items-center gap-1.5"><i className="h-3 w-3 rounded-full bg-green-600" /> Trip start / route</span><span className="inline-flex items-center gap-1.5"><i className="h-3 w-3 rounded-full bg-red-600" /> Employee QR scan</span><span className="inline-flex items-center gap-1.5"><i className="h-3 w-3 rounded-full bg-blue-600" /> Latest position</span></div>
            <div className="max-h-48 divide-y divide-slate-100 overflow-y-auto border-t border-slate-100">{[...points].reverse().map((point) => <div key={point.id} className="flex items-center justify-between gap-3 px-4 py-2 text-xs"><span className="font-semibold text-slate-800">{point.pointType === "QR_SCAN" ? `QR scan · ${point.employeeName ?? "Employee"} · ${formatStage(point.stage)}` : point.pointType === "TRIP_START" ? "Trip start" : "Driver position"}</span><span className="shrink-0 text-slate-500"><Clock3 className="mr-1 inline" size={12} />{formatTime(point.recordedAt)}</span></div>)}</div>
          </> : <div className="p-10 text-center text-sm text-slate-500"><MapPin className="mx-auto mb-2 text-slate-400" />No unexpired route points are available for this trip.</div>}
        </> : <div className="p-10 text-center text-sm text-slate-500"><MapPin className="mx-auto mb-2 text-slate-400" />Select a trip to view its route and QR scan markers.</div>}
      </div>
    </div>
  </section>;
};
