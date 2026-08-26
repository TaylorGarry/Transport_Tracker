import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, CalendarDays, Car, CheckCircle2, IdCard, UserRound } from "lucide-react";
import { useState } from "react";
import { ApiClientError } from "../api/client";
import { useAuth } from "../features/auth/AuthProvider";
import { rostersApi } from "../features/rosters/rostersApi";
import { transportApi, type TransportRequestType } from "../features/transport/transportApi";
import type { DashboardEmployee } from "../types/api";
import { formatDate, formatDateTime, formatTime } from "../utils/format";

const todayKey = () => new Date().toISOString().slice(0, 10);

const requestLabel = (requestType: TransportRequestType) =>
  requestType === "CAB_ARRANGEMENT" ? "Cab Arrangement Request" : "Pickup Discontinuation Request";

const actionError = (error: unknown, fallback: string) => (error instanceof ApiClientError ? error.message : fallback);

export const EmployeeDashboard = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [rosterDate, setRosterDate] = useState(todayKey());
  const [requestTarget, setRequestTarget] = useState<{ employee: DashboardEmployee; requestType: TransportRequestType } | null>(null);
  const [reason, setReason] = useState("");
  const [comment, setComment] = useState("");
  const [pageError, setPageError] = useState<string | null>(null);
  const [pageMessage, setPageMessage] = useState<string | null>(null);

  const rosterQuery = useQuery({
    queryKey: ["employee-dashboard", rosterDate],
    queryFn: () => rostersApi.employeeDashboard(rosterDate),
  });

  const requestMutation = useMutation({
    mutationFn: ({ employee, requestType, reasonValue, commentValue }: { employee: DashboardEmployee; requestType: TransportRequestType; reasonValue: string; commentValue: string }) =>
      transportApi.createRequest({ assignmentId: employee.id, requestType, reason: reasonValue, comment: commentValue }),
    onSuccess: async (_data, variables) => {
      setPageError(null);
      setPageMessage(`${requestLabel(variables.requestType)} submitted.`);
      setRequestTarget(null);
      setReason("");
      setComment("");
      await queryClient.invalidateQueries({ queryKey: ["employee-dashboard"] });
    },
    onError: (error) => {
      setPageMessage(null);
      setPageError(actionError(error, "Unable to submit request."));
    },
  });

  const groups = rosterQuery.data ?? [];

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-cargo">Employee</p>
          <h1 className="mt-1 text-2xl font-bold text-ink">Welcome, {user?.name}</h1>
        </div>
        <label className="grid gap-1 text-sm font-medium text-rail">
          Roster Date
          <input className="field" type="date" value={rosterDate} onChange={(event) => setRosterDate(event.target.value)} />
        </label>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-md border border-line bg-white p-5 shadow-sm">
          <UserRound className="text-cargo" />
          <p className="mt-4 text-sm text-steel">Profile</p>
          <p className="mt-1 font-semibold text-ink">{user?.email}</p>
        </div>
        <div className="rounded-md border border-line bg-white p-5 shadow-sm">
          <IdCard className="text-cargo" />
          <p className="mt-4 text-sm text-steel">Transport Status</p>
          <p className="mt-1 font-semibold text-ink">{groups.length > 0 ? "Assigned" : "Not assigned"}</p>
        </div>
        <div className="rounded-md border border-line bg-white p-5 shadow-sm">
          <CalendarDays className="text-cargo" />
          <p className="mt-4 text-sm text-steel">Roster Date</p>
          <p className="mt-1 font-semibold text-ink">{formatDate(rosterDate)}</p>
        </div>
      </div>

      {pageError ? (
        <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          {pageError}
        </div>
      ) : null}
      {pageMessage ? (
        <div className="flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
          {pageMessage}
        </div>
      ) : null}

      <div className="space-y-4">
        {rosterQuery.isLoading ? (
          <div className="rounded-md border border-line bg-white p-5 text-sm text-steel">Loading your roster...</div>
        ) : groups.length === 0 ? (
          <div className="rounded-md border border-line bg-white p-5 text-sm text-steel">No published roster assignment is available for this date.</div>
        ) : (
          groups.map((group) => (
            <article key={`${group.rosterDate}-${group.shiftId}-${group.cabId}-${group.routeId}`} className="rounded-md border border-line bg-white p-5 shadow-sm">
              <p className="text-sm font-semibold uppercase tracking-wide text-cargo">My Transport</p>
              <h2 className="mt-1 text-lg font-bold text-ink">{formatDate(group.rosterDate)}</h2>
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                <div className="rounded-md bg-mist p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-steel">Driver</p>
                  <p className="mt-2 font-semibold text-ink">{group.driver.name}</p>
                  <p className="text-sm text-steel">Cab: {group.cab.cabNumber}</p>
                  <p className="text-sm text-steel">Route: {group.route.routeCode}</p>
                </div>
                <div className="rounded-md bg-mist p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-steel">Shift</p>
                  <p className="mt-2 font-semibold text-ink">{group.shift.shiftName}</p>
                  <p className="text-sm text-steel">
                    {formatTime(group.shift.startTime)} - {formatTime(group.shift.endTime)}
                  </p>
                </div>
              </div>
              <div className="mt-4 space-y-3">
                {group.employees.map((employee) => (
                  <div key={employee.id} className="rounded-md border border-line p-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-semibold text-ink">{employee.employee.name}</p>
                      <span className="rounded-full bg-cargo/10 px-2 py-1 text-xs font-semibold text-cargo">{employee.transportStatus ?? employee.rosterStatus ?? employee.status}</span>
                    </div>
                    <div className="mt-3 grid gap-2 text-sm text-steel sm:grid-cols-2">
                      <p>Pickup: <span className="font-medium text-ink">{formatDateTime(employee.pickupDateTime)}</span></p>
                      <p>Pickup Location: <span className="font-medium text-ink">{employee.pickupLocation}</span></p>
                      <p>Drop: <span className="font-medium text-ink">{formatDateTime(employee.dropDateTime)}</span></p>
                      <p>Drop Location: <span className="font-medium text-ink">{employee.dropLocation}</span></p>
                    </div>
                    {employee.transportInstructions ? <p className="mt-3 rounded-md bg-mist p-3 text-sm text-steel">{employee.transportInstructions}</p> : null}
                    <div className="mt-4 grid gap-2 sm:grid-cols-2">
                      <button className="btn-secondary min-h-11" onClick={() => setRequestTarget({ employee, requestType: "CAB_ARRANGEMENT" })}>
                        <Car size={17} />
                        Cab Arrangement
                      </button>
                      <button className="btn-danger min-h-11" onClick={() => setRequestTarget({ employee, requestType: "PICKUP_DISCONTINUATION" })}>
                        Pickup Discontinuation
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </article>
          ))
        )}
      </div>

      {requestTarget ? (
        <div className="fixed inset-0 z-50 grid place-items-end bg-ink/40 p-0 sm:place-items-center sm:p-4">
          <form
            className="w-full rounded-t-md bg-white p-5 shadow-xl sm:max-w-md sm:rounded-md"
            onSubmit={(event) => {
              event.preventDefault();
              requestMutation.mutate({
                employee: requestTarget.employee,
                requestType: requestTarget.requestType,
                reasonValue: reason,
                commentValue: comment,
              });
            }}
          >
            <h2 className="text-lg font-bold text-ink">{requestLabel(requestTarget.requestType)}</h2>
            <p className="mt-1 text-sm text-steel">{formatDateTime(requestTarget.employee.pickupDateTime)}</p>
            <div className="mt-4 grid gap-3">
              <label className="grid gap-1">
                <span className="label">Reason</span>
                <input className="field min-h-12" value={reason} onChange={(event) => setReason(event.target.value)} autoFocus />
              </label>
              <label className="grid gap-1">
                <span className="label">Comment</span>
                <textarea className="field min-h-24 resize-y" value={comment} onChange={(event) => setComment(event.target.value)} />
              </label>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <button type="button" className="btn-secondary min-h-12" onClick={() => setRequestTarget(null)}>
                Cancel
              </button>
              <button className="btn-primary min-h-12" disabled={requestMutation.isPending || !reason.trim()}>
                Submit
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </section>
  );
};
