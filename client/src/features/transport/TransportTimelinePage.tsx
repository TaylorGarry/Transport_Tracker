import { useQuery } from "@tanstack/react-query";
import { CalendarDays, ChevronLeft, ChevronRight, Clock3, RefreshCw } from "lucide-react";
import { useState } from "react";
import { ApiClientError } from "../../api/client";
import type { TransportTimelineLocation, TransportTimelineRow } from "../../types/api";
import { formatDate } from "../../utils/format";
import { transportTimelineApi } from "./transportTimelineApi";

const todayKey = () => {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
};

const formatTimelineTime = (value?: string) => {
  if (!value) return "-";
  return new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(value));
};

const TimelineTime = ({ value }: { value?: string }) => (
  <span className={value ? "font-bold text-ink text-base" : "text-steel font-bold"}>{formatTimelineTime(value)}</span>
);

const formatTimelineLocation = (location?: TransportTimelineLocation) => {
  if (!location) return "-";
  if (location.address) return location.address;
  if (location.locationText) return location.locationText;
  if (location.latitude !== undefined && location.longitude !== undefined) {
    return `${location.latitude.toFixed(5)}, ${location.longitude.toFixed(5)}`;
  }
  return "Location unavailable";
};

const TimelineCell = ({
  time,
  location,
  onViewLocation,
}: {
  time?: string;
  location?: TransportTimelineLocation;
  onViewLocation: (value: string) => void;
}) => (
  <div>
    <TimelineTime value={time} />
    {location ? (
      <button
        type="button"
        className="mt-1 block max-w-[150px] truncate text-left text-sm font-bold text-blue-700 underline decoration-blue-300 underline-offset-2 hover:text-blue-900"
        title="Click to view full address"
        onClick={() => onViewLocation(formatTimelineLocation(location))}
      >
        {formatTimelineLocation(location)}
      </button>
    ) : (
      <p className="mt-1 text-sm font-bold text-steel">-</p>
    )}
  </div>
);

export const TransportTimelinePage = () => {
  const [rosterDate, setRosterDate] = useState(todayKey());
  const [page, setPage] = useState(1);
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null);
  const timelineQuery = useQuery({
    queryKey: ["transport-timeline", { rosterDate, page }],
    queryFn: () => transportTimelineApi.list({ rosterDate, page, limit: 20 }),
  });

  const rows: TransportTimelineRow[] = timelineQuery.data?.items ?? [];
  const totalPages = timelineQuery.data?.pagination.pages ?? 1;

  return (
    <section className="space-y-6">
      {/* Header — light blue banner matching reference */}
      <div className="relative overflow-hidden rounded-xl border border-blue-200 bg-blue-50 px-6 py-6 text-blue-950 shadow-sm">
        <div className="relative flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-blue-700">
              <span className="h-2 w-2 rounded-full bg-blue-700" />
              Transport Operations
            </div>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-blue-950">Transport Timeline</h1>
            <p className="mt-2 max-w-xl text-sm font-bold text-blue-800">
              Track each employee's pickup and drop OTP verification times in one place.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <label className="grid gap-1 text-sm font-bold text-blue-950">
              Roster Date
              <div className="relative">
                <CalendarDays className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-steel" size={16} />
                <input
                  className="field min-h-11 pl-9 border-blue-300 bg-blue-50 text-base font-bold focus:border-blue-500"
                  type="date"
                  value={rosterDate}
                  onChange={(event) => {
                    setPage(1);
                    setRosterDate(event.target.value);
                  }}
                />
              </div>
            </label>
            <button
              type="button"
              className="inline-flex min-h-11 items-center gap-2 rounded-md bg-blue-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800 disabled:opacity-70"
              onClick={() => void timelineQuery.refetch()}
              disabled={timelineQuery.isFetching}
            >
              <RefreshCw size={16} className={timelineQuery.isFetching ? "animate-spin" : ""} />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Table card */}
      <div className="overflow-hidden rounded-xl border border-blue-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-2 border-b border-blue-100 bg-white px-4 py-4 sm:flex-row sm:items-center sm:px-5">
          <div className="flex items-center gap-2 text-base font-bold text-ink">
            <span className="rounded-md bg-blue-100 p-2 text-blue-700"><Clock3 size={17} /></span>
            <span>Employee verification timeline</span>
          </div>
          <span className="text-sm font-bold text-steel">{rows.length} employee{rows.length === 1 ? "" : "s"} shown</span>
        </div>
        {timelineQuery.isLoading ? (
          <div className="p-6 text-sm font-bold text-steel">Loading timeline...</div>
        ) : timelineQuery.error ? (
          <div className="p-6 text-sm font-bold text-red-700">
            {timelineQuery.error instanceof ApiClientError ? timelineQuery.error.message : "Unable to load transport timeline."}
          </div>
        ) : rows.length === 0 ? (
          <div className="p-6 text-sm font-bold text-steel">No assigned employees found for {formatDate(rosterDate)}.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-[900px] w-full text-left text-base font-bold">
              <thead className="border-b border-blue-100 bg-blue-50 text-xs uppercase tracking-wide text-blue-800 font-bold">
                <tr>
                  <th className="px-4 py-3 font-bold">Employee</th>
                  <th className="px-4 py-3 font-bold">Driver</th>
                  <th className="px-4 py-3 font-bold">Cab Number</th>
                  <th className="px-4 py-3 font-bold">Start Pickup</th>
                  <th className="px-4 py-3 font-bold">End Pickup</th>
                  <th className="px-4 py-3 font-bold">Start Drop</th>
                  <th className="px-4 py-3 font-bold">End Drop</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-100">
                {rows.map((row: any) => (
                  <tr key={row.id} className="align-middle transition-colors hover:bg-blue-50/60">
                    <td className="px-4 py-3">
                      <p className="font-bold text-ink text-base">{row.employee.name}</p>
                      <p className="text-sm font-bold text-steel">{row.employee.employeeId}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-ink text-base">{row.driver?.name ?? row.driverName ?? "-"}</p>
                      <p className="text-sm font-bold text-steel">{row.driver?.employeeId ?? row.driverEmployeeId ?? ""}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-bold text-ink text-base">
                        {row.cab?.cabNumber ?? row.cabNumber ?? row.vehicleNumber ?? "-"}
                      </span>
                    </td>
                    <td className="px-4 py-3"><TimelineCell time={row.startPickupTime} location={row.startPickupLocation} onViewLocation={setSelectedLocation} /></td>
                    <td className="px-4 py-3"><TimelineCell time={row.endPickupTime} location={row.endPickupLocation} onViewLocation={setSelectedLocation} /></td>
                    <td className="px-4 py-3"><TimelineCell time={row.startDropTime} location={row.startDropLocation} onViewLocation={setSelectedLocation} /></td>
                    <td className="px-4 py-3"><TimelineCell time={row.endDropTime} location={row.endDropLocation} onViewLocation={setSelectedLocation} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex items-center justify-between border-t border-blue-100 px-4 py-3 text-sm font-bold text-steel">
          <span className="rounded-full bg-blue-100 px-3 py-1 text-sm font-bold text-blue-800">
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-2">
            <button className="btn-secondary px-3 py-2 font-bold" disabled={page <= 1 || timelineQuery.isFetching} onClick={() => setPage((current) => current - 1)} aria-label="Previous page">
              <ChevronLeft size={17} />
            </button>
            <button className="btn-secondary px-3 py-2 font-bold" disabled={page >= totalPages || timelineQuery.isFetching} onClick={() => setPage((current) => current + 1)} aria-label="Next page">
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
      </div>
      {selectedLocation ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onClick={() => setSelectedLocation(null)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="timeline-location-title"
            className="w-full max-w-lg rounded-xl border border-blue-200 bg-white p-5 shadow-2xl sm:p-6"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <h2 id="timeline-location-title" className="text-lg font-bold text-ink">Full location</h2>
              <button
                type="button"
                className="rounded-md px-3 py-1 text-sm font-bold text-blue-700 hover:bg-blue-50"
                onClick={() => setSelectedLocation(null)}
              >
                Close
              </button>
            </div>
            <p className="mt-4 break-words text-base font-semibold leading-relaxed text-steel">{selectedLocation}</p>
          </section>
        </div>
      ) : null}
    </section>
  );
};



