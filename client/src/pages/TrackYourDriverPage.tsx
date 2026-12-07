import { useQuery } from "@tanstack/react-query";
import { Car, LocateFixed, MapPin, Radio } from "lucide-react";
import { rostersApi } from "../features/rosters/rostersApi";
import { getShiftDateKey } from "../utils/shiftDate";

export const TrackYourDriverPage = () => {
  const rosterDate = getShiftDateKey();
  const query = useQuery({
    queryKey: ["employee-dashboard", rosterDate],
    queryFn: () => rostersApi.employeeDashboard(rosterDate),
    refetchInterval: 5000,
    refetchOnWindowFocus: true,
  });
  const rows = (query.data ?? []).flatMap((group) => group.employees.map((employee) => ({ ...employee, driver: group.driver, cab: group.cab, route: group.route, shift: group.shift, rosterDate: group.rosterDate })));
  const trackingRows = rows.filter((row) => row.liveTrackingStage || row.pickupStatus === "IN_PROGRESS" || row.dropStatus === "IN_PROGRESS");
  const activeRows = trackingRows.filter((row) => row.liveDriverLocation?.latitude !== undefined && row.liveDriverLocation.longitude !== undefined);
  const active = activeRows[0];
  const location = active?.liveDriverLocation;
  const lat = location?.latitude;
  const lon = location?.longitude;
  const mapUrl = lat !== undefined && lon !== undefined
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${lon - 0.012}%2C${lat - 0.008}%2C${lon + 0.012}%2C${lat + 0.008}&layer=mapnik&marker=${lat}%2C${lon}`
    : "";

  return <section className="mx-auto max-w-5xl space-y-5">
    <header><p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">Live trip sharing</p><h1 className="mt-1 text-2xl font-bold text-slate-900">Track your driver</h1><p className="mt-1 text-sm text-slate-600">The map refreshes automatically while your driver is on an active pickup or drop trip.</p></header>
    {query.isLoading ? <div className="rounded-xl border bg-white p-8 text-center text-sm text-slate-500">Loading your trip…</div> : query.isError ? <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">Could not load your current trip. Refresh the page to try again.</div> : active && location && lat !== undefined && lon !== undefined ? <>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
        <div className="flex items-center gap-3"><span className="rounded-full bg-emerald-100 p-2 text-emerald-700"><Radio size={18} /></span><div><p className="font-bold text-emerald-900">Live location sharing</p><p className="text-sm text-emerald-800">{(active.liveTrackingStage ?? (active.pickupStatus === "IN_PROGRESS" ? "PICKUP" : "DROP")) === "PICKUP" ? "Pickup" : "Drop"} trip · Updates every few seconds</p></div></div>
        <span className="text-sm font-semibold text-slate-700">{active.driver?.name ?? "Your driver"} · {active.cab?.cabNumber ?? "Cab"}</span>
      </div>
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <iframe title="Live driver location map" src={mapUrl} className="h-[420px] w-full border-0" loading="lazy" />
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 p-4"><div className="flex items-center gap-2 text-sm font-medium text-slate-700"><MapPin size={16} className="text-blue-700" />{lat.toFixed(5)}, {lon.toFixed(5)}<span className="text-slate-400">·</span><LocateFixed size={15} /> Updated {location.timestamp ? new Date(location.timestamp).toLocaleTimeString() : "just now"}</div><a className="text-sm font-semibold text-blue-700 hover:underline" href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=16/${lat}/${lon}`} target="_blank" rel="noreferrer">Open larger map</a></div>
      </div>
    </> : trackingRows.length ? <div className="rounded-2xl border border-blue-200 bg-white px-6 py-12 text-center shadow-sm"><span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-700"><LocateFixed size={22} /></span><h2 className="mt-4 text-lg font-bold text-slate-900">Waiting for your driver’s location</h2><p className="mx-auto mt-1 max-w-md text-sm text-slate-600">The trip is active. The map will appear as soon as the driver’s device sends its first location update.</p></div> : <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm"><span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-700"><Car size={22} /></span><h2 className="mt-4 text-lg font-bold text-slate-900">No live trip right now</h2><p className="mx-auto mt-1 max-w-md text-sm text-slate-600">Your driver’s location will appear here after they start pickup or drop. Sharing stops when they end that trip.</p></div>}
  </section>;
};
