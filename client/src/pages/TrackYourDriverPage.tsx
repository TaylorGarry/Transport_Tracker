import { useQuery } from "@tanstack/react-query";
import { Car, LocateFixed, MapPin, Radio } from "lucide-react";
import { useState } from "react";
import { transportApi } from "../features/transport/transportApi";
import { TripTraceMap } from "../features/transport/TripTraceMap";
import { getShiftDateKey } from "../utils/shiftDate";

export const TrackYourDriverPage = () => {
  const [rosterDate, setRosterDate] = useState(() => getShiftDateKey());
  const query = useQuery({
    queryKey: ["employee-live-driver-locations", rosterDate],
    queryFn: () => transportApi.employeeLiveLocations(rosterDate),
    refetchInterval: 5000,
    refetchOnWindowFocus: true,
  });
  const active = query.data?.items[0];
  const points = active?.points ?? [];
  const latest = points[points.length - 1];

  return <section className="mx-auto max-w-5xl space-y-5">
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">Live trip sharing</p><h1 className="mt-1 text-2xl font-bold text-slate-900">Track your driver</h1><p className="mt-1 text-sm text-slate-600">Follow the green route and red employee QR scan markers.</p></div>
      <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">Roster date<input aria-label="Roster date" className="field min-w-44 text-sm" type="date" value={rosterDate} onChange={(event) => setRosterDate(event.target.value)} /><span className="text-[11px] font-normal text-slate-500">Roster day rolls over at 3:00 AM.</span></label>
    </header>

    {query.isLoading ? <div className="rounded-xl border bg-white p-8 text-center text-sm text-slate-500">Loading your trip…</div> : query.isError ? <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">Could not load your current trip. Refresh the page to try again.</div> : active && points.length ? <>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
        <div className="flex items-center gap-3"><span className="rounded-full bg-emerald-100 p-2 text-emerald-700"><Radio size={18} /></span><div><p className="font-bold text-emerald-900">Live location sharing</p><p className="text-sm text-emerald-800">{active.tripType === "PICKUP" ? "Pickup" : "Drop"} trip · Route updates every five seconds</p></div></div>
        <span className="text-sm font-semibold text-slate-700">{active.driver.name} · {active.cab.cabNumber}</span>
      </div>
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <TripTraceMap
  points={points}
  isActive={active.tripStatus === "IN_PROGRESS"}
  isLive={active.tripStatus === "IN_PROGRESS"}
/>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 p-4"><div className="flex items-center gap-2 text-sm font-medium text-slate-700"><MapPin size={16} className="text-blue-700" />{latest?.latitude.toFixed(5)}, {latest?.longitude.toFixed(5)}<span className="text-slate-400">·</span><LocateFixed size={15} /> Updated {latest ? new Date(latest.recordedAt).toLocaleTimeString() : "just now"}</div><div className="flex flex-wrap gap-4 text-xs font-semibold text-slate-600"><span><i className="mr-1 inline-block h-3 w-3 rounded-full bg-green-600 align-middle" />Driver route</span><span><i className="mr-1 inline-block h-3 w-3 rounded-full bg-red-600 align-middle" />Employee QR scan</span></div></div>
      </div>
    </> : active ? <div className="rounded-2xl border border-blue-200 bg-white px-6 py-12 text-center shadow-sm"><span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-700"><LocateFixed size={22} /></span><h2 className="mt-4 text-lg font-bold text-slate-900">Waiting for your driver’s first location</h2><p className="mx-auto mt-1 max-w-md text-sm text-slate-600">The trip is active. The route will appear as soon as the driver’s device sends its first location.</p></div> : <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm"><span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-700"><Car size={22} /></span><h2 className="mt-4 text-lg font-bold text-slate-900">No live trip right now</h2><p className="mx-auto mt-1 max-w-md text-sm text-slate-600">Your driver’s location will appear here after they start pickup or drop. The live route is hidden when they end the trip.</p></div>}
  </section>;
};
