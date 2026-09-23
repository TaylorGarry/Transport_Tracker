// import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
// import { AlertCircle, Car, CheckCircle2, Clock3, KeyRound, MapPinned, PhoneCall, Play, Square } from "lucide-react";
// import { useEffect, useMemo, useState } from "react";
// import { ApiClientError } from "../api/client";
// import { useAuth } from "../features/auth/AuthProvider";
// import { rostersApi } from "../features/rosters/rostersApi";
// import { transportApi, type LocationPayload, type OtpPurpose, type TripType } from "../features/transport/transportApi";
// import type { DashboardEmployee, DriverDashboardGroup } from "../types/api";
// import { formatDate, formatDateTime } from "../utils/format";

// const todayKey = () => {
//   const now = new Date();
//   return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
// };
// const rosterDateKey = (value: string | Date) => {
//   const date = value instanceof Date ? value : new Date(value);
//   const year = date.getFullYear();
//   const month = String(date.getMonth() + 1).padStart(2, "0");
//   const day = String(date.getDate()).padStart(2, "0");
//   return `${year}-${month}-${day}`;
// };

// const actionError = (error: unknown, fallback: string) => (error instanceof ApiClientError ? error.message : fallback);

// const badgeClass = (status?: string) => {
//   if (status === "P" || status === "COMPLETED" || status === "VERIFIED") return "bg-emerald-50 text-emerald-700";
//   if (status === "NCNS" || status === "FAILED") return "bg-red-50 text-red-700";
//   if (status === "L" || status === "WO" || status === "NOT_REQUIRED") return "bg-slate-100 text-slate-700";
//   return "bg-cargo/10 text-cargo";
// };

// const requestOutcome = (employee: DashboardEmployee) => {
//   const requestType = employee.transportRequestType;
//   const requestStatus = employee.transportRequestStatus;
//   const exceptionNote = employee.exceptionReason?.toLowerCase() ?? "";

//   const isApproved = requestStatus === "APPROVED";
//   if (!isApproved) return null;

//   if (employee.transportStatus === "CAB_ARRANGED" || requestType === "CAB_REASSIGNMENT") {
//     return {
//       label: "Reassign Cab",
//       className: "bg-amber-100 text-amber-700",
//     };
//   }

//   if (requestType === "PICKUP_DISCONTINUATION" || exceptionNote.includes("pickup discontinuation")) {
//     return {
//       label: "No Pickup",
//       className: "bg-red-50 text-red-700",
//     };
//   }

//   if (exceptionNote.includes("reassign")) {
//     return {
//       label: "Reassign Cab",
//       className: "bg-amber-100 text-amber-700",
//     };
//   }

//   return {
//     label: "Request Approved",
//     className: "bg-cargo/10 text-cargo",
//   };
// };

// const getPosition = () =>
//   new Promise<LocationPayload>((resolve, reject) => {
//     if (!navigator.geolocation) {
//       reject(new Error("GPS unavailable."));
//       return;
//     }
//     navigator.geolocation.getCurrentPosition(
//       (position) =>
//         resolve({
//           latitude: position.coords.latitude,
//           longitude: position.coords.longitude,
//           accuracy: position.coords.accuracy,
//           timestamp: new Date().toISOString(),
//         }),
//       reject,
//       { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 },
//     );
//   });

// interface OtpModalState {
//   employee: DashboardEmployee;
//   tripType: TripType;
//   otpPurpose: OtpPurpose;
// }

// interface InformedModalState {
//   employee: DashboardEmployee;
// }

// const tripPayload = (group: DriverDashboardGroup, tripType: TripType) => ({
//   rosterDate: rosterDateKey(group.rosterDate),
//   shiftId: group.shiftId,
//   cabId: group.cabId,
//   routeId: group.routeId,
//   tripType,
// });

// const canUseOtp = (employee: DashboardEmployee, tripType: TripType) => {
//   if (!employee.rosterStatusImported) return false;
//   const startStatus = tripType === "PICKUP" ? employee.pickupOtpStatus : employee.dropOtpStatus;
//   const endStatus = tripType === "PICKUP" ? employee.endPickupOtpStatus : employee.endDropOtpStatus;
//   if (startStatus === "VERIFIED") {
//     return endStatus !== "VERIFIED" && !employee.calledInformed && employee.transportStatus !== "NCNS";
//   }

//   const approvedPickupDiscontinuation =
//     employee.transportRequestStatus === "APPROVED" && employee.transportRequestType === "PICKUP_DISCONTINUATION";
//   if (approvedPickupDiscontinuation) return false;

//   const approvedCabReassign =
//     (employee.transportRequestStatus === "APPROVED" && employee.transportRequestType === "CAB_REASSIGNMENT");
//   if (approvedCabReassign) {
//     return !employee.calledInformed && employee.transportStatus !== "NCNS";
//   }
//   const transportActive = employee.rosterStatus === "P";
//   if (!transportActive || employee.calledInformed || employee.transportStatus === "NCNS") return false;
//   return tripType === "PICKUP"
//     ? employee.pickupOtpStatus !== "VERIFIED"
//     : employee.dropOtpStatus !== "VERIFIED";
// };

// const nextOtp = (employee: DashboardEmployee, generatedEndOtpIds: Set<string>): OtpModalState | null => {
//   if (employee.pickupOtpStatus === "GENERATED") return { employee, tripType: "PICKUP", otpPurpose: "START" };
//   if (employee.pickupOtpStatus === "VERIFIED" && (employee.endPickupOtpStatus === "ACTIVE" || employee.endPickupOtpStatus === "GENERATED" || generatedEndOtpIds.has(`${employee.id}:PICKUP`))) {
//     return { employee, tripType: "PICKUP", otpPurpose: "END" };             
//   }
//   if (employee.dropOtpStatus === "GENERATED") return { employee, tripType: "DROP", otpPurpose: "START" };
//   if (employee.dropOtpStatus === "VERIFIED" && (employee.endDropOtpStatus === "ACTIVE" || employee.endDropOtpStatus === "GENERATED" || generatedEndOtpIds.has(`${employee.id}:DROP`))) {
//     return { employee, tripType: "DROP", otpPurpose: "END" };
//   }
//   return null;
// };

// export const DriverDashboard = () => {
//   const { user } = useAuth();
//   const queryClient = useQueryClient();
//   const [rosterDate, setRosterDate] = useState(todayKey());
//   const [pageError, setPageError] = useState<string | null>(null);
//   const [pageMessage, setPageMessage] = useState<string | null>(null);
//   const [otpModal, setOtpModal] = useState<OtpModalState | null>(null);
//   const [generatedEndOtpIds, setGeneratedEndOtpIds] = useState<Set<string>>(new Set());
//   const [informedModal, setInformedModal] = useState<InformedModalState | null>(null);
//   const [otp, setOtp] = useState("");
//   const [manualLocation, setManualLocation] = useState("");
//   const [reason, setReason] = useState("");
//   const [comment, setComment] = useState("");

//   const rosterQuery = useQuery({
//     queryKey: ["driver-dashboard", rosterDate],
//     queryFn: () => rostersApi.driverDashboard(rosterDate),
//     refetchInterval: 10000,
//     refetchOnMount: "always",
//     refetchOnWindowFocus: true,
//     staleTime: 0,
//   });

//   const refreshDashboard = () => queryClient.refetchQueries({ queryKey: ["driver-dashboard"] });

//   const tripMutation = useMutation({
//     mutationFn: ({ group, tripType, mode }: { group: DriverDashboardGroup; tripType: TripType; mode: "START" | "END" }) =>
//       mode === "START" ? transportApi.startTrip(tripPayload(group, tripType)) : transportApi.endTrip(tripPayload(group, tripType)),
//     onMutate: (variables) => {
//       console.log("[DriverDashboard] trip button clicked", {
//         mode: variables.mode,
//         tripType: variables.tripType,
//         rosterDate: variables.group.rosterDate,
//         shiftId: variables.group.shiftId,
//         cabId: variables.group.cabId,
//         routeId: variables.group.routeId,
//       });
//     },
//     onSuccess: async (_data, variables) => {
//       setPageError(null);
//       setPageMessage(`${variables.tripType === "PICKUP" ? "Pickup" : "Drop"} ${variables.mode === "START" ? "started" : "ended"}.`);
//       await refreshDashboard();
//     },
//     onError: (error) => {
//       setPageMessage(null);
//       setPageError(actionError(error, "Trip action failed."));
//     },
//   });

//   const generateOtpMutation = useMutation({
//     mutationFn: ({ employee, tripType, otpPurpose }: OtpModalState) => transportApi.generateOtp({ assignmentId: employee.id, tripType, otpPurpose }),
//     onMutate: (variables) => {
//       console.log("[DriverDashboard] OTP button clicked", {
//         tripType: variables.tripType,
//         otpPurpose: variables.otpPurpose,
//         assignmentId: variables.employee.id,
//         employeeId: variables.employee.employee.id,
//         employeeEmail: variables.employee.employee.email,
//         employeeName: variables.employee.employee.name,
//       });
//     },
//     onSuccess: async (data, variables) => {
//       if (!data.otp?.emailSent) {
//         setPageMessage(null);
//         setPageError("OTP was generated but the email was not accepted by the mail server.");
//         return;
//       }
//       if (variables.otpPurpose === "END") {
//         setGeneratedEndOtpIds((current) => new Set(current).add(`${variables.employee.id}:${variables.tripType}`));
//       }
//       setPageMessage(`${variables.otpPurpose === "END" ? "End " : ""}${variables.tripType === "PICKUP" ? "Pickup" : "Drop"} OTP sent successfully to employee's email.`);
//       setPageError(null);
//       await refreshDashboard();
//     },
//     onError: (error) => {
//       setPageMessage(null);
//       setPageError(actionError(error, "OTP could not be sent. Please try again."));
//     },
//   });

//   const verifyOtpMutation = useMutation({
//     mutationFn: async ({ employee, tripType, otpPurpose, code, locationText }: OtpModalState & { code: string; locationText: string }) => {
//       let location: LocationPayload | undefined;
//       try {
//         location = await getPosition();
//       } catch {
//         if (!locationText.trim()) {
//           throw new Error("Enter a manual location when GPS is unavailable.");
//         }
//         location = { locationText: locationText.trim(), timestamp: new Date().toISOString() };
//       }
//       return transportApi.verifyOtp({ assignmentId: employee.id, tripType, otpPurpose, otp: code, location });
//     },
//     onSuccess: async (_data, variables) => {
//       setPageError(null);
//       setPageMessage(`${variables.otpPurpose === "END" ? "End " : ""}${variables.tripType === "PICKUP" ? "Pickup" : "Drop"} OTP verified for ${variables.employee.employee.name}.`);
//       setOtpModal(null);
//       setOtp("");
//       setManualLocation("");
//       if (variables.otpPurpose === "END") {
//         setGeneratedEndOtpIds((current) => {
//           const next = new Set(current);
//           next.delete(`${variables.employee.id}:${variables.tripType}`);
//           return next;
//         });    
//       }

//       await refreshDashboard();
//     },
//     onError: (error) => {
//       setPageMessage(null);
//       setPageError(error instanceof Error ? error.message : "Unable to verify OTP.");
//     },
//   });

//   const informedMutation = useMutation({
//     mutationFn: ({ employee, reasonValue, commentValue }: { employee: DashboardEmployee; reasonValue: string; commentValue: string }) =>
//       transportApi.employeeInformed({ assignmentId: employee.id, reason: reasonValue, comment: commentValue }),
//     onSuccess: async (_data, variables) => {
//       setPageError(null);
//       setPageMessage(`${variables.employee.employee.name} marked called/informed.`);
//       setInformedModal(null);
//       setReason("");
//       setComment("");
//       await refreshDashboard();
//     },
//     onError: (error) => {
//       setPageMessage(null);
//       setPageError(actionError(error, "Unable to save called/informed status."));
//     },
//   });

//   const groups = rosterQuery.data ?? [];
//   const totalEmployees = useMemo(() => groups.reduce((total, group) => total + group.employees.length, 0), [groups]);
//   const approvedReassignEmployees = useMemo(
//     () =>
//       groups.flatMap((group) =>
//         group.employees.filter(
//           (employee) =>
//             employee.transportRequestStatus === "APPROVED" && employee.transportRequestType === "CAB_REASSIGNMENT",
//         ),
//       ),
//     [groups],
//   );
//   const approvedNoPickupEmployees = useMemo(
//     () =>
//       groups.flatMap((group) =>
//         group.employees.filter(
//           (employee) =>
//             employee.transportRequestStatus === "APPROVED" && employee.transportRequestType === "PICKUP_DISCONTINUATION",
//         ),
//       ),
//     [groups],
//   );

//   useEffect(() => {
//     if (!rosterQuery.data) return;
//     console.log("[DriverDashboard] rosterDate", rosterDate, "groups", rosterQuery.data);
//     console.table(
//       groups.flatMap((group) =>
//         group.employees.map((employee) => ({
//           rosterDate: group.rosterDate,
//           employee: employee.employee.name,
//           requestType: employee.transportRequestType ?? "-",
//           requestStatus: employee.transportRequestStatus ?? "-",
//           transportStatus: employee.transportStatus ?? "-",
//           exceptionReason: employee.exceptionReason ?? "-",
//         })),
//       ),
//     );
//     console.log("[DriverDashboard] approved cab reassign employees", approvedReassignEmployees);
//   }, [approvedReassignEmployees, rosterDate, rosterQuery.data]);

//   return (
//     <section className="mx-auto max-w-3xl space-y-5">
//       <div className="relative overflow-hidden rounded-xl bg-cargo px-5 py-6 text-white shadow-panel sm:px-6">
//         <div className="absolute -right-12 -top-16 h-48 w-48 rounded-full bg-white/10" />
//         <div className="absolute -bottom-20 right-28 h-40 w-40 rounded-full border-[22px] border-white/10" />
//         <div className="relative flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
//           <div>
//           <p className="text-sm font-semibold uppercase tracking-[0.18em] text-white/75">Driver</p>
//           <h1 className="mt-2 text-3xl font-bold">Welcome, {user?.name}</h1>
//           </div>
//           <label className="grid gap-1 text-sm font-medium text-white">
//             Roster Date
//             <input className="field min-h-12 border-white/30 bg-white text-ink" type="date" value={rosterDate} onChange={(event) => setRosterDate(event.target.value)} />
//           </label>
//         </div>
//       </div>

//       <div className="rounded-xl border border-cargo/15 bg-white p-5 shadow-sm">
//         <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-cargo/10 text-cargo"><Car size={21} /></div>
//         <p className="mt-4 text-sm font-medium text-steel">{formatDate(rosterDate)}</p>
//         <p className="mt-1 text-xl font-bold text-ink">
//           {totalEmployees > 0 ? `${totalEmployees} assigned employee${totalEmployees === 1 ? "" : "s"}` : "No assigned transport"}
//         </p>
//       </div>

//       {approvedReassignEmployees.length > 0 ? (
//         <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
//           <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
//           <span>
//             Reassign Cab available for {approvedReassignEmployees.map((employee) => employee.employee.name).join(", ")}.
//           </span>
//         </div>
//       ) : null}

//       {approvedNoPickupEmployees.length > 0 ? (
//         <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
//           <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
//           <span>
//             No Pickup approved for {approvedNoPickupEmployees.map((employee) => employee.employee.name).join(", ")}.
//           </span>
//         </div>
//       ) : null}

//       {pageError ? (
//         <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
//           <AlertCircle size={17} className="mt-0.5 shrink-0" />
//           {pageError}
//         </div>
//       ) : null}
//       {pageMessage ? (
//         <div className="flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
//           <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
//           {pageMessage}
//         </div>
//       ) : null}

//       <div className="space-y-4">
//         {rosterQuery.isLoading ? (
//           <div className="rounded-md border border-line bg-white p-4 text-sm text-steel">Loading your roster...</div>
//         ) : groups.length === 0 ? (
//           <div className="rounded-md border border-line bg-white p-5 text-sm text-steel">No published roster assignments were found for this date.</div>
//         ) : (
//           groups.map((group) => {
//             const rosterUploaded = group.employees.every((employee) => employee.rosterStatusImported);
//             return (
//             <article key={`${group.rosterDate}-${group.shiftId}-${group.cabId}-${group.routeId}`} className="overflow-hidden rounded-xl border border-cargo/15 bg-white shadow-sm">
//               <div className="border-b border-cargo/15 bg-cargo/[0.035] p-3">
//                 <p className="text-sm font-semibold uppercase tracking-wide text-cargo">Transport Group</p>
//                 <h2 className="mt-1 text-xl font-bold text-ink">{formatDate(group.rosterDate)}</h2>
//                 <div className="mt-2 grid gap-1 text-sm text-steel sm:grid-cols-3">
//                   <p>Cab: <span className="font-semibold text-ink">{group.cab.cabNumber}</span></p>
//                   <p>Route: <span className="font-semibold text-ink">{group.route.routeCode}</span></p>
//                   <p>Shift: <span className="font-semibold text-ink">{group.shift.shiftName}</span></p>
//                 </div>
//               </div>

//               <div className="grid gap-2 p-3 sm:grid-cols-2">
//                 <button
//                   type="button"
//                   className="btn-primary min-h-12"
//                   onClick={() => tripMutation.mutate({ group, tripType: "PICKUP", mode: "START" })}
//                   disabled={!rosterUploaded || tripMutation.isPending || ((group as any).pickupTripStatus ?? "NOT_STARTED") !== "NOT_STARTED"}
//                 >
//                   <Play size={18} />
//                   Start Pickup
//                 </button>
//                 <button
//                   type="button"
//                   className="btn-secondary min-h-12"
//                   onClick={() => tripMutation.mutate({ group, tripType: "PICKUP", mode: "END" })}
//                   disabled={!rosterUploaded || tripMutation.isPending || ((group as any).pickupTripStatus ?? "NOT_STARTED") !== "IN_PROGRESS"}
//                 >
//                   <Square size={18} />
//                   End Pickup
//                 </button>
//                 <button
//                   type="button"
//                   className="btn-primary min-h-12"
//                   onClick={() => tripMutation.mutate({ group, tripType: "DROP", mode: "START" })}
//                   disabled={!rosterUploaded || tripMutation.isPending || ((group as any).dropTripStatus ?? "NOT_STARTED") !== "NOT_STARTED"}
//                 >
//                   <Play size={18} />
//                   Start Drop
//                 </button>
//                 <button
//                   type="button"
//                   className="btn-secondary min-h-12"
//                   onClick={() => tripMutation.mutate({ group, tripType: "DROP", mode: "END" })}
//                   disabled={!rosterUploaded || tripMutation.isPending || ((group as any).dropTripStatus ?? "NOT_STARTED") !== "IN_PROGRESS"}
//                 >
//                   <Square size={18} />
//                   End Drop
//                 </button>
//               </div>

//               <div className="grid gap-3 px-3 pb-3">
//                 {group.employees.map((employee, index) => {
//                   const outcome = requestOutcome(employee);
//                   const visibleTransportStatus =
//                     employee.transportStatus === "CAB_ARRANGED" && employee.transportRequestStatus !== "APPROVED"
//                       ? undefined
//                       : employee.transportStatus;
//                   const topBadgeLabel = outcome?.label ?? visibleTransportStatus ?? employee.rosterStatus ?? employee.status;
//                   const topBadgeClass = outcome?.className ?? badgeClass(visibleTransportStatus ?? employee.rosterStatus ?? employee.status);
//                   return (
//                     <div key={employee.id} className="rounded-lg border border-cargo/15 border-l-4 border-l-cargo bg-white p-3 shadow-sm">
//                       <div className="flex items-start justify-between gap-3">
//                         <div>
//                           <p className="font-semibold text-ink">
//                             {index + 1}. {employee.employee.name}
//                           </p>
//                           <p className="text-xs text-steel">{employee.employee.employeeId}</p>
//                         </div>
//                         <div className="flex flex-wrap justify-end gap-2">
//                           <span className={`rounded-full px-2 py-1 text-xs font-semibold ${topBadgeClass}`}>{topBadgeLabel}</span>
//                         </div>
//                       </div>
//                       <div className="mt-2 grid gap-1 text-sm text-steel">
//                         <p>
//                           <Clock3 size={15} className="mr-1 inline text-cargo" /> Pickup:{" "}
//                           <span className="font-medium text-ink">{formatDateTime(employee.pickupDateTime)}</span>
//                         </p>
//                         <p>
//                           <MapPinned size={15} className="mr-1 inline text-cargo" /> {employee.pickupLocation}
//                         </p>
//                         <p>
//                           Drop: <span className="font-medium text-ink">{formatDateTime(employee.dropDateTime)}</span>
//                         </p>
//                         <p>
//                           Roster:{" "}
//                           <span className="font-medium text-ink">
//                             {employee.rosterStatusImported ? employee.rosterStatus ?? "-" : "-"}
//                           </span>
//                         </p>
//                       </div>
//                       <div className="mt-2 flex flex-wrap gap-1">
//                         <span className={`rounded-full px-2 py-1 text-xs font-semibold ${badgeClass(employee.pickupOtpStatus)}`}>Pickup OTP {employee.pickupOtpStatus ?? "-"}</span>
//                         <span className={`rounded-full px-2 py-1 text-xs font-semibold ${badgeClass(employee.dropOtpStatus)}`}>Drop OTP {employee.dropOtpStatus ?? "-"}</span>
//                       </div>
//                       {employee.transportRequestType || employee.transportRequestStatus ? (
//                         <div className="mt-2 flex flex-wrap gap-2 text-xs">
//                           <span className="rounded-full bg-slate-100 px-2 py-1 font-semibold text-slate-700">
//                             Request {employee.transportRequestType === "CAB_REASSIGNMENT" ? "Reassign Cab" : employee.transportRequestType ?? "-"}
//                           </span>
//                           <span className="rounded-full bg-slate-100 px-2 py-1 font-semibold text-slate-700">
//                             Status {employee.transportRequestStatus ?? "-"}
//                           </span>
//                         </div>
//                       ) : null}
//                       {employee.transportRequestType === "CAB_REASSIGNMENT" && employee.transportRequestStatus === "APPROVED" ? (
//                         <div className="mt-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
//                           Reassign Cab approved for this employee.
//                         </div>
//                       ) : null}
//                       {employee.transportRequestType === "PICKUP_DISCONTINUATION" && employee.transportRequestStatus === "APPROVED" ? (
//                         <div className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
//                           No Pickup approved for this employee.
//                         </div>
//                       ) : null}
//                       {employee.exceptionReason ? <p className="mt-3 rounded-md bg-mist p-3 text-sm text-steel">{employee.exceptionReason}</p> : null}
//                       <div className="mt-3 grid gap-1 sm:grid-cols-3">
//                         <button type="button" className="btn-secondary min-h-11" onClick={() => generateOtpMutation.mutate({ employee, tripType: "PICKUP", otpPurpose: employee.pickupOtpStatus === "VERIFIED" ? "END" : "START" })} disabled={!canUseOtp(employee, "PICKUP") || generateOtpMutation.isPending || (employee.pickupOtpStatus === "VERIFIED" && (employee.endPickupOtpStatus === "ACTIVE" || employee.endPickupOtpStatus === "GENERATED" || generatedEndOtpIds.has(`${employee.id}:PICKUP`)))}>
//                           <KeyRound size={17} />
//                           {employee.pickupOtpStatus === "VERIFIED" ? "Send End Pickup OTP" : "Send Pickup OTP"}
//                         </button>
//                         <button type="button" className="btn-secondary min-h-11" onClick={() => generateOtpMutation.mutate({ employee, tripType: "DROP", otpPurpose: employee.dropOtpStatus === "VERIFIED" ? "END" : "START" })} disabled={!canUseOtp(employee, "DROP") || generateOtpMutation.isPending || (employee.dropOtpStatus === "VERIFIED" && (employee.endDropOtpStatus === "ACTIVE" || employee.endDropOtpStatus === "GENERATED" || generatedEndOtpIds.has(`${employee.id}:DROP`)))}>
//                           <KeyRound size={17} />
//                           {employee.dropOtpStatus === "VERIFIED" ? "Send End Drop OTP" : "Send Drop OTP"}
//                         </button>
//                         <button
//                           type="button"
//                           className="btn-secondary min-h-11"
//                           onClick={() => {
//                             const otp = nextOtp(employee, generatedEndOtpIds);
//                             if (otp) setOtpModal(otp);
//                           }}
//                           disabled={
//                             !employee.rosterStatusImported ||
//                             !nextOtp(employee, generatedEndOtpIds) ||
//                             (employee.transportRequestStatus === "APPROVED" && employee.transportRequestType === "PICKUP_DISCONTINUATION") ||
//                             employee.calledInformed ||
//                             verifyOtpMutation.isPending
//                           }
//                         >
//                           <CheckCircle2 size={17} />
//                           Verify OTP
//                         </button>
//                         <button className="btn-danger min-h-11 sm:col-span-3" onClick={() => setInformedModal({ employee })} disabled={employee.rosterStatus !== "P" || employee.calledInformed || employee.transportStatus === "NCNS"}>
//                           <PhoneCall size={17} />
//                           Employee Called / Informed
//                         </button>
//                       </div>
//                     </div>
//                   );
//                 })}
//               </div>
//             </article>
//             );
//           })
//          )}
//       </div>

//       {otpModal ? (
//         <div className="fixed inset-0 z-50 grid place-items-end bg-ink/40 p-0 sm:place-items-center sm:p-4">
//           <form
//             className="w-full rounded-t-md bg-white p-5 shadow-xl sm:max-w-md sm:rounded-md"
//             onSubmit={(event) => {
//               event.preventDefault();
//               verifyOtpMutation.mutate({ ...otpModal, code: otp, locationText: manualLocation });
//             }}
//           >
//             <h2 className="text-lg font-bold text-ink">Verify {otpModal.tripType.toLowerCase()} OTP</h2>
//             <p className="mt-1 text-sm text-steel">{otpModal.employee.employee.name}</p>
//             <div className="mt-4 grid gap-3">
//               <label className="grid gap-1">
//                 <span className="label">OTP</span>
//                 <input className="field min-h-14 text-lg font-semibold tracking-widest" value={otp} onChange={(event) => setOtp(event.target.value)} inputMode="numeric" autoFocus />
//               </label>
//               <label className="grid gap-1">
//                 <span className="label">Manual location if GPS is unavailable</span>
//                 <input className="field min-h-12" value={manualLocation} onChange={(event) => setManualLocation(event.target.value)} placeholder="Current stop or area" />
//               </label>
//             </div>
//             <div className="mt-5 grid grid-cols-2 gap-2">
//               <button type="button" className="btn-secondary min-h-12" onClick={() => setOtpModal(null)}>
//                 Cancel
//               </button>
//               <button className="btn-primary min-h-12" disabled={verifyOtpMutation.isPending || !otp.trim()}>
//                 Verify
//               </button>
//             </div>
//           </form>
//         </div>
//       ) : null}

//       {informedModal ? (
//         <div className="fixed inset-0 z-50 grid place-items-end bg-ink/40 p-0 sm:place-items-center sm:p-4">
//           <form
//             className="w-full rounded-t-md bg-white p-5 shadow-xl sm:max-w-md sm:rounded-md"
//             onSubmit={(event) => {
//               event.preventDefault();
//               informedMutation.mutate({ employee: informedModal.employee, reasonValue: reason, commentValue: comment });
//             }}
//           >
//             <h2 className="text-lg font-bold text-ink">Employee Called / Informed</h2>
//             <p className="mt-1 text-sm text-steel">{informedModal.employee.employee.name}</p>
//             <div className="mt-4 grid gap-3">
//               <label className="grid gap-1">
//                 <span className="label">Reason</span>
//                 <input className="field min-h-12" value={reason} onChange={(event) => setReason(event.target.value)} autoFocus />
//               </label>
//               <label className="grid gap-1">
//                 <span className="label">Comment</span>
//                 <textarea className="field min-h-24 resize-y" value={comment} onChange={(event) => setComment(event.target.value)} />
//               </label>
//             </div>
//             <div className="mt-5 grid grid-cols-2 gap-2">
//               <button type="button" className="btn-secondary min-h-12" onClick={() => setInformedModal(null)}>
//                 Cancel
//               </button>
//               <button className="btn-primary min-h-12" disabled={informedMutation.isPending || !reason.trim()}>
//                 Save
//               </button>
//             </div>
//           </form>
//         </div>
//       ) : null}
//     </section>
//   );
// };




import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Car, CheckCircle2, Clock3, KeyRound, MapPinned, PhoneCall, Play, Square } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { ApiClientError } from "../api/client";
import { useAuth } from "../features/auth/AuthProvider";
import { rostersApi } from "../features/rosters/rostersApi";
import { transportApi, type LocationPayload, type OtpPurpose, type TripType } from "../features/transport/transportApi";
import type { DashboardEmployee, DriverDashboardGroup } from "../types/api";
import { formatDate, formatDateTime } from "../utils/format";

const todayKey = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};
const rosterDateKey = (value: string | Date) => {
  const date = value instanceof Date ? value : new Date(value);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const actionError = (error: unknown, fallback: string) => (error instanceof ApiClientError ? error.message : fallback);

const badgeClass = (status?: string) => {
  if (status === "P" || status === "COMPLETED" || status === "VERIFIED") return "bg-emerald-50 text-emerald-700";
  if (status === "NCNS" || status === "FAILED") return "bg-red-50 text-red-700";
  if (status === "L" || status === "WO" || status === "NOT_REQUIRED") return "bg-slate-100 text-slate-700";
  return "bg-blue-100 text-blue-800";
};

const requestOutcome = (employee: DashboardEmployee) => {
  const requestType = employee.transportRequestType;
  const requestStatus = employee.transportRequestStatus;
  const exceptionNote = employee.exceptionReason?.toLowerCase() ?? "";

  const isApproved = requestStatus === "APPROVED";
  if (!isApproved) return null;

  if (employee.transportStatus === "CAB_ARRANGED" || requestType === "CAB_REASSIGNMENT") {
    return {
      label: "Reassign Cab",
      className: "bg-amber-100 text-amber-700",
    };
  }

  if (requestType === "PICKUP_DISCONTINUATION" || exceptionNote.includes("pickup discontinuation")) {
    return {
      label: "No Pickup",
      className: "bg-red-50 text-red-700",
    };
  }

  if (exceptionNote.includes("reassign")) {
    return {
      label: "Reassign Cab",
      className: "bg-amber-100 text-amber-700",
    };
  }

  return {
    label: "Request Approved",
    className: "bg-blue-100 text-blue-800",
  };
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
  otpPurpose: OtpPurpose;
}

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

const canUseOtp = (employee: DashboardEmployee, tripType: TripType) => {
  if (!employee.rosterStatusImported) return false;
  const startStatus = tripType === "PICKUP" ? employee.pickupOtpStatus : employee.dropOtpStatus;
  const endStatus = tripType === "PICKUP" ? employee.endPickupOtpStatus : employee.endDropOtpStatus;
  if (startStatus === "VERIFIED") {
    return endStatus !== "VERIFIED" && !employee.calledInformed && employee.transportStatus !== "NCNS";
  }

  const approvedPickupDiscontinuation =
    employee.transportRequestStatus === "APPROVED" && employee.transportRequestType === "PICKUP_DISCONTINUATION";
  if (approvedPickupDiscontinuation) return false;

  const approvedCabReassign =
    (employee.transportRequestStatus === "APPROVED" && employee.transportRequestType === "CAB_REASSIGNMENT");
  if (approvedCabReassign) {
    return !employee.calledInformed && employee.transportStatus !== "NCNS";
  }
  const transportActive = employee.rosterStatus === "P";
  if (!transportActive || employee.calledInformed || employee.transportStatus === "NCNS") return false;
  return tripType === "PICKUP"
    ? employee.pickupOtpStatus !== "VERIFIED"
    : employee.dropOtpStatus !== "VERIFIED";
};

const nextOtp = (employee: DashboardEmployee, generatedEndOtpIds: Set<string>): OtpModalState | null => {
  if (employee.pickupOtpStatus === "GENERATED") return { employee, tripType: "PICKUP", otpPurpose: "START" };
  if (employee.pickupOtpStatus === "VERIFIED" && (employee.endPickupOtpStatus === "ACTIVE" || employee.endPickupOtpStatus === "GENERATED" || generatedEndOtpIds.has(`${employee.id}:PICKUP`))) {
    return { employee, tripType: "PICKUP", otpPurpose: "END" };             
  }
  if (employee.dropOtpStatus === "GENERATED") return { employee, tripType: "DROP", otpPurpose: "START" };
  if (employee.dropOtpStatus === "VERIFIED" && (employee.endDropOtpStatus === "ACTIVE" || employee.endDropOtpStatus === "GENERATED" || generatedEndOtpIds.has(`${employee.id}:DROP`))) {
    return { employee, tripType: "DROP", otpPurpose: "END" };
  }
  return null;
};

export const DriverDashboard = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [rosterDate, setRosterDate] = useState(todayKey());
  const [pageError, setPageError] = useState<string | null>(null);
  const [pageMessage, setPageMessage] = useState<string | null>(null);
  const [otpModal, setOtpModal] = useState<OtpModalState | null>(null);
  const [generatedEndOtpIds, setGeneratedEndOtpIds] = useState<Set<string>>(new Set());
  const [informedModal, setInformedModal] = useState<InformedModalState | null>(null);
  const [otp, setOtp] = useState("");
  const [manualLocation, setManualLocation] = useState("");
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

  const refreshDashboard = () => queryClient.refetchQueries({ queryKey: ["driver-dashboard"] });

  const tripMutation = useMutation({
    mutationFn: ({ group, tripType, mode }: { group: DriverDashboardGroup; tripType: TripType; mode: "START" | "END" }) =>
      mode === "START" ? transportApi.startTrip(tripPayload(group, tripType)) : transportApi.endTrip(tripPayload(group, tripType)),
    onMutate: (variables) => {
      console.log("[DriverDashboard] trip button clicked", {
        mode: variables.mode,
        tripType: variables.tripType,
        rosterDate: variables.group.rosterDate,
        shiftId: variables.group.shiftId,
        cabId: variables.group.cabId,
        routeId: variables.group.routeId,
      });
    },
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
    mutationFn: ({ employee, tripType, otpPurpose }: OtpModalState) => transportApi.generateOtp({ assignmentId: employee.id, tripType, otpPurpose }),
    onMutate: (variables) => {
      console.log("[DriverDashboard] OTP button clicked", {
        tripType: variables.tripType,
        otpPurpose: variables.otpPurpose,
        assignmentId: variables.employee.id,
        employeeId: variables.employee.employee.id,
        employeeEmail: variables.employee.employee.email,
        employeeName: variables.employee.employee.name,
      });
    },
    onSuccess: async (data, variables) => {
      if (!data.otp?.emailSent) {
        setPageMessage(null);
        setPageError("OTP was generated but the email was not accepted by the mail server.");
        return;
      }
      if (variables.otpPurpose === "END") {
        setGeneratedEndOtpIds((current) => new Set(current).add(`${variables.employee.id}:${variables.tripType}`));
      }
      setPageMessage(`${variables.otpPurpose === "END" ? "End " : ""}${variables.tripType === "PICKUP" ? "Pickup" : "Drop"} OTP sent successfully to employee's email.`);
      setPageError(null);
      await refreshDashboard();
    },
    onError: (error) => {
      setPageMessage(null);
      setPageError(actionError(error, "OTP could not be sent. Please try again."));
    },
  });

  const verifyOtpMutation = useMutation({
    mutationFn: async ({ employee, tripType, otpPurpose, code, locationText }: OtpModalState & { code: string; locationText: string }) => {
      let location: LocationPayload | undefined;
      try {
        location = await getPosition();
      } catch {
        if (!locationText.trim()) {
          throw new Error("Enter a manual location when GPS is unavailable.");
        }
        location = { locationText: locationText.trim(), timestamp: new Date().toISOString() };
      }
      return transportApi.verifyOtp({ assignmentId: employee.id, tripType, otpPurpose, otp: code, location });
    },
    onSuccess: async (_data, variables) => {
      setPageError(null);
      setPageMessage(`${variables.otpPurpose === "END" ? "End " : ""}${variables.tripType === "PICKUP" ? "Pickup" : "Drop"} OTP verified for ${variables.employee.employee.name}.`);
      setOtpModal(null);
      setOtp("");
      setManualLocation("");
      if (variables.otpPurpose === "END") {
        setGeneratedEndOtpIds((current) => {
          const next = new Set(current);
          next.delete(`${variables.employee.id}:${variables.tripType}`);
          return next;
        });    
      }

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
  const approvedReassignEmployees = useMemo(
    () =>
      groups.flatMap((group) =>
        group.employees.filter(
          (employee) =>
            employee.transportRequestStatus === "APPROVED" && employee.transportRequestType === "CAB_REASSIGNMENT",
        ),
      ),
    [groups],
  );
  const approvedNoPickupEmployees = useMemo(
    () =>
      groups.flatMap((group) =>
        group.employees.filter(
          (employee) =>
            employee.transportRequestStatus === "APPROVED" && employee.transportRequestType === "PICKUP_DISCONTINUATION",
        ),
      ),
    [groups],
  );

  useEffect(() => {
    if (!rosterQuery.data) return;
    console.log("[DriverDashboard] rosterDate", rosterDate, "groups", rosterQuery.data);
    console.table(
      groups.flatMap((group) =>
        group.employees.map((employee) => ({
          rosterDate: group.rosterDate,
          employee: employee.employee.name,
          requestType: employee.transportRequestType ?? "-",
          requestStatus: employee.transportRequestStatus ?? "-",
          transportStatus: employee.transportStatus ?? "-",
          exceptionReason: employee.exceptionReason ?? "-",
        })),
      ),
    );
    console.log("[DriverDashboard] approved cab reassign employees", approvedReassignEmployees);
  }, [approvedReassignEmployees, rosterDate, rosterQuery.data]);

  return (
    <section className="mx-auto max-w-3xl space-y-5">
      {/* Header — light blue banner matching reference */}
      <div className="relative overflow-hidden rounded-xl border border-blue-200 bg-blue-50 px-5 py-6 text-blue-950 shadow-sm sm:px-6">
        <div className="relative flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">Driver</p>
            <h1 className="mt-2 text-3xl font-bold text-blue-950">Welcome, {user?.name}</h1>
          </div>
          <label className="grid gap-1 text-sm font-bold text-blue-950">
            Roster Date
            <input className="field min-h-12 border-blue-300 bg-blue-50 text-ink text-base font-bold focus:border-blue-500" type="date" value={rosterDate} onChange={(event) => setRosterDate(event.target.value)} />
          </label>
        </div>
      </div>

      {/* Stat card */}
      <div className="rounded-xl border border-blue-200 bg-white p-5 shadow-sm">
        <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-blue-100 text-blue-700"><Car size={21} /></div>
        <p className="mt-4 text-sm font-bold text-steel">{formatDate(rosterDate)}</p>
        <p className="mt-1 text-xl font-bold text-ink">
          {totalEmployees > 0 ? `${totalEmployees} assigned employee${totalEmployees === 1 ? "" : "s"}` : "No assigned transport"}
        </p>
      </div>

      {approvedReassignEmployees.length > 0 ? (
        <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-bold text-amber-800">
          <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
          <span>
            Reassign Cab available for {approvedReassignEmployees.map((employee) => employee.employee.name).join(", ")}.
          </span>
        </div>
      ) : null}

      {approvedNoPickupEmployees.length > 0 ? (
        <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
          <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
          <span>
            No Pickup approved for {approvedNoPickupEmployees.map((employee) => employee.employee.name).join(", ")}.
          </span>
        </div>
      ) : null}

      {pageError ? (
        <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          {pageError}
        </div>
      ) : null}
      {pageMessage ? (
        <div className="flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700">
          <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
          {pageMessage}
        </div>
      ) : null}

      <div className="space-y-4">
        {rosterQuery.isLoading ? (
          <div className="rounded-md border border-blue-200 bg-white p-4 text-sm font-bold text-steel">Loading your roster...</div>
        ) : groups.length === 0 ? (
          <div className="rounded-md border border-blue-200 bg-white p-5 text-sm font-bold text-steel">No published roster assignments were found for this date.</div>
        ) : (
          groups.map((group) => {
            const rosterUploaded = group.employees.every((employee) => employee.rosterStatusImported);
            return (
            <article key={`${group.rosterDate}-${group.shiftId}-${group.cabId}-${group.routeId}`} className="overflow-hidden rounded-xl border border-blue-200 bg-white shadow-sm">
              <div className="border-b border-blue-100 bg-blue-50/60 p-3">
                <p className="text-xs font-bold uppercase tracking-wide text-blue-700">Transport Group</p>
                <h2 className="mt-1 text-xl font-bold text-ink">{formatDate(group.rosterDate)}</h2>
                <div className="mt-2 grid gap-1 text-sm font-bold text-steel sm:grid-cols-3">
                  <p>Cab: <span className="font-bold text-ink">{group.cab.cabNumber}</span></p>
                  <p>Route: <span className="font-bold text-ink">{group.route.routeCode}</span></p>
                  <p>Shift: <span className="font-bold text-ink">{group.shift.shiftName}</span></p>
                </div>
              </div>

              <div className="grid gap-2 p-3 sm:grid-cols-2">
                <button
                  type="button"
                  className="inline-flex items-center justify-center gap-2 rounded-md bg-blue-700 px-4 min-h-12 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800 disabled:opacity-60"
                  onClick={() => tripMutation.mutate({ group, tripType: "PICKUP", mode: "START" })}
                  disabled={!rosterUploaded || tripMutation.isPending || ((group as any).pickupTripStatus ?? "NOT_STARTED") !== "NOT_STARTED"}
                >
                  <Play size={18} />
                  Start Pickup
                </button>
                <button
                  type="button"
                  className="btn-secondary min-h-12 font-bold"
                  onClick={() => tripMutation.mutate({ group, tripType: "PICKUP", mode: "END" })}
                  disabled={!rosterUploaded || tripMutation.isPending || ((group as any).pickupTripStatus ?? "NOT_STARTED") !== "IN_PROGRESS"}
                >
                  <Square size={18} />
                  End Pickup
                </button>
                <button
                  type="button"
                  className="inline-flex items-center justify-center gap-2 rounded-md bg-blue-700 px-4 min-h-12 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800 disabled:opacity-60"
                  onClick={() => tripMutation.mutate({ group, tripType: "DROP", mode: "START" })}
                  disabled={!rosterUploaded || tripMutation.isPending || ((group as any).dropTripStatus ?? "NOT_STARTED") !== "NOT_STARTED"}
                >
                  <Play size={18} />
                  Start Drop
                </button>
                <button
                  type="button"
                  className="btn-secondary min-h-12 font-bold"
                  onClick={() => tripMutation.mutate({ group, tripType: "DROP", mode: "END" })}
                  disabled={!rosterUploaded || tripMutation.isPending || ((group as any).dropTripStatus ?? "NOT_STARTED") !== "IN_PROGRESS"}
                >
                  <Square size={18} />
                  End Drop   
                </button>
              </div>

              <div className="grid gap-3 px-3 pb-3">
                {group.employees.map((employee, index) => {
                  const outcome = requestOutcome(employee);
                  const visibleTransportStatus =
                    employee.transportStatus === "CAB_ARRANGED" && employee.transportRequestStatus !== "APPROVED"
                      ? undefined
                      : employee.transportStatus;
                  const topBadgeLabel = outcome?.label ?? visibleTransportStatus ?? employee.rosterStatus ?? employee.status;
                  const topBadgeClass = outcome?.className ?? badgeClass(visibleTransportStatus ?? employee.rosterStatus ?? employee.status);
                  return (
                    <div key={employee.id} className="rounded-lg border border-blue-200 border-l-4 border-l-blue-700 bg-white p-3 shadow-sm">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-bold text-ink text-base">
                            {index + 1}. {employee.employee.name}
                          </p>
                          <p className="text-sm font-bold text-steel">{employee.employee.employeeId}</p>
                        </div>
                        <div className="flex flex-wrap justify-end gap-2">
                          <span className={`rounded-full px-2 py-1 text-sm font-bold ${topBadgeClass}`}>{topBadgeLabel}</span>
                        </div>
                      </div>
                      <div className="mt-2 grid gap-1 text-sm font-bold text-steel">
                        <p>
                          <Clock3 size={15} className="mr-1 inline text-blue-700" /> Pickup:{" "}
                          <span className="font-bold text-ink">{formatDateTime(employee.pickupDateTime)}</span>
                        </p>
                        <p>
                          <MapPinned size={15} className="mr-1 inline text-blue-700" /> {employee.pickupLocation}
                        </p>
                        <p>
                          Drop: <span className="font-bold text-ink">{formatDateTime(employee.dropDateTime)}</span>
                        </p>
                        <p>
                          Roster:{" "}
                          <span className="font-bold text-ink">
                            {employee.rosterStatusImported ? employee.rosterStatus ?? "-" : "-"}
                          </span>
                        </p>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1">
                        <span className={`rounded-full px-2 py-1 text-sm font-bold ${badgeClass(employee.pickupOtpStatus)}`}>Pickup OTP {employee.pickupOtpStatus ?? "-"}</span>
                        <span className={`rounded-full px-2 py-1 text-sm font-bold ${badgeClass(employee.dropOtpStatus)}`}>Drop OTP {employee.dropOtpStatus ?? "-"}</span>
                      </div>
                      {employee.transportRequestType || employee.transportRequestStatus ? (
                        <div className="mt-2 flex flex-wrap gap-2 text-sm font-bold">
                          <span className="rounded-full bg-slate-100 px-2 py-1 font-bold text-slate-700">
                            Request {employee.transportRequestType === "CAB_REASSIGNMENT" ? "Reassign Cab" : employee.transportRequestType ?? "-"}
                          </span>
                          <span className="rounded-full bg-slate-100 px-2 py-1 font-bold text-slate-700">
                            Status {employee.transportRequestStatus ?? "-"}
                          </span>
                        </div>
                      ) : null}
                      {employee.transportRequestType === "CAB_REASSIGNMENT" && employee.transportRequestStatus === "APPROVED" ? (
                        <div className="mt-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-bold text-amber-800">
                          Reassign Cab approved for this employee.
                        </div>
                      ) : null}
                      {employee.transportRequestType === "PICKUP_DISCONTINUATION" && employee.transportRequestStatus === "APPROVED" ? (
                        <div className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm font-bold text-red-700">
                          No Pickup approved for this employee.
                        </div>
                      ) : null}
                      {employee.exceptionReason ? <p className="mt-3 rounded-md bg-blue-50 p-3 text-sm font-bold text-steel">{employee.exceptionReason}</p> : null}
                      <div className="mt-3 grid gap-1 sm:grid-cols-3">
                        <button type="button" className="btn-secondary min-h-11 font-bold" onClick={() => generateOtpMutation.mutate({ employee, tripType: "PICKUP", otpPurpose: employee.pickupOtpStatus === "VERIFIED" ? "END" : "START" })} disabled={!canUseOtp(employee, "PICKUP") || generateOtpMutation.isPending || (employee.pickupOtpStatus === "VERIFIED" && (employee.endPickupOtpStatus === "ACTIVE" || employee.endPickupOtpStatus === "GENERATED" || generatedEndOtpIds.has(`${employee.id}:PICKUP`)))}>
                          <KeyRound size={17} />
                          {employee.pickupOtpStatus === "VERIFIED" ? "Send End Pickup OTP" : "Send Pickup OTP"}
                        </button>
                        <button type="button" className="btn-secondary min-h-11 font-bold" onClick={() => generateOtpMutation.mutate({ employee, tripType: "DROP", otpPurpose: employee.dropOtpStatus === "VERIFIED" ? "END" : "START" })} disabled={!canUseOtp(employee, "DROP") || generateOtpMutation.isPending || (employee.dropOtpStatus === "VERIFIED" && (employee.endDropOtpStatus === "ACTIVE" || employee.endDropOtpStatus === "GENERATED" || generatedEndOtpIds.has(`${employee.id}:DROP`)))}>
                          <KeyRound size={17} />
                          {employee.dropOtpStatus === "VERIFIED" ? "Send End Drop OTP" : "Send Drop OTP"}
                        </button>
                        <button
                          type="button"
                          className="btn-secondary min-h-11 font-bold"
                          onClick={() => {
                            const otp = nextOtp(employee, generatedEndOtpIds);
                            if (otp) setOtpModal(otp);
                          }}
                          disabled={
                            !employee.rosterStatusImported ||
                            !nextOtp(employee, generatedEndOtpIds) ||
                            (employee.transportRequestStatus === "APPROVED" && employee.transportRequestType === "PICKUP_DISCONTINUATION") ||
                            employee.calledInformed ||
                            verifyOtpMutation.isPending
                          }
                        >
                          <CheckCircle2 size={17} />
                          Verify OTP
                        </button>
                        <button className="btn-danger min-h-11 font-bold sm:col-span-3" onClick={() => setInformedModal({ employee })} disabled={employee.rosterStatus !== "P" || employee.calledInformed || employee.transportStatus === "NCNS"}>
                          <PhoneCall size={17} />
                          Employee Called / Informed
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

      {otpModal ? (
        <div className="fixed inset-0 z-50 grid place-items-end bg-blue-950/40 p-0 sm:place-items-center sm:p-4">
          <form
            className="w-full rounded-t-md bg-white p-5 shadow-xl sm:max-w-md sm:rounded-md"
            onSubmit={(event) => {
              event.preventDefault();
              verifyOtpMutation.mutate({ ...otpModal, code: otp, locationText: manualLocation });
            }}
          >
            <h2 className="text-lg font-bold text-ink">Verify {otpModal.tripType.toLowerCase()} OTP</h2>
            <p className="mt-1 text-sm font-bold text-steel">{otpModal.employee.employee.name}</p>
            <div className="mt-4 grid gap-3">
              <label className="grid gap-1">
                <span className="label font-bold">OTP</span>
                <input className="field min-h-14 text-lg font-bold tracking-widest" value={otp} onChange={(event) => setOtp(event.target.value)} inputMode="numeric" autoFocus />
              </label>
              <label className="grid gap-1">
                <span className="label font-bold">Manual location if GPS is unavailable</span>
                <input className="field min-h-12 font-bold" value={manualLocation} onChange={(event) => setManualLocation(event.target.value)} placeholder="Current stop or area" />
              </label>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <button type="button" className="btn-secondary min-h-12 font-bold" onClick={() => setOtpModal(null)}>
                Cancel
              </button>
              <button className="inline-flex items-center justify-center gap-2 rounded-md bg-blue-700 px-4 min-h-12 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800 disabled:opacity-60" disabled={verifyOtpMutation.isPending || !otp.trim()}>
                Verify
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {informedModal ? (
        <div className="fixed inset-0 z-50 grid place-items-end bg-blue-950/40 p-0 sm:place-items-center sm:p-4">
          <form
            className="w-full rounded-t-md bg-white p-5 shadow-xl sm:max-w-md sm:rounded-md"
            onSubmit={(event) => {
              event.preventDefault();
              informedMutation.mutate({ employee: informedModal.employee, reasonValue: reason, commentValue: comment });
            }}
          >
            <h2 className="text-lg font-bold text-ink">Employee Called / Informed</h2>
            <p className="mt-1 text-sm font-bold text-steel">{informedModal.employee.employee.name}</p>
            <div className="mt-4 grid gap-3">
              <label className="grid gap-1">
                <span className="label font-bold">Reason</span>
                <input className="field min-h-12 font-bold" value={reason} onChange={(event) => setReason(event.target.value)} autoFocus />
              </label>
              <label className="grid gap-1">
                <span className="label font-bold">Comment</span>
                <textarea className="field min-h-24 resize-y font-bold" value={comment} onChange={(event) => setComment(event.target.value)} />
              </label>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <button type="button" className="btn-secondary min-h-12 font-bold" onClick={() => setInformedModal(null)}>
                Cancel
              </button>
              <button className="inline-flex items-center justify-center gap-2 rounded-md bg-blue-700 px-4 min-h-12 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800 disabled:opacity-60" disabled={informedMutation.isPending || !reason.trim()}>
                Save
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </section>
  );
};
    
