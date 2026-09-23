import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Car, ClipboardList, Route, UsersRound } from "lucide-react";
import { rostersApi } from "../features/rosters/rostersApi";
import { TransportRequestsPanel } from "../features/transport/TransportRequestsPanel";
import { formatDate, formatDateTime, formatTime } from "../utils/format";

const today = new Date().toISOString().slice(0, 10);

export const TransportManagerDashboard = () => {
  const summaryQuery = useQuery({
    queryKey: ["roster-summary", today],
    queryFn: () => rostersApi.summary(today),
  });

  const summary = summaryQuery.data;

  return (
    <section className="space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-cargo">Transport Manager</p>
        <h1 className="mt-1 text-2xl font-bold text-ink">Operations workspace</h1>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-md border border-line bg-white p-5 shadow-sm">
          <UsersRound className="text-cargo" size={22} />
          <p className="mt-4 text-sm text-steel">Total Employees Assigned</p>
          <p className="mt-1 text-xl font-bold text-ink">{summary?.totalEmployeesAssigned ?? "-"}</p>
        </div>
        <div className="rounded-md border border-line bg-white p-5 shadow-sm">
          <Car className="text-cargo" size={22} />
          <p className="mt-4 text-sm text-steel">Drivers Assigned</p>
          <p className="mt-1 text-xl font-bold text-ink">{summary?.driversAssigned ?? "-"}</p>
        </div>
        <div className="rounded-md border border-line bg-white p-5 shadow-sm">
          <Route className="text-cargo" size={22} />
          <p className="mt-4 text-sm text-steel">Cabs Used</p>
          <p className="mt-1 text-xl font-bold text-ink">{summary?.cabsUsed ?? "-"}</p>
        </div>
        <div className="rounded-md border border-line bg-white p-5 shadow-sm">
          <CalendarDays className="text-cargo" size={22} />
          <p className="mt-4 text-sm text-steel">Routes</p>
          <p className="mt-1 text-xl font-bold text-ink">{summary?.routes ?? "-"}</p>
        </div>
      </div>

      <div className="rounded-md border border-line bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-ink">Today's Transport</p>
            <p className="text-xs text-steel">{formatDate(summary?.rosterDate ?? today)}</p>
          </div>
          <ClipboardList className="text-cargo" size={20} />
        </div>
        <div className="mt-4 grid gap-3">
          {(summary?.groups ?? []).length === 0 ? (
            <div className="rounded-md border border-line bg-mist p-4 text-sm text-steel">No published roster data found for today.</div>
          ) : (
            summary?.groups.map((group) => (
              <div key={`${group.rosterDate}-${group.shiftId}-${group.cabId}-${group.routeId}-${group.driverId}`} className="rounded-md border border-line p-4">
                <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                  <div>
                    <p className="font-semibold text-ink">{group.driver.name}</p>
                    <p className="text-sm text-steel">
                      {group.cab.cabNumber} · {group.route.routeCode} · {group.shift.shiftCode}
                    </p>
                    <p className="text-xs text-steel">
                      {formatTime(group.shift.startTime)} - {formatTime(group.shift.endTime)}
                    </p>
                  </div>
                  <div className="rounded-full bg-cargo/10 px-2 py-1 text-xs font-semibold text-cargo">
                    {group.employees.length} employee{group.employees.length === 1 ? "" : "s"}
                  </div>
                </div>
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {group.employees.map((employee) => (
                    <div key={employee.id} className="rounded-md bg-mist p-3 text-sm">
                      <p className="font-semibold text-ink">{employee.employee.name}</p>
                      <p className="text-steel">Pickup: {formatDateTime(employee.pickupDateTime)}</p>
                      <p className="text-steel">Location: {employee.pickupLocation}</p>
                    </div>
                  ))}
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
