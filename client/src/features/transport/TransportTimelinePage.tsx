import { useQuery } from "@tanstack/react-query";
import { CalendarDays, ChevronLeft, ChevronRight, Clock3, MapPin, RefreshCw, X } from "lucide-react";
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
  <span className={value ? "text-sm font-bold text-slate-900 sm:text-base" : "text-sm font-bold text-slate-400"}>
    {formatTimelineTime(value)}
  </span>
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
  driverLocation,
  onViewLocation,
}: {
  time?: string;
  location?: TransportTimelineLocation;
  driverLocation?: TransportTimelineLocation;
  onViewLocation: (value: string) => void;
}) => (
  <div>
    <TimelineTime value={time} />
    {location ? (
      <>
      <p className="mt-1 text-[9px] font-bold uppercase tracking-wide text-slate-400">Employee device</p>
      <button
        type="button"
        className="mt-1 block max-w-[150px] truncate text-left text-[11px] font-semibold text-blue-700 underline decoration-blue-300 underline-offset-2 transition hover:text-blue-900 sm:text-xs"
        title="Click to view full address"
        onClick={() => onViewLocation(formatTimelineLocation(location))}
      >
        {formatTimelineLocation(location)}
      </button>
      </>
    ) : (
      <p className="mt-1 text-[11px] font-semibold text-slate-400 sm:text-xs">-</p>
    )}
    {driverLocation ? (
      <>
        <p className="mt-1 text-[9px] font-bold uppercase tracking-wide text-slate-400">Driver scan</p>
        <button
          type="button"
          className="block max-w-[150px] truncate text-left text-[11px] font-semibold text-emerald-700 underline decoration-emerald-300 underline-offset-2 transition hover:text-emerald-900 sm:text-xs"
          title="Click to view full driver scan address"
          onClick={() => onViewLocation(formatTimelineLocation(driverLocation))}
        >
          {formatTimelineLocation(driverLocation)}
        </button>
      </>
    ) : null}
  </div>
);

export const TransportTimelinePage = () => {
  const [rosterDate, setRosterDate] = useState(todayKey());
  const [page, setPage] = useState(1);
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null);
  const timelineQuery = useQuery({
    queryKey: ["transport-timeline", { rosterDate, page }],
    queryFn: () => transportTimelineApi.list({ rosterDate, page, limit: 20 }),
    refetchInterval: 15_000,
  });

  const rows: TransportTimelineRow[] = timelineQuery.data?.items ?? [];
  const totalPages = timelineQuery.data?.pagination.pages ?? 1;

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5 px-4 py-6 sm:space-y-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Header — gradient banner */}
      <div className="relative overflow-hidden rounded-2xl border border-blue-200/70 bg-gradient-to-br from-white via-blue-50/40 to-blue-50 px-5 py-6 shadow-sm sm:px-8 sm:py-7">
        <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-blue-200/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-10 h-40 w-40 rounded-full bg-sky-200/30 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-600/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-blue-700 ring-1 ring-inset ring-blue-600/20 sm:text-[11px]">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-700" />
              Transport Operations
            </span>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-blue-950 sm:text-3xl">
              Transport Timeline
            </h1>
            <p className="mt-1.5 max-w-xl text-xs font-medium leading-relaxed text-blue-800/90 sm:text-sm">
              Track each employee's pickup and drop QR scan times in one place.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <label className="grid gap-1 text-xs font-semibold text-blue-950 sm:text-sm">
  Roster Date
  <div className="relative">
    <CalendarDays
      className="pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 text-slate-400"
      size={16}
      aria-hidden="true"
    />
    <input
      className="field-date h-10 w-full min-w-[180px] text-xs font-medium sm:text-sm"
      type="date"
      value={rosterDate}
      onChange={(event) => {
        setPage(1);
        setRosterDate(event.target.value);
      }}
      aria-label="Roster date"
    />
  </div>
</label>
            <button
              type="button"
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-500/25 transition hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-500/30 disabled:opacity-70 sm:w-auto sm:text-sm"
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
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-sm shadow-blue-500/25">
              <Clock3 size={17} />
            </span>
            <span className="text-sm font-bold text-slate-900 sm:text-base">Employee verification timeline</span>
          </div>
          <span className="text-xs font-medium text-slate-500 sm:text-sm">
            {rows.length} employee{rows.length === 1 ? "" : "s"} shown
          </span>
        </div>

        {timelineQuery.isLoading ? (
          <div className="flex items-center gap-2 p-6 text-sm font-medium text-slate-600">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600" />
            Loading timeline...
          </div>
        ) : timelineQuery.error ? (
          <div className="m-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 sm:m-6">
            {timelineQuery.error instanceof ApiClientError ? timelineQuery.error.message : "Unable to load transport timeline."}
          </div>
        ) : rows.length === 0 ? (
          <div className="m-4 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm font-medium text-slate-600 sm:m-6">
            No assigned employees found for {formatDate(rosterDate)}.
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[900px] text-left text-[11px] font-medium sm:text-xs">
                <thead className="border-b border-slate-200 bg-gradient-to-r from-blue-50 to-slate-50 text-[9px] font-bold uppercase tracking-wider text-blue-800 sm:text-[10px]">
                  <tr>
                    <th className="px-3 py-3 sm:px-4">Employee</th>
                    <th className="px-3 py-3 sm:px-4">Driver</th>
                    <th className="px-3 py-3 sm:px-4">Cab Number</th>
                    <th className="px-3 py-3 sm:px-4">Start Pickup</th>
                    <th className="px-3 py-3 sm:px-4">End Pickup</th>
                    <th className="px-3 py-3 sm:px-4">Start Drop</th>
                    <th className="px-3 py-3 sm:px-4">End Drop</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((row: any) => (
                    <tr key={row.id} className="align-middle transition-colors hover:bg-blue-50/50">
                      <td className="px-3 py-3 sm:px-4">
                        <p className="font-semibold text-slate-900">{row.employee.name}</p>
                        <p className="text-[10px] font-medium text-slate-500 sm:text-[11px]">{row.employee.empId ?? row.employee.employeeId ?? "-"}</p>
                      </td>
                      <td className="px-3 py-3 sm:px-4">
                        <p className="font-semibold text-slate-900">{row.driver?.name ?? row.driverName ?? "-"}</p>
                        <p className="text-[10px] font-medium text-slate-500 sm:text-[11px]">{row.driver?.employeeId ?? row.driverEmployeeId ?? ""}</p>
                      </td>
                      <td className="px-3 py-3 sm:px-4">
                        <span className="font-semibold text-slate-900">
                          {row.cab?.cabNumber ?? row.cabNumber ?? row.vehicleNumber ?? "-"}
                        </span>
                      </td>
                      <td className="px-3 py-3 sm:px-4"><TimelineCell time={row.startPickupTime} location={row.startPickupLocation} driverLocation={row.startPickupDriverLocation} onViewLocation={setSelectedLocation} /></td>
                      <td className="px-3 py-3 sm:px-4"><TimelineCell time={row.endPickupTime} location={row.endPickupLocation} driverLocation={row.endPickupDriverLocation} onViewLocation={setSelectedLocation} /></td>
                      <td className="px-3 py-3 sm:px-4"><TimelineCell time={row.startDropTime} location={row.startDropLocation} driverLocation={row.startDropDriverLocation} onViewLocation={setSelectedLocation} /></td>
                      <td className="px-3 py-3 sm:px-4"><TimelineCell time={row.endDropTime} location={row.endDropLocation} driverLocation={row.endDropDriverLocation} onViewLocation={setSelectedLocation} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="space-y-3 p-4 md:hidden">
              {rows.map((row: any) => (
                <div
                  key={row.id}
                  className="relative overflow-hidden rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm"
                >
                  <div className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-blue-500 to-blue-600" />
                  <div className="pl-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="break-words text-sm font-bold text-slate-900">{row.employee.name}</p>
                        <p className="mt-0.5 text-[11px] font-medium text-slate-500">{row.employee.empId ?? row.employee.employeeId ?? "-"}</p>
                      </div>
                      <span className="shrink-0 rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold text-blue-700 ring-1 ring-inset ring-blue-200">
                        {row.cab?.cabNumber ?? row.cabNumber ?? row.vehicleNumber ?? "-"}
                      </span>
                    </div>

                    <div className="mt-2 text-[11px] text-slate-500">
                      <span className="font-semibold text-slate-700">Driver:</span>{" "}
                      {row.driver?.name ?? row.driverName ?? "-"}
                      {row.driver?.employeeId || row.driverEmployeeId ? (
                        <span className="text-slate-400"> · {row.driver?.employeeId ?? row.driverEmployeeId}</span>
                      ) : null}
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-3 text-[11px]">
                      <div>
                        <p className="text-[9px] font-bold uppercase tracking-wide text-slate-400">Start Pickup</p>
                        <TimelineCell time={row.startPickupTime} location={row.startPickupLocation} driverLocation={row.startPickupDriverLocation} onViewLocation={setSelectedLocation} />
                      </div>
                      <div>
                        <p className="text-[9px] font-bold uppercase tracking-wide text-slate-400">End Pickup</p>
                        <TimelineCell time={row.endPickupTime} location={row.endPickupLocation} driverLocation={row.endPickupDriverLocation} onViewLocation={setSelectedLocation} />
                      </div>
                      <div>
                        <p className="text-[9px] font-bold uppercase tracking-wide text-slate-400">Start Drop</p>
                        <TimelineCell time={row.startDropTime} location={row.startDropLocation} driverLocation={row.startDropDriverLocation} onViewLocation={setSelectedLocation} />
                      </div>
                      <div>
                        <p className="text-[9px] font-bold uppercase tracking-wide text-slate-400">End Drop</p>
                        <TimelineCell time={row.endDropTime} location={row.endDropLocation} driverLocation={row.endDropDriverLocation} onViewLocation={setSelectedLocation} />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        <div className="flex flex-col gap-3 border-t border-slate-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span className="rounded-full bg-blue-100 px-3 py-1 text-center text-xs font-bold text-blue-700 ring-1 ring-inset ring-blue-200 sm:text-sm">
            Page {page} of {totalPages}
          </span>
          <div className="flex justify-center gap-2 sm:justify-end">
            <button
              className="btn-secondary px-3 py-2 text-xs font-semibold sm:text-sm"
              disabled={page <= 1 || timelineQuery.isFetching}
              onClick={() => setPage((current) => current - 1)}
              aria-label="Previous page"
            >
              <ChevronLeft size={17} />
            </button>
            <button
              className="btn-secondary px-3 py-2 text-xs font-semibold sm:text-sm"
              disabled={page >= totalPages || timelineQuery.isFetching}
              onClick={() => setPage((current) => current + 1)}
              aria-label="Next page"
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
      </div>

      {selectedLocation ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
          onClick={() => setSelectedLocation(null)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="timeline-location-title"
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl shadow-slate-900/20 sm:p-6"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-sm shadow-blue-500/25">
                  <MapPin size={16} />
                </span>
                <h2 id="timeline-location-title" className="text-base font-bold text-slate-900 sm:text-lg">
                  Full location
                </h2>
              </div>
              <button
                type="button"
                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"
                onClick={() => setSelectedLocation(null)}
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </div>
            <p className="mt-4 break-words rounded-lg border border-slate-100 bg-slate-50/70 p-3.5 text-sm font-medium leading-relaxed text-slate-700">
              {selectedLocation}
            </p>
          </section>
        </div>
      ) : null}
    </section>
  );
};
