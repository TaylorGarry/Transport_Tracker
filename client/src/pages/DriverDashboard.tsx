import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  BusFront,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  MapPin,
  MapPinned,
  Navigation,
  PhoneCall,
  Play,
  Route,
  Square,
  Sun,
  UserRound,
  UsersRound,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { BrowserQRCodeReader, type IScannerControls } from "@zxing/browser";
import { ApiClientError } from "../api/client";
import { useAuth } from "../features/auth/AuthProvider";

const configuredGpsInterval = Number(import.meta.env.VITE_GPS_COLLECTION_INTERVAL_MS ?? 5000);
const GPS_COLLECTION_INTERVAL_MS = Number.isFinite(configuredGpsInterval) && configuredGpsInterval > 0 ? configuredGpsInterval : 5000;
import { rostersApi } from "../features/rosters/rostersApi";
import {
  transportApi,
  type TripType,
} from "../features/transport/transportApi";
import type { DashboardEmployee, DriverDashboardGroup } from "../types/api";
import { formatDate, formatDateTime } from "../utils/format";
import { getShiftDateKey } from "../utils/shiftDate";

/* =========================================================
   HELPERS (UNCHANGED LOGIC)
========================================================= */

const rosterDateKey = (value: string | Date) => {
  const date = value instanceof Date ? value : new Date(value);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const actionError = (error: unknown, fallback: string) =>
  error instanceof ApiClientError ? error.message : fallback;

const getDriverScanLocation = () => new Promise<{ latitude: number; longitude: number; accuracy?: number }>((resolve, reject) => {
  if (!navigator.geolocation) {
    reject(new Error("This browser cannot provide the driver's device location."));
    return;
  }
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => resolve({ latitude: coords.latitude, longitude: coords.longitude, accuracy: coords.accuracy }),
    (error) => reject(new Error(error.code === error.PERMISSION_DENIED ? "Allow location access on the driver's device to record the QR scan." : "Could not get the driver's device location. Check location services and try again.")),
    { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 },
  );
});

const badgeClass = (status?: string) => {
  if (status === "P" || status === "COMPLETED" || status === "VERIFIED")
    return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200";
  if (status === "NCNS" || status === "FAILED")
    return "bg-red-50 text-red-700 ring-1 ring-red-200";
  if (status === "L" || status === "WO" || status === "NOT_REQUIRED")
    return "bg-slate-100 text-slate-700 ring-1 ring-slate-200";
  return "bg-blue-100 text-blue-800 ring-1 ring-blue-200";
};

const requestOutcome = (employee: DashboardEmployee) => {
  const requestType = employee.transportRequestType;
  const requestStatus = employee.transportRequestStatus;
  const exceptionNote = employee.exceptionReason?.toLowerCase() ?? "";

  const isApproved = requestStatus === "APPROVED";
  if (!isApproved) return null;

  if (employee.transportStatus === "CAB_ARRANGED" || requestType === "CAB_REASSIGNMENT") {
    return { label: "Reassign Cab", className: "bg-amber-100 text-amber-800 ring-1 ring-amber-200" };
  }

  if (requestType === "PICKUP_DISCONTINUATION" || exceptionNote.includes("pickup discontinuation")) {
    return { label: "No Pickup", className: "bg-red-50 text-red-700 ring-1 ring-red-200" };
  }

  if (exceptionNote.includes("reassign")) {
    return { label: "Reassign Cab", className: "bg-amber-100 text-amber-800 ring-1 ring-amber-200" };
  }

  return { label: "Request Approved", className: "bg-blue-100 text-blue-800 ring-1 ring-blue-200" };
};

interface InformedModalState {
  employee: DashboardEmployee;
}

const tripPayload = (group: DriverDashboardGroup, tripType: TripType) => ({
  rosterDate: rosterDateKey(group.rosterDate),
  shiftId: group.shiftId,
  cabId: group.cabId,
  routeId: group.routeId,
  tripType,
});

const stageClosed = (location?: { timestamp?: string; locationText?: string }) =>
  Boolean(location?.timestamp || location?.locationText === "NA");

const canScanEmployeeQr = (
  employee: DashboardEmployee,
  group: DriverDashboardGroup & { pickupTripStatus?: string; dropTripStatus?: string },
) => {
  const endPickup = employee.endPickupLocation;
  const endDrop = employee.endDropLocation;
  const pickupStarted = stageClosed(employee.startPickupLocation);
  const pickupEnded = stageClosed(endPickup);
  const dropStarted = stageClosed(employee.startDropLocation);
  const dropEnded = stageClosed(endDrop);
  return (
    (group.pickupTripStatus === "IN_PROGRESS" && !pickupStarted) ||
    (group.pickupTripStatus === "COMPLETED" && pickupStarted && !pickupEnded) ||
    (group.dropTripStatus === "IN_PROGRESS" && pickupEnded && !dropStarted) ||
    (group.dropTripStatus === "COMPLETED" && dropStarted && !dropEnded)
  );
};

const DriverQrCamera = ({ onScan, onError, onReady }: { onScan: (token: string) => void; onError: (message: string) => void; onReady: () => void }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const callbacks = useRef({ onScan, onError, onReady });
  callbacks.current = { onScan, onError, onReady };
  useEffect(() => {
    let active = true;
    let controls: IScannerControls | undefined;
    const reader = new BrowserQRCodeReader(undefined, { delayBetweenScanAttempts: 60, delayBetweenScanSuccess: 400 });
    if (!navigator.mediaDevices?.getUserMedia) {
      callbacks.current.onError("Camera scanning requires a secure connection (HTTPS) and browser camera support.");
      return;
    }
    void reader.decodeFromConstraints(
      { audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } } },
      videoRef.current!,
      (result, _error, nextControls) => {
        controls = nextControls;
        if (result && active) {
          active = false;
          nextControls.stop();
          callbacks.current.onScan(result.getText());
        }
      },
    ).then((startedControls) => {
      controls = startedControls;
      const track = videoRef.current?.srcObject instanceof MediaStream
        ? videoRef.current.srcObject.getVideoTracks()[0]
        : undefined;
      try {
        const focusModes = (track?.getCapabilities() as MediaTrackCapabilities & { focusMode?: string[] } | undefined)?.focusMode;
        if (track && focusModes?.includes("continuous")) {
          void track.applyConstraints({ advanced: [{ focusMode: "continuous" } as MediaTrackConstraintSet] }).catch(() => undefined);
        }
      } catch {
        // Continuous autofocus is optional and unsupported by some browsers.
      }
      if (active) callbacks.current.onReady();
    }).catch((error: unknown) => {
      if (active) callbacks.current.onError(error instanceof Error ? error.message : "Unable to access the camera.");
    });
    return () => {
      active = false;
      controls?.stop();
    };
  }, []);
  return <video ref={videoRef} className="aspect-video w-full rounded-xl bg-slate-950 object-cover" autoPlay muted playsInline />;
};

/* =========================================================
   COMPONENT
========================================================= */

export const DriverDashboard = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [rosterDate, setRosterDate] = useState(getShiftDateKey());
  const [pageError, setPageError] = useState<string | null>(null);
  const [pageMessage, setPageMessage] = useState<string | null>(null);
  const [scanOpen, setScanOpen] = useState(false);
  const [scanError, setScanError] = useState("");
  const [scanCameraReady, setScanCameraReady] = useState(false);
  const [scanLocationPending, setScanLocationPending] = useState(false);
  const scanLocationRef = useRef<{ location: { latitude: number; longitude: number; accuracy?: number }; capturedAt: number } | null>(null);
  const scanLocationRequestRef = useRef<Promise<{ latitude: number; longitude: number; accuracy?: number }> | null>(null);
  const [informedModal, setInformedModal] = useState<InformedModalState | null>(null);
  const [reason, setReason] = useState("");
  const [comment, setComment] = useState("");

  const rosterQuery = useQuery({
    queryKey: ["driver-dashboard", rosterDate],
    queryFn: () => rostersApi.driverDashboard(rosterDate),
    refetchInterval: 10000,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
    staleTime: 0,
  });

  useEffect(() => {
    const activeGroups = (rosterQuery.data ?? []).flatMap((group) => {
      const value = group as DriverDashboardGroup & { pickupTripStatus?: string; dropTripStatus?: string };
      const pickupActive = value.pickupTripStatus === "IN_PROGRESS" || group.employees.some((employee) => employee.liveTrackingStage === "PICKUP");
      const dropActive = value.dropTripStatus === "IN_PROGRESS" || group.employees.some((employee) => employee.liveTrackingStage === "DROP");
      const activeType: TripType | null = pickupActive ? "PICKUP" : dropActive ? "DROP" : null;
      return activeType ? [{ group, activeType }] : [];
    });
    if (!activeGroups.length) return;
    if (!navigator.geolocation) {
      setPageError("This browser cannot share location. Open the driver page in a browser with location support.");
      return;
    }
    const timers: number[] = [];
    const watches: number[] = [];
    activeGroups.forEach(({ group, activeType }) => {
      let latest: GeolocationPosition | null = null;
      let sending = false;
      let lastSentAt = 0;
      const queueKey = `transport-gps:${group.rosterDate}:${group.shiftId}:${group.cabId}:${group.routeId}:${activeType}`;
      const readPending = () => {
        try { return JSON.parse(localStorage.getItem(queueKey) ?? "[]") as Array<{ latitude: number; longitude: number; accuracy?: number; recordedAt: string; eventId: string; platform: "web" }>; }
        catch { return []; }
      };
      const savePending = (items: Array<{ latitude: number; longitude: number; accuracy?: number; recordedAt: string; eventId: string; platform: "web" }>) => localStorage.setItem(queueKey, JSON.stringify(items.slice(-1500)));
      const sendLocation = (position: GeolocationPosition) => {
        if (sending || (lastSentAt && Date.now() - lastSentAt < GPS_COLLECTION_INTERVAL_MS)) return;
        sending = true;
        lastSentAt = Date.now();
        const { latitude, longitude, accuracy } = position.coords;
        const pending = readPending();
        pending.push({ latitude, longitude, accuracy, recordedAt: new Date(position.timestamp).toISOString(), eventId: crypto.randomUUID(), platform: "web" as const });
        const point = pending.shift()!;
        void transportApi.updateLiveLocation({ ...tripPayload(group, activeType), ...point })
          .then(() => savePending(pending))
          .catch((error: unknown) => {
            if (error instanceof ApiClientError && error.code === "TRIP_NOT_IN_PROGRESS") { localStorage.removeItem(queueKey); return; }
            pending.unshift(point);
            savePending(pending);
            setPageError(actionError(error, "The server could not save the live location."));
          })
          .finally(() => { sending = false; });
      };
      const watch = navigator.geolocation.watchPosition(
        (position) => { latest = position; setPageError(null); if (!lastSentAt) sendLocation(position); },
        (error) => setPageError(error.code === error.PERMISSION_DENIED ? "Allow location access in the browser to share your live trip location." : "Could not read device location. Check that location services are enabled."),
        { enableHighAccuracy: true, maximumAge: 3000, timeout: 15000 },
      );
      watches.push(watch);
      const timer = window.setInterval(() => {
        if (latest) sendLocation(latest);
      }, GPS_COLLECTION_INTERVAL_MS);
      timers.push(timer);
    });
    return () => { watches.forEach((watch) => navigator.geolocation.clearWatch(watch)); timers.forEach(window.clearInterval); };
  }, [rosterQuery.data]);

  const refreshDashboard = () => queryClient.refetchQueries({ queryKey: ["driver-dashboard"] });

  const requestScanLocation = () => {
    if (scanLocationRequestRef.current) return scanLocationRequestRef.current;
    const request = getDriverScanLocation().then((location) => {
      scanLocationRef.current = { location, capturedAt: Date.now() };
      return location;
    }).finally(() => {
      scanLocationRequestRef.current = null;
    });
    scanLocationRequestRef.current = request;
    return request;
  };

  useEffect(() => {
    if (scanOpen) void requestScanLocation().catch(() => undefined);
  }, [scanOpen]);

  const tripMutation = useMutation({
    mutationFn: ({
      group,
      tripType,
      mode,
    }: {
      group: DriverDashboardGroup;
      tripType: TripType;
      mode: "START" | "END";
    }) =>
      mode === "START"
        ? transportApi.startTrip(tripPayload(group, tripType))
        : transportApi.endTrip(tripPayload(group, tripType)),
    onSuccess: async (_data, variables) => {
      setPageError(null);
      setPageMessage(
        `${variables.tripType === "PICKUP" ? "Pickup" : "Drop"} ${
          variables.mode === "START" ? "started" : "ended"
        }.`,
      );
      await refreshDashboard();
    },
    onError: (error) => {
      setPageMessage(null);
      setPageError(actionError(error, "Trip action failed."));
    },
  });

  const scanQrMutation = useMutation({
    mutationFn: ({ token, location }: { token: string; location: { latitude: number; longitude: number; accuracy?: number } }) => transportApi.scanQr({ token, location }),
    onSuccess: async (result) => {
      const stageLabel = result.stage.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
      setPageError(null);
      setPageMessage(`${stageLabel} QR scanned for ${result.employeeName}. Roster location: ${result.scheduledLocation}.`);
      setScanOpen(false);
      setScanError("");
      await refreshDashboard();
    },
    onError: (error) => {
      setScanError(actionError(error, "This QR could not be verified."));
    },
  });

  const informedMutation = useMutation({
    mutationFn: ({
      employee,
      reasonValue,
      commentValue,
    }: {
      employee: DashboardEmployee;
      reasonValue: string;
      commentValue: string;
    }) =>
      transportApi.employeeInformed({
        assignmentId: employee.id,
        reason: reasonValue,
        comment: commentValue,
      }),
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
  const totalEmployees = useMemo(
    () => groups.reduce((total, group) => total + group.employees.length, 0),
    [groups],
  );
  const approvedReassignEmployees = useMemo(
    () =>
      groups.flatMap((group) =>
        group.employees.filter(
          (employee) =>
            employee.transportRequestStatus === "APPROVED" &&
            employee.transportRequestType === "CAB_REASSIGNMENT",
        ),
      ),
    [groups],
  );
  const approvedNoPickupEmployees = useMemo(
    () =>
      groups.flatMap((group) =>
        group.employees.filter(
          (employee) =>
            employee.transportRequestStatus === "APPROVED" &&
            employee.transportRequestType === "PICKUP_DISCONTINUATION",
        ),
      ),
    [groups],
  );

  return (
    <section
      className="
        driver-dashboard mx-auto w-full max-w-3xl
        space-y-3 sm:space-y-4
        px-3 py-3 sm:px-4 sm:py-4 lg:px-0
        pb-[env(safe-area-inset-bottom)]
      "
    >
      {/* =========================================================
          HEADER — Sticky on mobile for quick date change
      ========================================================= */}
      <div
        className="
          sticky top-0 z-30 -mx-3 mb-1
          driver-header overflow-hidden rounded-none border-b border-blue-200 bg-blue-50
          px-4 py-3 text-blue-950 shadow-sm
          sm:static sm:mx-0 sm:mb-0 sm:rounded-xl sm:border sm:px-6 sm:py-6
        "
      >
        <div className="relative flex items-center justify-between gap-2 sm:gap-4">
          <div className="min-w-0">
            <p className="flex items-center gap-1 text-[10px] font-medium text-blue-700 sm:text-xs">
              <Sun size={15} className="text-amber-500" />
              Good {new Date().getHours() < 12 ? "Morning" : new Date().getHours() < 17 ? "Afternoon" : "Evening"},
            </p>
            <h1 className="mt-0.5 truncate text-lg font-bold leading-tight text-blue-950 sm:mt-2 sm:text-3xl">
              {user?.name}
            </h1>
            <p className="mt-0.5 hidden text-[10px] text-slate-500 sm:block">Drive safe. You make this journey better!</p>
          </div>
          <label className="driver-date-card flex min-w-0 shrink-0 items-center gap-2 rounded-lg border border-blue-100 bg-blue-50 px-2 py-1.5 text-blue-950 sm:min-w-[200px] sm:gap-3 sm:px-3 sm:py-2">
            <CalendarDays size={17} className="shrink-0 text-blue-600" />
            <span className="grid min-w-0 gap-0.5">
              <span className="text-[9px] font-medium text-slate-500 sm:text-[10px]">Roster Date</span>
              <input
                className="
                  w-[94px] border-0 bg-transparent p-0 text-[10px] font-bold text-slate-900 outline-none sm:w-[128px] sm:text-sm
                  focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/20
                  sm:min-h-12 sm:text-sm
                "
                type="date"
                value={rosterDate}
                onChange={(event) => setRosterDate(event.target.value)}
              />
            </span>
          </label>
        </div>
      </div>

      {/* =========================================================
          STAT CARD
      ========================================================= */}
      <div className="driver-assignment rounded-xl border border-blue-200 bg-white p-3 shadow-sm sm:p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-emerald-500 text-white shadow-md shadow-emerald-500/25 sm:h-12 sm:w-12">
            <UsersRound size={20} className="sm:hidden" />
            <UsersRound size={22} className="hidden sm:block" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-slate-900 sm:text-base">
              {totalEmployees > 0
                ? `${totalEmployees} assigned employee${totalEmployees === 1 ? "" : "s"}`
                : "No assigned transport"}
            </p>
            <p className="mt-0.5 text-[10px] font-medium text-slate-500 sm:text-xs">
              You have {totalEmployees} employee{totalEmployees === 1 ? "" : "s"} assigned for today.
            </p>
          </div>
          <ChevronRight size={18} className="shrink-0 text-blue-700" />
        </div>
      </div>

      {/* =========================================================
          ALERTS
      ========================================================= */}
      {approvedReassignEmployees.length > 0 ? (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-3 text-xs font-semibold text-amber-800 ring-1 ring-inset ring-amber-100 sm:px-4 sm:text-sm">
          <CheckCircle2 size={16} className="mt-0.5 shrink-0 sm:hidden" />
          <CheckCircle2 size={17} className="mt-0.5 hidden shrink-0 sm:block" />
          <span className="min-w-0 break-words">
            Reassign Cab available for{" "}
            {approvedReassignEmployees.map((employee) => employee.employee.name).join(", ")}.
          </span>
        </div>
      ) : null}

      {approvedNoPickupEmployees.length > 0 ? (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-3 text-xs font-semibold text-red-700 ring-1 ring-inset ring-red-100 sm:px-4 sm:text-sm">
          <CheckCircle2 size={16} className="mt-0.5 shrink-0 sm:hidden" />
          <CheckCircle2 size={17} className="mt-0.5 hidden shrink-0 sm:block" />
          <span className="min-w-0 break-words">
            No Pickup approved for{" "}
            {approvedNoPickupEmployees.map((employee) => employee.employee.name).join(", ")}.
          </span>
        </div>
      ) : null}

      {pageError ? (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-3 text-xs font-semibold text-red-700 ring-1 ring-inset ring-red-100 sm:px-4 sm:text-sm">
          <AlertCircle size={16} className="mt-0.5 shrink-0 sm:hidden" />
          <AlertCircle size={17} className="mt-0.5 hidden shrink-0 sm:block" />
          <span className="min-w-0 break-words">{pageError}</span>
        </div>
      ) : null}

      {pageMessage ? (
        <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-3 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-100 sm:px-4 sm:text-sm">
          <CheckCircle2 size={16} className="mt-0.5 shrink-0 sm:hidden" />
          <CheckCircle2 size={17} className="mt-0.5 hidden shrink-0 sm:block" />
          <span className="min-w-0 break-words">{pageMessage}</span>
        </div>
      ) : null}

      {/* =========================================================
          ROSTER GROUPS
      ========================================================= */}
      <div className="space-y-3 sm:space-y-4">
        {rosterQuery.isLoading ? (
          <div className="flex items-center gap-2 rounded-xl border border-blue-200 bg-white p-4 text-sm font-medium text-slate-600">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600" />
            Loading your roster...
          </div>
        ) : groups.length === 0 ? (
          <div className="rounded-xl border border-blue-200 bg-white p-5 text-sm font-medium text-slate-600">
            No published roster assignments were found for this date.
          </div>
        ) : (
          groups.map((group) => {
            const rosterUploaded = group.employees.every((employee) => employee.rosterStatusImported);
            return (
              <article
                key={`${group.rosterDate}-${group.shiftId}-${group.cabId}-${group.routeId}`}
                className="driver-group overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"
              >
                {/* Group Header */}
                <div className="border-b border-slate-100 bg-gradient-to-r from-blue-50/70 to-white px-3 py-2.5 sm:px-4 sm:py-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-slate-800 sm:text-sm">Today's Trip</p>
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-bold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                      {formatDate(group.rosterDate)}
                    </span>
                  </div>
                  <div className="driver-meta mt-2 grid grid-cols-3 gap-1 text-[9px] font-semibold text-slate-500 sm:gap-2 sm:text-xs">
                    <p className="flex min-w-0 items-center gap-1 truncate border-r border-slate-200 pr-1">
                      <BusFront size={13} className="shrink-0 text-blue-600" /> Cab: <span className="truncate font-bold text-slate-900">{group.cab.cabNumber}</span>
                    </p>
                    <p className="flex min-w-0 items-center gap-1 truncate border-r border-slate-200 pr-1">
                      <MapPin size={13} className="shrink-0 text-blue-600" /> Route: <span className="truncate font-bold text-slate-900">{group.route.routeCode}</span>
                    </p>
                    <p className="flex min-w-0 items-center gap-1 truncate">
                      <CalendarDays size={13} className="shrink-0 text-blue-600" /> Shift: <span className="truncate font-bold text-slate-900">{group.shift.shiftName}</span>
                    </p>
                  </div>
                </div>

                {/* Trip Buttons — 2x2 on mobile (thumb friendly) */}
                <div className="grid grid-cols-2 gap-2 bg-slate-50/70 p-2 sm:gap-2 sm:p-3">
                  <button
                    type="button"
                    className="driver-start inline-flex min-h-10 items-center justify-center gap-1.5
                      rounded-lg bg-blue-700 px-2 text-[11px] font-bold text-white shadow-sm
                      transition hover:bg-blue-800 active:scale-[0.98]
                      disabled:cursor-not-allowed disabled:opacity-50
                      sm:min-h-11 sm:gap-2 sm:text-xs
                    "
                    onClick={() => tripMutation.mutate({ group, tripType: "PICKUP", mode: "START" })}
                    disabled={
                      !rosterUploaded ||
                      tripMutation.isPending ||
                      ((group as any).pickupTripStatus ?? "NOT_STARTED") !== "NOT_STARTED"
                    }
                  >
                    <Play size={16} className="sm:hidden" />
                    <Play size={18} className="hidden sm:block" />
                    <span className="truncate">Start Pickup</span>
                  </button>

                  <button
                    type="button"
                    className="
                      inline-flex min-h-10 items-center justify-center gap-1.5
                      rounded-lg border border-blue-200 bg-white px-2 text-[11px] font-bold text-blue-800 shadow-sm
                      transition hover:bg-blue-50 active:scale-[0.98]
                      disabled:cursor-not-allowed disabled:opacity-50
                      sm:min-h-11 sm:gap-2 sm:text-xs
                    "
                    onClick={() => tripMutation.mutate({ group, tripType: "PICKUP", mode: "END" })}
                    disabled={
                      !rosterUploaded ||
                      tripMutation.isPending ||
                      ((group as any).pickupTripStatus ?? "NOT_STARTED") !== "IN_PROGRESS"
                    }
                  >
                    <Square size={16} className="sm:hidden" />
                    <Square size={18} className="hidden sm:block" />
                    <span className="truncate">End Pickup</span>
                  </button>

                  <button
                    type="button"
                    className="driver-start driver-drop inline-flex min-h-10 items-center justify-center gap-1.5
                      rounded-lg bg-blue-700 px-2 text-[11px] font-bold text-white shadow-sm
                      transition hover:bg-blue-800 active:scale-[0.98]
                      disabled:cursor-not-allowed disabled:opacity-50
                      sm:min-h-11 sm:gap-2 sm:text-xs
                    "
                    onClick={() => tripMutation.mutate({ group, tripType: "DROP", mode: "START" })}
                    disabled={
                      !rosterUploaded ||
                      tripMutation.isPending ||
                      ((group as any).pickupTripStatus ?? "NOT_STARTED") !== "COMPLETED" ||
                      ((group as any).dropTripStatus ?? "NOT_STARTED") !== "NOT_STARTED"
                    }
                  >
                    <Play size={16} className="sm:hidden" />
                    <Play size={18} className="hidden sm:block" />
                    <span className="truncate">Start Drop</span>
                  </button>

                  <button
                    type="button"
                    className="
                      inline-flex min-h-10 items-center justify-center gap-1.5
                      rounded-lg border border-blue-200 bg-white px-2 text-[11px] font-bold text-blue-800 shadow-sm
                      transition hover:bg-blue-50 active:scale-[0.98]
                      disabled:cursor-not-allowed disabled:opacity-50
                      sm:min-h-11 sm:gap-2 sm:text-xs
                    "
                    onClick={() => tripMutation.mutate({ group, tripType: "DROP", mode: "END" })}
                    disabled={
                      !rosterUploaded ||
                      tripMutation.isPending ||
                      ((group as any).dropTripStatus ?? "NOT_STARTED") !== "IN_PROGRESS"
                    }
                  >
                    <Square size={16} className="sm:hidden" />
                    <Square size={18} className="hidden sm:block" />
                    <span className="truncate">End Drop</span>
                  </button>
                </div>

                {/* Employees */}
                <div className="grid gap-2 px-2 pb-2 sm:gap-2.5 sm:px-3 sm:pb-3">
                  {group.employees.map((employee, index) => {
                    const outcome = requestOutcome(employee);
                    const visibleTransportStatus =
                      employee.transportStatus === "CAB_ARRANGED" &&
                      employee.transportRequestStatus !== "APPROVED"
                        ? undefined
                        : employee.transportStatus;
                    const topBadgeLabel =
                      outcome?.label ??
                      (employee.endPickupLocation?.timestamp ? "P" : undefined) ??
                      visibleTransportStatus ??
                      employee.rosterStatus ??
                      employee.status;
                    const topBadgeClass =
                      outcome?.className ??
                      badgeClass(
                        employee.endPickupLocation?.timestamp
                          ? "P"
                          : visibleTransportStatus ?? employee.rosterStatus ?? employee.status,
                      );

                    const startPickupDone = Boolean(employee.startPickupLocation?.timestamp);
                    const endPickupDone = Boolean(employee.endPickupLocation?.timestamp);
                    const startDropDone = Boolean(employee.startDropLocation?.timestamp);
                    const endDropDone = Boolean(employee.endDropLocation?.timestamp);

                    return (
                      <div
                        key={employee.id}
                        className="driver-employee rounded-xl border border-slate-200/80 bg-white p-2.5 shadow-sm sm:p-3.5"
                      >
                        {/* Name + Badge */}
                        <div className="flex flex-row items-center justify-between gap-2 rounded-lg bg-gradient-to-r from-blue-50/80 to-blue-50/40 px-2.5 py-2">
                          <div className="flex min-w-0 flex-1 items-center gap-2.5">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-sm shadow-blue-500/25">
                              <UserRound size={17} />
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-slate-900 sm:text-base">
                                {index + 1}. {employee.employee.name}
                              </p>
                              <p className="mt-0.5 truncate text-[10px] font-medium text-slate-500 sm:text-sm">
                                {employee.employee.empId ?? employee.employee.employeeId ?? "-"}
                              </p>
                              {employee.employee.contactNumber ? (
                                <a
                                  className="mt-0.5 inline-flex text-[11px] font-semibold text-blue-700 hover:text-blue-900 hover:underline sm:text-sm"
                                  href={`tel:${employee.employee.contactNumber.replace(/[^+\d]/g, "")}`}
                                  aria-label={`Call ${employee.employee.name} at ${employee.employee.contactNumber}`}
                                >
                                  {employee.employee.contactNumber}
                                </a>
                              ) : (
                                <p className="mt-0.5 text-[10px] text-slate-400 sm:text-xs">Phone number unavailable</p>
                              )}
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-1.5 sm:justify-end">
                            <span
                              className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold sm:px-2.5 sm:py-1 sm:text-xs ${topBadgeClass}`}
                            >
                              {topBadgeLabel}
                            </span>
                          </div>
                        </div>

                        {/* Details */}
                        <div className="driver-details mt-2 grid grid-cols-2 gap-2 text-[9px] font-semibold text-slate-500 sm:text-xs">
                          <p className="min-w-0 break-words border-r border-slate-100 pr-2">
                            <span className="mb-1 flex items-center gap-1 text-slate-500"><Clock3 size={12} className="text-emerald-600" /> Pickup</span>
                            <span className="font-bold text-slate-900">
                              {formatDateTime(employee.pickupDateTime)}
                            </span>
                          </p>
                          <p className="min-w-0 break-words">
                            <span className="mb-1 flex items-center gap-1 text-slate-500"><Navigation size={12} className="text-emerald-600" /> Drop</span>
                            <span className="font-bold text-slate-900">{formatDateTime(employee.dropDateTime)}</span>
                          </p>
                          <p className="flex min-w-0 items-start gap-1 break-words rounded-md bg-slate-50 px-2 py-1.5">
                            <MapPinned size={12} className="mt-0.5 shrink-0 text-blue-700" />
                            <span><span className="block text-[8px] text-slate-400 sm:text-[10px]">Pickup Location</span><span className="text-slate-700">{employee.pickupLocation}</span></span>
                          </p>
                          <p className="flex min-w-0 items-start gap-1 break-words rounded-md bg-slate-50 px-2 py-1.5">
                            <MapPin size={12} className="mt-0.5 shrink-0 text-blue-700" />
                            <span><span className="block text-[8px] text-slate-400 sm:text-[10px]">Drop Location</span><span className="text-slate-700">{employee.dropLocation}</span></span>
                          </p>
                          {employee.startDropDateTime ? (
                            <p className="break-words">
                              <Navigation size={12} className="mr-1 inline text-blue-700" /> Start Drop:{" "}
                              <span className="font-bold text-slate-900">{formatDateTime(employee.startDropDateTime)}</span>
                            </p>
                          ) : null}
                          {employee.endDropDateTime ? (
                            <p className="break-words">
                              End Drop:{" "}
                              <span className="font-bold text-slate-900">{formatDateTime(employee.endDropDateTime)}</span>
                            </p>
                          ) : null}
                          <p className="col-span-2 break-words">
                            <Route size={12} className="mr-1 inline text-blue-700" /> Roster:{" "}
                            <span className="font-bold text-slate-900">
                              {employee.rosterStatusImported ? employee.rosterStatus ?? "-" : "-"}
                            </span>
                          </p>
                        </div>

                        {/* QR scan status chips */}
                        <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                          <span
                            className={`rounded-md px-2 py-1 text-[9px] font-bold sm:text-[10px] ${badgeClass(startPickupDone ? "VERIFIED" : "PENDING")}`}
                          >
                            Start Pickup {startPickupDone ? "DONE" : "PENDING"}
                          </span>
                          <span
                            className={`rounded-md px-2 py-1 text-[9px] font-bold sm:text-[10px] ${badgeClass(endPickupDone ? "VERIFIED" : "PENDING")}`}
                          >
                            End Pickup {endPickupDone ? "DONE" : "PENDING"}
                          </span>
                          <span className={`rounded-md px-2 py-1 text-[9px] font-bold sm:text-[10px] ${badgeClass(startDropDone ? "VERIFIED" : "PENDING")}`}>
                            Start Drop {startDropDone ? "DONE" : "PENDING"}
                          </span>
                          <span className={`rounded-md px-2 py-1 text-[9px] font-bold sm:text-[10px] ${badgeClass(endDropDone ? "VERIFIED" : "PENDING")}`}>
                            End Drop {endDropDone ? "DONE" : "PENDING"}
                          </span>
                        </div>

                        {/* Request info */}
                        {employee.transportRequestType || employee.transportRequestStatus ? (
                          <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] font-semibold sm:text-xs">
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-700 ring-1 ring-inset ring-slate-200 sm:px-2.5 sm:py-1">
                              Request{" "}
                              {employee.transportRequestType === "CAB_REASSIGNMENT"
                                ? "Reassign Cab"
                                : employee.transportRequestType ?? "-"}
                            </span>
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-700 ring-1 ring-inset ring-slate-200 sm:px-2.5 sm:py-1">
                              Status {employee.transportRequestStatus ?? "-"}
                            </span>
                          </div>
                        ) : null}

                        {employee.transportRequestType === "CAB_REASSIGNMENT" &&
                        employee.transportRequestStatus === "APPROVED" ? (
                          <div className="mt-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 ring-1 ring-inset ring-amber-100 sm:mt-3 sm:text-sm">
                            Reassign Cab approved for this employee.
                          </div>
                        ) : null}

                        {employee.transportRequestType === "PICKUP_DISCONTINUATION" &&
                        employee.transportRequestStatus === "APPROVED" ? (
                          <div className="mt-2.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 ring-1 ring-inset ring-red-100 sm:mt-3 sm:text-sm">
                            No Pickup approved for this employee.
                          </div>
                        ) : null}

                        {employee.exceptionReason ? (
                          <p className="mt-2.5 rounded-lg bg-blue-50 p-2.5 text-xs font-semibold text-slate-600 sm:mt-3 sm:p-3 sm:text-sm">
                            {employee.exceptionReason}
                          </p>
                        ) : null}

                        {/* =========================================================
                            ACTION BUTTONS — Full width, thumb-friendly on mobile
                        ========================================================= */}
                        <div className="mt-2.5 grid grid-cols-1 gap-1.5 sm:grid-cols-1 sm:gap-2">
                          <button
                            type="button"
                            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-blue-300 bg-white px-2 text-xs font-bold text-blue-800 shadow-sm transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
                            onClick={() => { setScanError(""); setScanCameraReady(false); setScanOpen(true); }}
                            disabled={!employee.rosterStatusImported || employee.calledInformed || employee.transportStatus === "NCNS" || scanQrMutation.isPending || !canScanEmployeeQr(employee, group as DriverDashboardGroup & { pickupTripStatus?: string; dropTripStatus?: string }) || (employee.transportRequestStatus === "APPROVED" && employee.transportRequestType === "PICKUP_DISCONTINUATION")}
                          >
                            <Navigation size={15} /> Scan Employee QR
                          </button>

                          <button
                            type="button"
                            className="
                              inline-flex min-h-9 items-center justify-center gap-2
                              rounded-lg bg-red-600 px-2 text-[10px] font-bold text-white shadow-sm
                              transition hover:bg-red-700 active:scale-[0.98]
                              disabled:cursor-not-allowed disabled:opacity-50
                              col-span-3 sm:col-span-3 sm:min-h-10 sm:text-xs
                            "
                            onClick={() => setInformedModal({ employee })}
                            disabled={
                              employee.rosterStatus !== "P" ||
                              employee.calledInformed ||
                              employee.transportStatus === "NCNS"
                            }
                          >
                            <PhoneCall size={16} className="shrink-0 sm:hidden" />
                            <PhoneCall size={17} className="hidden shrink-0 sm:block" />
                            <span className="truncate">Employee Called / Informed</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* =========================================================
          QR SCANNER — Bottom sheet on mobile, centered on desktop
      ========================================================= */}
      {scanOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4" role="dialog" aria-modal="true" onClick={() => setScanOpen(false)}>
          <div className="w-full max-w-lg rounded-2xl bg-white p-4 shadow-2xl sm:p-6" onClick={(event) => event.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between"><div><h2 className="text-lg font-bold text-slate-900">Scan employee QR</h2><p className="text-xs text-slate-500">Keep the employee’s QR centered, upright, and in focus.</p></div><button type="button" onClick={() => setScanOpen(false)} className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100" aria-label="Close scanner"><X size={20} /></button></div>
            {scanQrMutation.isPending || scanLocationPending ? <div className="rounded-xl bg-blue-50 p-6 text-center text-sm font-semibold text-blue-800">{scanLocationPending ? "Getting driver location…" : "Checking QR and saving scan…"}</div> : <DriverQrCamera onScan={(token) => { setScanLocationPending(true); const cached = scanLocationRef.current; const locationRequest = cached && Date.now() - cached.capturedAt < 45_000 ? Promise.resolve(cached.location) : requestScanLocation(); void locationRequest.then((location) => scanQrMutation.mutate({ token, location })).catch((error: unknown) => setScanError(error instanceof Error ? error.message : "Could not get the driver's device location.")).finally(() => setScanLocationPending(false)); }} onError={setScanError} onReady={() => setScanCameraReady(true)} />}
            {!scanError && !scanQrMutation.isPending && !scanLocationPending ? <p className="mt-2 text-center text-xs font-semibold text-slate-500">{scanCameraReady ? "Camera ready. Location access is used to record where the driver scanned." : "Starting camera…"}</p> : null}
            {scanError ? <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-700">{scanError}</p> : null}
          </div>
        </div>
      ) : null}
      {/* =========================================================
          INFORMED MODAL — Bottom sheet on mobile
      ========================================================= */}
      {informedModal ? (
        <div
          className="
            fixed inset-0 z-50 flex items-end justify-center
            bg-slate-900/60 backdrop-blur-sm
            sm:items-center sm:p-4
          "
          onClick={() => setInformedModal(null)}
        >
          <form
            className="
              max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white
              p-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]
              shadow-2xl
              sm:max-w-md sm:rounded-2xl sm:p-6 sm:pb-6
            "
            onClick={(event) => event.stopPropagation()}
            onSubmit={(event) => {
              event.preventDefault();
              informedMutation.mutate({
                employee: informedModal.employee,
                reasonValue: reason,
                commentValue: comment,
              });
            }}
          >
            <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-slate-300 sm:hidden" />

            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
                  Employee Called / Informed
                </h2>
                <p className="mt-1 break-words text-sm font-medium text-slate-500">
                  {informedModal.employee.employee.name}
                </p>
              </div>
              <button
                type="button"
                className="shrink-0 rounded-full p-1.5 text-slate-500 transition hover:bg-slate-100"
                onClick={() => setInformedModal(null)}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-4 grid gap-3">
              <label className="grid gap-1">
                <span className="text-sm font-semibold text-slate-900">Reason</span>
                <input
                  className="
                    h-12 w-full rounded-lg border border-blue-200 bg-white px-4
                    text-sm font-medium text-slate-900
                    focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/20
                  "
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  autoFocus
                />
              </label>
              <label className="grid gap-1">
                <span className="text-sm font-semibold text-slate-900">Comment</span>
                <textarea
                  className="
                    min-h-24 w-full resize-y rounded-lg border border-blue-200 bg-white
                    px-4 py-3 text-sm font-medium text-slate-900
                    focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/20
                  "
                  value={comment}
                  onChange={(event) => setComment(event.target.value)}
                />
              </label>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2">
              <button
                type="button"
                className="
                  inline-flex min-h-12 items-center justify-center
                  rounded-lg border border-slate-300 bg-white px-4
                  text-sm font-semibold text-slate-700
                  transition hover:bg-slate-50 active:scale-[0.98]
                "
                onClick={() => setInformedModal(null)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="
                  inline-flex min-h-12 items-center justify-center
                  rounded-lg bg-blue-600 px-4 text-sm font-bold text-white shadow-md shadow-blue-500/25
                  transition hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-500/30 active:scale-[0.98]
                  disabled:cursor-not-allowed disabled:opacity-50
                "
                disabled={informedMutation.isPending || !reason.trim()}
              >
                {informedMutation.isPending ? "Saving..." : "Save"}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </section>
  );
};
