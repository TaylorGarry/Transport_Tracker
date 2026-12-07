import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Car, ClipboardList, Route, UsersRound, UserRound } from "lucide-react";
import { rostersApi } from "../features/rosters/rostersApi";
import { TransportRequestsPanel } from "../features/transport/TransportRequestsPanel";
import { formatDate, formatDateTime, formatTime } from "../utils/format";
import { getShiftDateKey } from "../utils/shiftDate";

const today = getShiftDateKey();

export const TransportManagerDashboard = () => {
  const summaryQuery = useQuery({
    queryKey: ["roster-summary", today],
    queryFn: () => rostersApi.summary(today),
  });

  const summary = summaryQuery.data;

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5 px-4 py-6 sm:space-y-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Header — gradient banner */}
      <div className="relative overflow-hidden rounded-2xl border border-blue-200/70 bg-gradient-to-br from-white via-blue-50/40 to-blue-50 px-5 py-6 shadow-sm sm:px-8 sm:py-7">
        <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-blue-200/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-10 h-40 w-40 rounded-full bg-sky-200/30 blur-3xl" />

        <div className="relative min-w-0">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-600/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-blue-700 ring-1 ring-inset ring-blue-600/20 sm:text-[11px]">
            Transport Manager
          </span>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-blue-950 sm:text-3xl">
            Operations workspace
          </h1>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        <div className="group relative overflow-hidden rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md sm:p-5">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-blue-50/0 to-blue-50/60 opacity-0 transition-opacity group-hover:opacity-100" />
          <div className="relative flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-sm shadow-blue-500/25">
              <UsersRound size={17} />
            </span>
          </div>
          <p className="relative mt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Total Employees Assigned</p>
          <p className="relative mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{summary?.totalEmployeesAssigned ?? "-"}</p>
        </div>

        <div className="group relative overflow-hidden rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md sm:p-5">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-blue-50/0 to-blue-50/60 opacity-0 transition-opacity group-hover:opacity-100" />
          <div className="relative flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-sm shadow-emerald-500/25">
              <Car size={17} />
            </span>
          </div>
          <p className="relative mt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Drivers Assigned</p>
          <p className="relative mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{summary?.driversAssigned ?? "-"}</p>
        </div>

        <div className="group relative overflow-hidden rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md sm:p-5">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-blue-50/0 to-blue-50/60 opacity-0 transition-opacity group-hover:opacity-100" />
          <div className="relative flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-amber-500 to-amber-600 text-white shadow-sm shadow-amber-500/25">
              <Route size={17} />
            </span>
          </div>
          <p className="relative mt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Cabs Used</p>
          <p className="relative mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{summary?.cabsUsed ?? "-"}</p>
        </div>

        <div className="group relative overflow-hidden rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md sm:p-5">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-blue-50/0 to-blue-50/60 opacity-0 transition-opacity group-hover:opacity-100" />
          <div className="relative flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-sm shadow-blue-500/25">
              <CalendarDays size={17} />
            </span>
          </div>
          <p className="relative mt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Routes</p>
          <p className="relative mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{summary?.routes ?? "-"}</p>
        </div>
      </div>

      {/* Today's Transport */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900 sm:text-base">Today's Transport</p>
            <p className="mt-0.5 text-xs font-medium text-slate-500 sm:text-sm">{formatDate(summary?.rosterDate ?? today)}</p>
          </div>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-sm shadow-blue-500/25">
            <ClipboardList size={17} />
          </span>
        </div>

        <div className="grid gap-3 p-4 sm:gap-4 sm:p-6">
          {(summary?.groups ?? []).length === 0 ? (
            <div className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm font-medium text-slate-600">
              No published roster data found for today.
            </div>
          ) : (
            summary?.groups.map((group) => (
              <div
                key={`${group.rosterDate}-${group.shiftId}-${group.cabId}-${group.routeId}-${group.driverId}`}
                className="relative overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm transition-all duration-300 hover:border-blue-300 hover:shadow-md"
              >
                <div className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-blue-500 to-blue-600" />

                <div className="p-4 pl-5 sm:p-5 sm:pl-6">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-sm shadow-blue-500/25">
                          <UserRound size={15} />
                        </span>
                        <p className="break-words text-sm font-bold text-slate-900 sm:text-base">{group.driver.name}</p>
                      </div>
                      <p className="mt-1.5 text-xs font-medium text-slate-500 sm:text-sm">
                        {group.cab.cabNumber} · {group.route.routeCode} · {group.shift.shiftCode}
                      </p>
                      <p className="mt-0.5 text-[11px] font-medium text-slate-400 sm:text-xs">
                        {formatTime(group.shift.startTime)} - {formatTime(group.shift.endTime)}
                      </p>
                    </div>
                    <div className="shrink-0 self-start rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold text-blue-700 ring-1 ring-inset ring-blue-200 sm:text-xs">
                      {group.employees.length} employee{group.employees.length === 1 ? "" : "s"}
                    </div>
                  </div>

                  <div className="mt-3 grid gap-2 sm:mt-4 sm:grid-cols-2 sm:gap-2.5">
                    {group.employees.map((employee) => (
                      <div key={employee.id} className="rounded-lg border border-slate-100 bg-slate-50/70 p-3 text-xs sm:text-sm">
                        <p className="break-words font-semibold text-slate-900">{employee.employee.name}</p>
                        <p className="mt-1 text-[11px] font-medium text-slate-500 sm:text-xs">
                          Pickup: {formatDateTime(employee.pickupDateTime)}
                        </p>
                        <p className="mt-0.5 break-words text-[11px] font-medium text-slate-500 sm:text-xs">
                          Location: {employee.pickupLocation}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <TransportRequestsPanel />
    </section>
  );
};
