import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Car, CheckCircle2, Clock3, KeyRound, MapPinned, PhoneCall, Play, Square } from "lucide-react";
import { useMemo, useState } from "react";
import { ApiClientError } from "../api/client";
import { useAuth } from "../features/auth/AuthProvider";
import { rostersApi } from "../features/rosters/rostersApi";
import { transportApi, type LocationPayload, type TripType } from "../features/transport/transportApi";
import type { DashboardEmployee, DriverDashboardGroup } from "../types/api";
import { formatDate, formatDateTime } from "../utils/format";

const todayKey = () => new Date().toISOString().slice(0, 10);

const actionError = (error: unknown, fallback: string) => (error instanceof ApiClientError ? error.message : fallback);

const badgeClass = (status?: string) => {
  if (status === "P" || status === "COMPLETED" || status === "VERIFIED") return "bg-emerald-50 text-emerald-700";
  if (status === "NCNS" || status === "FAILED") return "bg-red-50 text-red-700";
  if (status === "L" || status === "WO" || status === "NOT_REQUIRED") return "bg-slate-100 text-slate-700";
  return "bg-cargo/10 text-cargo";
};

const getPosition = () =>
  new Promise<LocationPayload>((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("GPS unavailable."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: new Date().toISOString(),
        }),
      reject,
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 },
    );
  });

interface OtpModalState {
  employee: DashboardEmployee;
  tripType: TripType;
}

interface InformedModalState {
  employee: DashboardEmployee;
}

const tripPayload = (group: DriverDashboardGroup, tripType: TripType) => ({
  rosterDate: String(group.rosterDate).slice(0, 10),
  shiftId: group.shiftId,
  cabId: group.cabId,
  routeId: group.routeId,
  tripType,
});

const canUseOtp = (employee: DashboardEmployee, tripType: TripType) => {
  if (employee.rosterStatus !== "P" || employee.calledInformed || employee.transportStatus === "NCNS") return false;
  return tripType === "PICKUP" ? employee.pickupOtpStatus !== "VERIFIED" : employee.pickupOtpStatus === "VERIFIED" && employee.dropOtpStatus !== "VERIFIED";
};

export const DriverDashboard = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [rosterDate, setRosterDate] = useState(todayKey());
  const [pageError, setPageError] = useState<string | null>(null);
  const [pageMessage, setPageMessage] = useState<string | null>(null);
  const [otpModal, setOtpModal] = useState<OtpModalState | null>(null);
  const [informedModal, setInformedModal] = useState<InformedModalState | null>(null);
  const [otp, setOtp] = useState("");
  const [manualLocation, setManualLocation] = useState("");
  const [reason, setReason] = useState("");
  const [comment, setComment] = useState("");

  const rosterQuery = useQuery({
    queryKey: ["driver-dashboard", rosterDate],
    queryFn: () => rostersApi.driverDashboard(rosterDate),
  });

  const refreshDashboard = () => queryClient.invalidateQueries({ queryKey: ["driver-dashboard"] });

  const tripMutation = useMutation({
    mutationFn: ({ group, tripType, mode }: { group: DriverDashboardGroup; tripType: TripType; mode: "START" | "END" }) =>
      mode === "START" ? transportApi.startTrip(tripPayload(group, tripType)) : transportApi.endTrip(tripPayload(group, tripType)),
    onSuccess: async (_data, variables) => {
      setPageError(null);
      setPageMessage(`${variables.tripType === "PICKUP" ? "Pickup" : "Drop"} ${variables.mode === "START" ? "started" : "ended"}.`);
      await refreshDashboard();
    },
    onError: (error) => {
      setPageMessage(null);
      setPageError(actionError(error, "Trip action failed."));
    },
  });

  const generateOtpMutation = useMutation({
    mutationFn: ({ employee, tripType }: OtpModalState) => transportApi.generateOtp({ assignmentId: employee.id, tripType }),
    onSuccess: async (_data, variables) => {
      setPageError(null);
      setPageMessage(`${variables.tripType === "PICKUP" ? "Pickup" : "Drop"} OTP sent to ${variables.employee.employee.name}.`);
      await refreshDashboard();
    },
    onError: (error) => {
      setPageMessage(null);
      setPageError(actionError(error, "Unable to generate OTP."));
    },
  });

  const verifyOtpMutation = useMutation({
    mutationFn: async ({ employee, tripType, code, locationText }: OtpModalState & { code: string; locationText: string }) => {
      let location: LocationPayload | undefined;
      try {
        location = await getPosition();
      } catch {
        if (!locationText.trim()) {
          throw new Error("Enter a manual location when GPS is unavailable.");
        }
        location = { locationText: locationText.trim(), timestamp: new Date().toISOString() };
      }
      return transportApi.verifyOtp({ assignmentId: employee.id, tripType, otp: code, location });
    },
    onSuccess: async (_data, variables) => {
      setPageError(null);
      setPageMessage(`${variables.tripType === "PICKUP" ? "Pickup" : "Drop"} OTP verified for ${variables.employee.employee.name}.`);
      setOtpModal(null);
      setOtp("");
      setManualLocation("");
      await refreshDashboard();
    },
    onError: (error) => {
      setPageMessage(null);
      setPageError(error instanceof Error ? error.message : "Unable to verify OTP.");
    },
  });

  const informedMutation = useMutation({
    mutationFn: ({ employee, reasonValue, commentValue }: { employee: DashboardEmployee; reasonValue: string; commentValue: string }) =>
      transportApi.employeeInformed({ assignmentId: employee.id, reason: reasonValue, comment: commentValue }),
    onSuccess: async (_data, variables) => {
      setPageError(null);
      setPageMessage(`${variables.employee.employee.name} marked called/informed.`);
      setInformedModal(null);
      setReason("");
      setComment("");
      await refreshDashboard();
    },
    onError: (error) => {
      setPageMessage(null);
      setPageError(actionError(error, "Unable to save called/informed status."));
    },
  });

  const groups = rosterQuery.data ?? [];
  const totalEmployees = useMemo(() => groups.reduce((total, group) => total + group.employees.length, 0), [groups]);

  return (
    <section className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-cargo">Driver</p>
          <h1 className="mt-1 text-2xl font-bold text-ink">Welcome, {user?.name}</h1>
        </div>
        <label className="grid gap-1 text-sm font-medium text-rail">
          Roster Date
          <input className="field min-h-12" type="date" value={rosterDate} onChange={(event) => setRosterDate(event.target.value)} />
        </label>
      </div>

      <div className="rounded-md border border-line bg-white p-5 shadow-sm">
        <Car className="text-cargo" />
        <p className="mt-4 text-sm text-steel">{formatDate(rosterDate)}</p>
        <p className="mt-1 text-xl font-bold text-ink">
          {totalEmployees > 0 ? `${totalEmployees} assigned employee${totalEmployees === 1 ? "" : "s"}` : "No assigned transport"}
        </p>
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
          <div className="rounded-md border border-line bg-white p-4 text-sm text-steel">Loading your roster...</div>
        ) : groups.length === 0 ? (
          <div className="rounded-md border border-line bg-white p-5 text-sm text-steel">No published roster assignments were found for this date.</div>
        ) : (
          groups.map((group) => (
            <article key={`${group.rosterDate}-${group.shiftId}-${group.cabId}-${group.routeId}`} className="rounded-md border border-line bg-white p-4 shadow-sm">
              <div className="border-b border-line pb-4">
                <p className="text-sm font-semibold uppercase tracking-wide text-cargo">Transport Group</p>
                <h2 className="mt-1 text-xl font-bold text-ink">{formatDate(group.rosterDate)}</h2>
                <div className="mt-3 grid gap-2 text-sm text-steel sm:grid-cols-3">
                  <p>Cab: <span className="font-semibold text-ink">{group.cab.cabNumber}</span></p>
                  <p>Route: <span className="font-semibold text-ink">{group.route.routeCode}</span></p>
                  <p>Shift: <span className="font-semibold text-ink">{group.shift.shiftName}</span></p>
                </div>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <button className="btn-primary min-h-12" onClick={() => tripMutation.mutate({ group, tripType: "PICKUP", mode: "START" })} disabled={tripMutation.isPending}>
                  <Play size={18} />
                  Start Pickup
                </button>
                <button className="btn-secondary min-h-12" onClick={() => tripMutation.mutate({ group, tripType: "PICKUP", mode: "END" })} disabled={tripMutation.isPending}>
                  <Square size={18} />
                  End Pickup
                </button>
                <button className="btn-primary min-h-12" onClick={() => tripMutation.mutate({ group, tripType: "DROP", mode: "START" })} disabled={tripMutation.isPending}>
                  <Play size={18} />
                  Start Drop
                </button>
                <button className="btn-secondary min-h-12" onClick={() => tripMutation.mutate({ group, tripType: "DROP", mode: "END" })} disabled={tripMutation.isPending}>
                  <Square size={18} />
                  End Drop
                </button>
              </div>

              <div className="mt-4 grid gap-4">
                {group.employees.map((employee, index) => (
                  <div key={employee.id} className="rounded-md border border-line p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-ink">
                          {index + 1}. {employee.employee.name}
                        </p>
                        <p className="text-xs text-steel">{employee.employee.employeeId}</p>
                      </div>
                      <span className={`rounded-full px-2 py-1 text-xs font-semibold ${badgeClass(employee.transportStatus)}`}>
                        {employee.transportStatus ?? employee.rosterStatus ?? employee.status}
                      </span>
                    </div>
                    <div className="mt-3 grid gap-2 text-sm text-steel">
                      <p><Clock3 size={15} className="mr-1 inline text-cargo" /> Pickup: <span className="font-medium text-ink">{formatDateTime(employee.pickupDateTime)}</span></p>
                      <p><MapPinned size={15} className="mr-1 inline text-cargo" /> {employee.pickupLocation}</p>
                      <p>Drop: <span className="font-medium text-ink">{formatDateTime(employee.dropDateTime)}</span></p>
                      <p>Roster: <span className="font-medium text-ink">{employee.originalRosterStatus ?? employee.rosterStatus ?? "-"}</span></p>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <span className={`rounded-full px-2 py-1 text-xs font-semibold ${badgeClass(employee.pickupOtpStatus)}`}>Pickup OTP {employee.pickupOtpStatus ?? "-"}</span>
                      <span className={`rounded-full px-2 py-1 text-xs font-semibold ${badgeClass(employee.dropOtpStatus)}`}>Drop OTP {employee.dropOtpStatus ?? "-"}</span>
                    </div>
                    {employee.exceptionReason ? <p className="mt-3 rounded-md bg-mist p-3 text-sm text-steel">{employee.exceptionReason}</p> : null}
                    <div className="mt-4 grid gap-2 sm:grid-cols-3">
                      <button className="btn-secondary min-h-11" onClick={() => generateOtpMutation.mutate({ employee, tripType: "PICKUP" })} disabled={!canUseOtp(employee, "PICKUP") || generateOtpMutation.isPending}>
                        <KeyRound size={17} />
                        Send Pickup OTP
                      </button>
                      <button className="btn-secondary min-h-11" onClick={() => generateOtpMutation.mutate({ employee, tripType: "DROP" })} disabled={!canUseOtp(employee, "DROP") || generateOtpMutation.isPending}>
                        <KeyRound size={17} />
                        Send Drop OTP
                      </button>
                      <button className="btn-secondary min-h-11" onClick={() => setOtpModal({ employee, tripType: employee.pickupOtpStatus === "VERIFIED" ? "DROP" : "PICKUP" })} disabled={employee.rosterStatus !== "P" || employee.calledInformed || verifyOtpMutation.isPending}>
                        <CheckCircle2 size={17} />
                        Verify OTP
                      </button>
                      <button className="btn-danger min-h-11 sm:col-span-3" onClick={() => setInformedModal({ employee })} disabled={employee.rosterStatus !== "P" || employee.calledInformed || employee.transportStatus === "NCNS"}>
                        <PhoneCall size={17} />
                        Employee Called / Informed
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </article>
          ))
        )}
      </div>

      {otpModal ? (
        <div className="fixed inset-0 z-50 grid place-items-end bg-ink/40 p-0 sm:place-items-center sm:p-4">
          <form
            className="w-full rounded-t-md bg-white p-5 shadow-xl sm:max-w-md sm:rounded-md"
            onSubmit={(event) => {
              event.preventDefault();
              verifyOtpMutation.mutate({ ...otpModal, code: otp, locationText: manualLocation });
            }}
          >
            <h2 className="text-lg font-bold text-ink">Verify {otpModal.tripType.toLowerCase()} OTP</h2>
            <p className="mt-1 text-sm text-steel">{otpModal.employee.employee.name}</p>
            <div className="mt-4 grid gap-3">
              <label className="grid gap-1">
                <span className="label">OTP</span>
                <input className="field min-h-14 text-lg font-semibold tracking-widest" value={otp} onChange={(event) => setOtp(event.target.value)} inputMode="numeric" autoFocus />
              </label>
              <label className="grid gap-1">
                <span className="label">Manual location if GPS is unavailable</span>
                <input className="field min-h-12" value={manualLocation} onChange={(event) => setManualLocation(event.target.value)} placeholder="Current stop or area" />
              </label>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <button type="button" className="btn-secondary min-h-12" onClick={() => setOtpModal(null)}>
                Cancel
              </button>
              <button className="btn-primary min-h-12" disabled={verifyOtpMutation.isPending || !otp.trim()}>
                Verify
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {informedModal ? (
        <div className="fixed inset-0 z-50 grid place-items-end bg-ink/40 p-0 sm:place-items-center sm:p-4">
          <form
            className="w-full rounded-t-md bg-white p-5 shadow-xl sm:max-w-md sm:rounded-md"
            onSubmit={(event) => {
              event.preventDefault();
              informedMutation.mutate({ employee: informedModal.employee, reasonValue: reason, commentValue: comment });
            }}
          >
            <h2 className="text-lg font-bold text-ink">Employee Called / Informed</h2>
            <p className="mt-1 text-sm text-steel">{informedModal.employee.employee.name}</p>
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
              <button type="button" className="btn-secondary min-h-12" onClick={() => setInformedModal(null)}>
                Cancel
              </button>
              <button className="btn-primary min-h-12" disabled={informedMutation.isPending || !reason.trim()}>
                Save
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </section>
  );
};
