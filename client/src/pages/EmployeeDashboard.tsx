import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, CalendarDays, CheckCircle2, Car, Eye, IdCard, LoaderCircle, UserRound, Clock3, RefreshCw, Route, X, QrCode, EyeOff } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { ApiClientError } from "../api/client";
import { useAuth } from "../features/auth/AuthProvider";
import { rostersApi } from "../features/rosters/rostersApi";
import { employeesApi } from "../features/employees/employeesApi";
import { transportApi, type QrStage, type TransportRequestType } from "../features/transport/transportApi";
import type { DashboardEmployee, EmployeeDashboardGroup } from "../types/api";
import { formatDate, formatDateTime, formatRange } from "../utils/format";

const todayKey = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};

const requestLabel = (requestType: TransportRequestType) =>
  requestType === "CAB_REASSIGNMENT" ? "Reassign Cab" : "Cancel";

const requestTitle = (requestType: TransportRequestType) =>
  requestType === "CAB_REASSIGNMENT" ? "Cab Reassign Request" : "Cancel Request";

const rosterLabel = (value?: string | null, imported?: boolean) => (imported ? value ?? "-" : "-");

const parseLocalDate = (value: string) => {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
};

const toDateKey = (value: Date) => `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;

const normalizeDateKey = (value: string | Date) => {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value;
  }
  return toDateKey(typeof value === "string" ? new Date(value) : value);
};

const getWeekDates = (value: string) => {
  const date = parseLocalDate(value);
  return Array.from({ length: 7 }, (_, index) => {
    const current = new Date(date);
    current.setDate(date.getDate() + index);
    return current;
  });
};

const rosterClass = (value?: string | null) => {
  switch (value) {
    case "P":
      return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200";
    case "WO":
    case "L":
    case "UL":
    case "LWP":
    case "BL":
    case "H":
    case "LWD":
    case "HD":
    case "OT":
    case "FWO":
    case "EXIT":
    case "SELF":
    case "DID_NOT_BOARD":
    case "CAB_MOVED":
    case "NO_CHANGE":
      return "bg-amber-50 text-amber-700 ring-1 ring-amber-200";
    case "NCNS":
      return "bg-red-50 text-red-700 ring-1 ring-red-200";
    default:
      return "bg-slate-100 text-slate-600 ring-1 ring-slate-200";
  }
};

const requestClass = (value?: string | null) => {
  switch (value) {
    case "PENDING":
      return "bg-blue-50 text-blue-700 ring-1 ring-blue-200";
    case "APPROVED":
      return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200";
    case "REJECTED":
      return "bg-red-50 text-red-700 ring-1 ring-red-200";
    case "ARRANGED":
      return "bg-amber-50 text-amber-700 ring-1 ring-amber-200";
    default:
      return "bg-slate-100 text-slate-600 ring-1 ring-slate-200";
  }
};

const actionError = (error: unknown, fallback: string) => (error instanceof ApiClientError ? error.message : fallback);

type WeeklyEmployeeRow = DashboardEmployee & {
  rosterDate: string | Date;
  driver?: EmployeeDashboardGroup["driver"];
  cab?: EmployeeDashboardGroup["cab"];
  route?: EmployeeDashboardGroup["route"];
  shift?: EmployeeDashboardGroup["shift"];
  transportRequestId?: string;
  transportRequestType?: TransportRequestType;
  transportRequestStatus?: string;
  transportRequestReason?: string;
  transportRequestComment?: string;
  transportRequestReviewComment?: string;
  transportRequestReviewedAt?: string;
};

const QR_STAGES: Array<{ stage: QrStage; label: string; time: (row: WeeklyEmployeeRow) => string | undefined; location: (row: WeeklyEmployeeRow) => string }> = [
  { stage: "START_PICKUP", label: "Start Pickup", time: (row) => row.pickupDateTime, location: (row) => row.pickupLocation },
  { stage: "END_PICKUP", label: "End Pickup", time: (row) => row.dropDateTime, location: (row) => row.dropLocation },
  { stage: "START_DROP", label: "Start Drop", time: (row) => row.startDropDateTime, location: (row) => row.dropLocation },
  { stage: "END_DROP", label: "End Drop", time: (row) => row.endDropDateTime, location: (row) => row.pickupLocation },
];

const getEmployeeQrLocation = () => new Promise<{ latitude: number; longitude: number; accuracy?: number }>((resolve, reject) => {
  if (!navigator.geolocation) {
    reject(new Error("This browser cannot provide your device location. Allow location access or use a supported browser."));
    return;
  }
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => resolve({ latitude: coords.latitude, longitude: coords.longitude, accuracy: coords.accuracy }),
    (error) => reject(new Error(error.code === error.PERMISSION_DENIED ? "Allow location access on your device to show this QR." : "Could not get your device location. Check location services and try again.")),
    { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 },
  );
});

const EmployeeQrActions = ({ row }: { row: WeeklyEmployeeRow }) => {
  const [now, setNow] = useState(Date.now());
  const [activeStage, setActiveStage] = useState<QrStage | null>(null);
  const [qrImage, setQrImage] = useState("");
  const [expiresAt, setExpiresAt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [deviceLocationName, setDeviceLocationName] = useState("");

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    const timer = window.setInterval(() => setSecondsLeft(Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000))), 250);
    return () => window.clearInterval(timer);
  }, [expiresAt]);

  const canOpen = (stage: QrStage) => {
    const rowWithLocations = row as DashboardEmployee & { endPickupLocation?: { timestamp?: string }; endDropLocation?: { timestamp?: string } };
    const closed = (value?: { timestamp?: string; locationText?: string }) => Boolean(value?.timestamp || value?.locationText === "NA");
    const expired = (candidate: QrStage) => {
      const scheduled = QR_STAGES.find((item) => item.stage === candidate)?.time(row);
      return Boolean(scheduled && now > new Date(scheduled).getTime() + 20 * 60_000);
    };
    const done = (candidate: QrStage, value?: { timestamp?: string; locationText?: string }) => closed(value) || expired(candidate);
    if (!row.rosterStatusImported || row.calledInformed || row.transportStatus === "NCNS") return false;
    if (stage === "START_PICKUP" && done("START_PICKUP", row.startPickupLocation)) return false;
    if (stage === "END_PICKUP" && (!done("START_PICKUP", row.startPickupLocation) || done("END_PICKUP", rowWithLocations.endPickupLocation))) return false;
    if (stage === "START_DROP" && (!done("END_PICKUP", rowWithLocations.endPickupLocation) || done("START_DROP", row.startDropLocation))) return false;
    if (stage === "END_DROP" && (!done("START_DROP", row.startDropLocation) || done("END_DROP", rowWithLocations.endDropLocation))) return false;
    const scheduled = QR_STAGES.find((item) => item.stage === stage)?.time(row);
    return Boolean(scheduled && Math.abs(now - new Date(scheduled).getTime()) <= 20 * 60_000);
  };

  const reveal = async (stage: QrStage) => {
    setActiveStage(stage);
    setBusy(true);
    setError("");
    setQrImage("");
    try {
      const location = await getEmployeeQrLocation();
      const response = await transportApi.createEmployeeQr({ assignmentId: row.id, stage, location });
      const data = response.qr;
      const image = await QRCode.toDataURL(data.token, { width: 320, margin: 3, errorCorrectionLevel: "M" });
      setQrImage(image);
      setDeviceLocationName(data.employeeLocation.address || data.employeeLocation.locationText || `${data.employeeLocation.latitude?.toFixed(5)}, ${data.employeeLocation.longitude?.toFixed(5)}`);
      setExpiresAt(new Date(data.expiresAt).getTime());
      setSecondsLeft(Math.max(0, Math.ceil((new Date(data.expiresAt).getTime() - Date.now()) / 1000)));
    } catch (caught) {
      setError(actionError(caught, "Unable to open this QR code."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="mt-3 rounded-lg border border-blue-100 bg-white p-2.5">
        <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-slate-600">Trip QR codes · open within 20 minutes of scheduled time</p>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {QR_STAGES.map(({ stage, label }) => {
            const enabled = canOpen(stage);

            // When this stage is currently openable, render the "Setup Code" card style
            if (enabled) {
              return (
                <div
                  key={stage}
                  className="col-span-2 rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden sm:col-span-4 md:max-w-[280px]"
                >
                  <div className="border-b border-slate-100 px-4 py-2 text-center">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                      Setup Code · {label}
                    </p>
                  </div>
                  <div className="relative flex flex-col items-center justify-center p-4">
                    <div className="relative flex h-40 w-40 items-center justify-center rounded-lg border-2 border-dashed border-slate-200 bg-slate-50 overflow-hidden">
                      <QrCode size={100} className="text-slate-300 blur-[2px] opacity-60" />
                      <div className="absolute inset-0 flex items-center justify-center bg-white/20 backdrop-blur-[1px]">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-slate-100">
                          <EyeOff size={20} className="text-slate-800" />
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void reveal(stage)}
                      disabled={busy}
                      className="mt-4 w-full rounded-full bg-blue-600 px-4 py-2 text-sm font-bold text-white shadow-md shadow-blue-500/25 transition hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {busy && activeStage === stage ? <LoaderCircle size={16} className="animate-spin inline" /> : "Show QR"}
                    </button>
                  </div>
                </div>
              );
            }

            // Otherwise, render the normal disabled button
            return (
              <button
                key={stage}
                type="button"
                disabled
                className="inline-flex min-h-9 items-center justify-center gap-1 rounded-md border border-blue-200 px-2 text-[10px] font-bold text-blue-800 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-40"
                title="This QR is outside its scheduled window or an earlier trip stage is incomplete."
              >
                <Eye size={13} />
                {label}
              </button>
            );
          })}
        </div>
        {error ? <p className="mt-2 text-xs font-semibold text-red-600">{error}</p> : null}
      </div>

      {activeStage ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" onClick={() => setActiveStage(null)}>
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 text-center shadow-2xl" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                {QR_STAGES.find((item) => item.stage === activeStage)?.label}
              </h2>
              <button type="button" className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100" onClick={() => setActiveStage(null)} aria-label="Close QR">
                <X size={19} />
              </button>
            </div>
            <p className="mt-1 text-xs font-medium text-slate-500">
              {formatDateTime(QR_STAGES.find((item) => item.stage === activeStage)?.time(row) ?? "")} · {QR_STAGES.find((item) => item.stage === activeStage)?.location(row)}
            </p>

            {busy && !qrImage ? (
              <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4">
                <div className="border-b border-slate-100 pb-2 text-center">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Setup Code</p>
                </div>
                <div className="relative mt-4 flex h-48 w-48 mx-auto items-center justify-center rounded-lg border-2 border-dashed border-slate-200 bg-slate-50 overflow-hidden">
                  <QrCode size={120} className="text-slate-300 blur-[2px] opacity-60" />
                  <div className="absolute inset-0 flex items-center justify-center bg-white/20 backdrop-blur-[1px]">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-slate-100">
                      <LoaderCircle size={24} className="text-blue-600 animate-spin" />
                    </div>
                  </div>
                </div>
                <button disabled className="mt-4 w-full rounded-full bg-blue-600 px-4 py-2 text-sm font-bold text-white opacity-50 cursor-not-allowed">
                  Show QR
                </button>
              </div>
            ) : error ? (
              <div className="mt-8 rounded-lg bg-red-50 p-4 text-sm font-semibold text-red-600">
                {error}
              </div>
            ) : secondsLeft > 0 ? (
              <>
                <img className="mx-auto mt-3 h-72 w-72" src={qrImage} alt={`${activeStage.replaceAll("_", " ")} QR code`} />
                <p className="font-bold text-blue-700">Expires in {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")}</p>
                <p className="mt-1 text-xs text-slate-600">Location captured from your device: <span className="font-semibold">{deviceLocationName}</span></p>
                <p className="mt-1 text-xs text-slate-500">Show this to your assigned driver to verify this stage. Your device location is saved with the scan.</p>
              </>
            ) : (
              <p className="mt-8 rounded-lg bg-amber-50 p-4 text-sm font-semibold text-amber-800">
                This QR has expired. Close and open a new one when you are within the scheduled window.
              </p>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
};

export const EmployeeDashboard = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [rosterDate, setRosterDate] = useState(todayKey());
  const [requestTarget, setRequestTarget] = useState<{ employee: DashboardEmployee; requestType: TransportRequestType } | null>(null);
  const [reason, setReason] = useState("");
  const [pageError, setPageError] = useState<string | null>(null);
  const [pageMessage, setPageMessage] = useState<string | null>(null);

  const rosterQuery = useQuery({
    queryKey: ["employee-dashboard", rosterDate],
    queryFn: () => rostersApi.employeeDashboard(rosterDate),
  });
  const profileQuery = useQuery({
    queryKey: ["my-employee-profile"],
    queryFn: employeesApi.myProfile,
  });
  const profile = profileQuery.data?.employee;

  const requestMutation = useMutation({
    mutationFn: ({ employee, requestType, reasonValue }: { employee: DashboardEmployee; requestType: TransportRequestType; reasonValue: string }) =>
      transportApi.createRequest({ assignmentId: employee.id, requestType, reason: reasonValue }),
    onSuccess: async (_data, variables) => {
      setPageError(null);
      setPageMessage(`${requestLabel(variables.requestType)} submitted.`);
      setRequestTarget(null);
      setReason("");
      await queryClient.invalidateQueries({ queryKey: ["employee-dashboard"] });
    },
    onError: (error) => {
      setPageMessage(null);
      setPageError(actionError(error, "Unable to submit request."));
    },
  });

  const groups = rosterQuery.data ?? [];
  const weekDates = useMemo(() => getWeekDates(rosterDate), [rosterDate]);

  const publishedDateKeys = useMemo(() => {
    return new Set(groups.map((group) => normalizeDateKey(group.rosterDate)));
  }, [groups]);

  const weeklyRows = useMemo<WeeklyEmployeeRow[]>(() => {
    const rows = groups.flatMap((group) =>
      group.employees.map((employee) => ({
        ...employee,
        rosterDate: group.rosterDate,
        driver: group.driver,
        cab: group.cab,
        route: group.route,
        shift: group.shift,
      })),
    );
    const rowByDate = new Map(rows.map((row) => [normalizeDateKey(row.rosterDate), row] as const));

    return weekDates
      .map((date) => toDateKey(date))
      .filter((dateKey) => publishedDateKeys.has(dateKey))
      .map((dateKey) => {
        const row = rowByDate.get(dateKey);
        const date = parseLocalDate(dateKey);
        return (
          row ?? {
            id: `empty-${dateKey}`,
            rosterDate: date,
            employee: { id: "", name: "No Assignment", accountType: "employee", isActive: true },
            pickupLocation: "-",
            pickupDateTime: date.toISOString(),
            dropLocation: "-",
            dropDateTime: date.toISOString(),
            status: "ASSIGNED",
            rosterStatus: undefined,
            transportStatus: undefined,
            transportRequestStatus: undefined,
          }
        );
      });
  }, [groups, weekDates, publishedDateKeys]);

  const summary = {
    assignedDays: weeklyRows.filter((row) => row.employee.id).length,
    presentDays: weeklyRows.filter((row) => row.rosterStatus === "P").length,
    offDays: weeklyRows.filter((row) => row.employee.id && row.rosterStatus && row.rosterStatus !== "P").length,
    pendingRequests: weeklyRows.filter((row) => row.transportRequestStatus === "PENDING").length,
  };

  const publishedDates = useMemo(() => {
    return weekDates
      .map((date) => toDateKey(date))
      .filter((dateKey) => publishedDateKeys.has(dateKey))
      .map((dateKey) => parseLocalDate(dateKey));
  }, [weekDates, publishedDateKeys]);

  const weekStart = publishedDates[0] ?? parseLocalDate(rosterDate);
  const weekEnd = publishedDates[publishedDates.length - 1] ?? parseLocalDate(rosterDate);

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5 px-4 py-6 sm:space-y-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="relative overflow-hidden rounded-2xl border border-blue-200/70 bg-gradient-to-br from-white via-blue-50/40 to-blue-50 px-5 py-6 shadow-sm sm:px-8 sm:py-7">
        <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-blue-200/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-10 h-40 w-40 rounded-full bg-sky-200/30 blur-3xl" />

        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-600/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-blue-700 ring-1 ring-inset ring-blue-600/20 sm:text-[11px]">
              Employee
            </span>
            <h1 className="mt-2 break-words text-2xl font-bold tracking-tight text-blue-950 sm:text-3xl">
              Welcome, {user?.name}
            </h1>
            <p className="mt-1.5 text-xs font-medium text-blue-800/90 sm:text-sm">
              Your weekly roster from {formatRange(weekStart, weekEnd)}
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end">
            <label className="grid gap-1 text-xs font-semibold text-blue-900 sm:text-sm">
              Week Date
              <input
                className="field h-10 w-full min-w-[170px] text-xs font-medium sm:text-sm"
                type="date"
                value={rosterDate}
                onChange={(event) => setRosterDate(event.target.value)}
              />
            </label>
            <button
              type="button"
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-xs font-bold text-white shadow-md shadow-blue-500/25 transition hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-500/30 disabled:opacity-60 sm:w-auto sm:text-sm"
              onClick={() => void rosterQuery.refetch()}
              disabled={rosterQuery.isFetching}
              aria-label="Refresh roster"
            >
              <RefreshCw size={15} className={rosterQuery.isFetching ? "animate-spin" : undefined} />
              Refresh
            </button>
          </div>
        </div>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4">
          <h2 className="text-lg font-bold text-slate-900">Employee Details</h2>
          <p className="mt-1 text-sm text-slate-500">Your profile information</p>
        </div>
        {profileQuery.isLoading ? <p className="text-sm text-slate-500">Loading profile...</p> : profile ? (
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ["Employee ID", profile.empId], ["Username", profile.username], ["Email", profile.personalEmailId],
              ["Phone", profile.contactNumber], ["Department", profile.department],
              ["Office", profile.officeLocation], ["Transport office", profile.transportOffice], ["Pickup location", profile.pickupLocation],
              ["Current address", profile.currentAddress], ["Permanent address", profile.permanentAddress],
            ].filter(([, value]) => value !== undefined && value !== "").map(([label, value]) => (
              <div key={String(label)} className="min-w-0">
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
                <dd className="mt-1 break-words text-sm font-medium text-slate-900">{value}</dd>
              </div>
            ))}
          </dl>
        ) : <p className="text-sm text-slate-500">Profile details are unavailable.</p>}
      </section>

      <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        <div className="group relative overflow-hidden rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md sm:p-5">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-blue-50/0 to-blue-50/60 opacity-0 transition-opacity group-hover:opacity-100" />
          <div className="relative flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-sm shadow-blue-500/25">
              <UserRound size={15} />
            </span>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 sm:text-sm">Profile</p>
          </div>
          <p className="relative mt-3 break-all text-sm font-bold text-slate-900 sm:text-base">{user?.email}</p>
        </div>

        <div className="group relative overflow-hidden rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md sm:p-5">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-blue-50/0 to-blue-50/60 opacity-0 transition-opacity group-hover:opacity-100" />
          <div className="relative flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-sm shadow-emerald-500/25">
              <CalendarDays size={15} />
            </span>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 sm:text-sm">Assigned Days</p>
          </div>
          <p className="relative mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{summary.assignedDays}</p>
        </div>

        <div className="group relative overflow-hidden rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md sm:p-5">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-blue-50/0 to-blue-50/60 opacity-0 transition-opacity group-hover:opacity-100" />
          <div className="relative flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-amber-500 to-amber-600 text-white shadow-sm shadow-amber-500/25">
              <IdCard size={15} />
            </span>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 sm:text-sm">Pending Requests</p>
          </div>
          <p className="relative mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{summary.pendingRequests}</p>
        </div>

        <div className="group relative overflow-hidden rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md sm:p-5">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-blue-50/0 to-blue-50/60 opacity-0 transition-opacity group-hover:opacity-100" />
          <div className="relative flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-sm shadow-blue-500/25">
              <Clock3 size={15} />
            </span>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 sm:text-sm">Selected Week</p>
          </div>
          <p className="relative mt-3 text-sm font-bold text-slate-900 sm:text-base">{formatDate(rosterDate)}</p>
        </div>
      </div>

      {pageError ? (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          <span className="break-words">{pageError}</span>
        </div>
      ) : null}
      {pageMessage ? (
        <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
          <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
          <span className="break-words">{pageMessage}</span>
        </div>
      ) : null}

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900 sm:text-base">Weekly Roster Status</p>
            <p className="mt-0.5 text-xs font-medium text-slate-500 sm:text-sm">Status is shown date-wise for your account.</p>
          </div>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-sm shadow-blue-500/25">
            <Route size={17} />
          </span>
        </div>

        {rosterQuery.isLoading ? (
          <div className="m-4 flex items-center gap-2 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm font-medium text-slate-600 sm:m-6">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600" />
            Loading your roster...
          </div>
        ) : weeklyRows.length === 0 ? (
          <div className="m-4 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm font-medium text-slate-600 sm:m-6">
            No roster published for this week.
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[900px] text-left text-[11px] font-medium sm:text-xs">
                <thead className="border-b border-slate-200 bg-gradient-to-r from-blue-50 to-slate-50 text-[9px] font-bold uppercase tracking-wider text-blue-800 sm:text-[10px]">
                  <tr>
                    <th className="px-3 py-3 sm:px-5">Date</th>
                    <th className="px-3 py-3 sm:px-5">Transport</th>
                    <th className="px-3 py-3 sm:px-5">Roster Status</th>
                    <th className="px-3 py-3 sm:px-5">Request Status</th>
                    <th className="px-3 py-3 sm:px-5">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {weeklyRows.map((row) => {
                    const requestType = row.rosterStatus === "P" ? "PICKUP_DISCONTINUATION" : "CAB_REASSIGNMENT";
                    const canRequest = Boolean(row.employee.id) && !row.transportRequestStatus;
                    return (
                      <tr key={row.id} className="transition-colors hover:bg-blue-50/50">
                        <td className="px-3 py-3 sm:px-5 sm:py-4">
                          <p className="font-semibold text-slate-900">{formatDate(row.rosterDate)}</p>
                          <p className="text-[10px] font-medium text-slate-500 sm:text-[11px]">{row.employee.id ? row.employee.name : "No assignment"}</p>
                        </td>
                        <td className="px-3 py-3 sm:px-5 sm:py-4">
                          {row.employee.id ? (
                            <div className="flex items-start gap-2.5">
                              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-blue-50 text-blue-600">
                                <Car size={14} />
                              </span>
                              <div className="min-w-0 space-y-0.5">
                                <p className="font-semibold text-slate-900">{row.driver?.name ?? "-"}</p>
                                <p className="text-[10px] font-medium text-slate-500 sm:text-[11px]">
                                  {row.cab?.cabNumber ?? "-"} · {row.route?.routeCode ?? "-"} · {row.shift?.shiftName ?? "-"}
                                </p>
                                <p className="text-[10px] font-medium text-slate-500 sm:text-[11px]">Pickup: {formatDateTime(row.pickupDateTime)}</p>
                                <p className="text-[10px] font-medium text-slate-500 sm:text-[11px]">Drop: {row.dropLocation || "-"} · {formatDateTime(row.dropDateTime)}</p>
                                {row.driver?.phone ? (
                                  <a className="inline-flex text-[10px] font-semibold text-blue-700 hover:underline sm:text-[11px]" href={`tel:${row.driver.phone.replace(/[^+\d]/g, "")}`}>
                                    Driver phone: {row.driver.phone}
                                  </a>
                                ) : <p className="text-[10px] font-medium text-slate-400 sm:text-[11px]">Driver phone unavailable</p>}
                              </div>
                            </div>
                          ) : (
                            <p className="font-medium text-slate-400">No assignment</p>
                          )}
                          {row.employee.id ? <EmployeeQrActions row={row} /> : null}
                        </td>
                        <td className="px-3 py-3 sm:px-5 sm:py-4">
                          <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold sm:text-xs ${rosterClass(row.rosterStatusImported ? row.rosterStatus : undefined)}`}>
                            <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
                            {rosterLabel(row.rosterStatus, row.rosterStatusImported)}
                          </span>
                        </td>
                        <td className="px-3 py-3 sm:px-5 sm:py-4">
                          {row.transportRequestStatus ? (
                            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold sm:text-xs ${requestClass(row.transportRequestStatus)}`}>
                              {row.transportRequestType ? requestLabel(row.transportRequestType) : "Request"} · {row.transportRequestStatus}
                            </span>
                          ) : (
                            <span className="text-[10px] font-medium text-slate-400 sm:text-[11px]">No request</span>
                          )}
                        </td>
                        <td className="px-3 py-3 sm:px-5 sm:py-4">
                          {row.employee.id ? (
                            <button
                              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-300 bg-white px-2.5 py-1.5 text-[10px] font-bold text-blue-700 shadow-sm transition hover:border-blue-400 hover:bg-blue-50 disabled:opacity-60 sm:gap-2 sm:px-3 sm:py-2 sm:text-xs"
                              disabled={!canRequest || requestMutation.isPending}
                              onClick={() => setRequestTarget({ employee: row, requestType })}
                            >
                              <Car size={13} />
                              {requestType === "CAB_REASSIGNMENT" ? "Reassign Cab" : "Cancel"}
                            </button>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="space-y-3 p-4 md:hidden">
              {weeklyRows.map((row) => {
                const requestType = row.rosterStatus === "P" ? "PICKUP_DISCONTINUATION" : "CAB_REASSIGNMENT";
                const canRequest = Boolean(row.employee.id) && !row.transportRequestStatus;
                return (
                  <div
                    key={row.id}
                    className="relative overflow-hidden rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm"
                  >
                    <div className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-blue-500 to-blue-600" />

                    <div className="pl-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900">{formatDate(row.rosterDate)}</p>
                          <p className="mt-0.5 text-[11px] font-medium text-slate-500">{row.employee.id ? row.employee.name : "No assignment"}</p>
                        </div>
                        <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${rosterClass(row.rosterStatusImported ? row.rosterStatus : undefined)}`}>
                          {rosterLabel(row.rosterStatus, row.rosterStatusImported)}
                        </span>
                      </div>

                      {row.employee.id ? (
                        <div className="mt-3 flex items-start gap-2.5 rounded-lg bg-slate-50 p-2.5">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-blue-100 text-blue-600">
                            <Car size={14} />
                          </span>
                          <div className="min-w-0 space-y-0.5 text-[11px]">
                            <p className="font-semibold text-slate-900">{row.driver?.name ?? "-"}</p>
                            <p className="text-slate-500">
                              {row.cab?.cabNumber ?? "-"} · {row.route?.routeCode ?? "-"} · {row.shift?.shiftName ?? "-"}
                            </p>
                            <p className="text-slate-500">Pickup: {formatDateTime(row.pickupDateTime)}</p>
                            <p className="text-slate-500">Drop: {row.dropLocation || "-"} · {formatDateTime(row.dropDateTime)}</p>
                            {row.driver?.phone ? (
                              <a className="inline-flex font-semibold text-blue-700 hover:underline" href={`tel:${row.driver.phone.replace(/[^+\d]/g, "")}`}>
                                Driver phone: {row.driver.phone}
                              </a>
                            ) : <p className="text-slate-400">Driver phone unavailable</p>}
                          </div>
                        </div>
                      ) : (
                        <p className="mt-2 text-xs font-medium text-slate-400">No assignment</p>
                      )}

                      {row.employee.id ? <EmployeeQrActions row={row} /> : null}

                      {row.transportRequestStatus ? (
                        <span className={`mt-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${requestClass(row.transportRequestStatus)}`}>
                          {row.transportRequestType ? requestLabel(row.transportRequestType) : "Request"} · {row.transportRequestStatus}
                        </span>
                      ) : null}

                      {row.employee.id ? (
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-300 bg-white px-3 py-2 text-xs font-bold text-blue-700 shadow-sm transition hover:border-blue-400 hover:bg-blue-50 disabled:opacity-60"
                            disabled={!canRequest || requestMutation.isPending}
                            onClick={() => setRequestTarget({ employee: row, requestType })}
                          >
                            <Car size={14} />
                            {requestType === "CAB_REASSIGNMENT" ? "Reassign Cab" : "Cancel"}
                          </button>
                        </div>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {requestTarget ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="employee-request-title"
          onClick={() => setRequestTarget(null)}
        >
          <form
            className="w-full overflow-hidden rounded-t-2xl bg-white shadow-2xl shadow-slate-900/20 sm:max-w-md sm:rounded-2xl"
            onClick={(event) => event.stopPropagation()}
            onSubmit={(event) => {
              event.preventDefault();
              requestMutation.mutate({
                employee: requestTarget.employee,
                requestType: requestTarget.requestType,
                reasonValue: reason,
              });
            }}
          >
            <div className="relative overflow-hidden bg-gradient-to-br from-blue-600 to-blue-700 px-5 py-4 text-white">
              <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-white/10 blur-2xl" />
              <div className="relative flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 id="employee-request-title" className="text-base font-bold tracking-tight sm:text-lg">
                    {requestTitle(requestTarget.requestType)}
                  </h2>
                  <p className="mt-1 text-[11px] font-medium text-blue-100 sm:text-xs">
                    {formatDateTime(requestTarget.employee.pickupDateTime)}
                  </p>
                </div>
                <button
                  type="button"
                  className="shrink-0 rounded-lg border border-white/20 bg-white/10 p-1.5 text-white transition hover:bg-white/20"
                  onClick={() => setRequestTarget(null)}
                  aria-label="Close"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div className="p-5">
              <label className="grid gap-1.5">
                <span className="text-sm font-semibold text-slate-900">Reason</span>
                <textarea
                  className="min-h-24 w-full resize-y rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15"
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  autoFocus
                  rows={3}
                  placeholder="Describe the reason for your request..."
                />
              </label>

              <div className="mt-5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                  onClick={() => setRequestTarget(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex min-h-11 items-center justify-center rounded-lg bg-blue-600 px-4 text-sm font-bold text-white shadow-md shadow-blue-500/25 transition hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-500/30 disabled:opacity-60"
                  disabled={requestMutation.isPending || !reason.trim()}
                >
                  {requestMutation.isPending ? "Submitting..." : "Submit"}
                </button>
              </div>
            </div>
          </form>
        </div>
      ) : null}
    </section>
  );
};