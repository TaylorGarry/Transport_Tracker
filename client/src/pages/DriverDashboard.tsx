// import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
// import {
//   AlertCircle,
//   Car,
//   CheckCircle2,
//   Clock3,
//   KeyRound,
//   MapPinned,
//   PhoneCall,
//   Play,
//   Square,
//   X,
// } from "lucide-react";
// import { useEffect, useMemo, useState } from "react";
// import { ApiClientError } from "../api/client";
// import { useAuth } from "../features/auth/AuthProvider";
// import { rostersApi } from "../features/rosters/rostersApi";
// import {
//   transportApi,
//   type LocationPayload,
//   type OtpPurpose,
//   type TripType,
// } from "../features/transport/transportApi";
// import type { DashboardEmployee, DriverDashboardGroup } from "../types/api";
// import { formatDate, formatDateTime } from "../utils/format";

// /* =========================================================
//    HELPERS (UNCHANGED LOGIC)
// ========================================================= */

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

// const actionError = (error: unknown, fallback: string) =>
//   error instanceof ApiClientError ? error.message : fallback;

// const badgeClass = (status?: string) => {
//   if (status === "P" || status === "COMPLETED" || status === "VERIFIED")
//     return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200";
//   if (status === "NCNS" || status === "FAILED")
//     return "bg-red-50 text-red-700 ring-1 ring-red-200";
//   if (status === "L" || status === "WO" || status === "NOT_REQUIRED")
//     return "bg-slate-100 text-slate-700 ring-1 ring-slate-200";
//   return "bg-blue-100 text-blue-800 ring-1 ring-blue-200";
// };

// const requestOutcome = (employee: DashboardEmployee) => {
//   const requestType = employee.transportRequestType;
//   const requestStatus = employee.transportRequestStatus;
//   const exceptionNote = employee.exceptionReason?.toLowerCase() ?? "";

//   const isApproved = requestStatus === "APPROVED";
//   if (!isApproved) return null;

//   if (employee.transportStatus === "CAB_ARRANGED" || requestType === "CAB_REASSIGNMENT") {
//     return { label: "Reassign Cab", className: "bg-amber-100 text-amber-800 ring-1 ring-amber-200" };
//   }

//   if (requestType === "PICKUP_DISCONTINUATION" || exceptionNote.includes("pickup discontinuation")) {
//     return { label: "No Pickup", className: "bg-red-50 text-red-700 ring-1 ring-red-200" };
//   }

//   if (exceptionNote.includes("reassign")) {
//     return { label: "Reassign Cab", className: "bg-amber-100 text-amber-800 ring-1 ring-amber-200" };
//   }

//   return { label: "Request Approved", className: "bg-blue-100 text-blue-800 ring-1 ring-blue-200" };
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
//     employee.transportRequestStatus === "APPROVED" &&
//     employee.transportRequestType === "PICKUP_DISCONTINUATION";
//   if (approvedPickupDiscontinuation) return false;

//   const approvedCabReassign =
//     employee.transportRequestStatus === "APPROVED" &&
//     employee.transportRequestType === "CAB_REASSIGNMENT";
//   if (approvedCabReassign) {
//     return !employee.calledInformed && employee.transportStatus !== "NCNS";
//   }
//   const transportActive = employee.rosterStatus === "P";
//   if (!transportActive || employee.calledInformed || employee.transportStatus === "NCNS") return false;
//   return tripType === "PICKUP"
//     ? employee.pickupOtpStatus !== "VERIFIED"
//     : employee.dropOtpStatus !== "VERIFIED";
// };

// const nextOtp = (
//   employee: DashboardEmployee,
//   generatedEndOtpIds: Set<string>,
// ): OtpModalState | null => {
//   if (employee.pickupOtpStatus === "GENERATED")
//     return { employee, tripType: "PICKUP", otpPurpose: "START" };
//   if (
//     employee.endPickupOtpStatus === "ACTIVE" ||
//     employee.endPickupOtpStatus === "GENERATED" ||
//     generatedEndOtpIds.has(`${employee.id}:PICKUP`)
//   ) {
//     return { employee, tripType: "PICKUP", otpPurpose: "END" };
//   }
//   if (employee.dropOtpStatus === "GENERATED")
//     return { employee, tripType: "DROP", otpPurpose: "START" };
//   if (
//     employee.endDropOtpStatus === "ACTIVE" ||
//     employee.endDropOtpStatus === "GENERATED" ||
//     generatedEndOtpIds.has(`${employee.id}:DROP`)
//   ) {
//     return { employee, tripType: "DROP", otpPurpose: "END" };
//   }
//   return null;
// };

// /* =========================================================
//    COMPONENT
// ========================================================= */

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
//     mutationFn: ({
//       group,
//       tripType,
//       mode,
//     }: {
//       group: DriverDashboardGroup;
//       tripType: TripType;
//       mode: "START" | "END";
//     }) =>
//       mode === "START"
//         ? transportApi.startTrip(tripPayload(group, tripType))
//         : transportApi.endTrip(tripPayload(group, tripType)),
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
//       setPageMessage(
//         `${variables.tripType === "PICKUP" ? "Pickup" : "Drop"} ${
//           variables.mode === "START" ? "started" : "ended"
//         }.`,
//       );
//       await refreshDashboard();
//     },
//     onError: (error) => {
//       setPageMessage(null);
//       setPageError(actionError(error, "Trip action failed."));
//     },
//   });

//   const generateOtpMutation = useMutation({
//     mutationFn: ({ employee, tripType, otpPurpose }: OtpModalState) =>
//       transportApi.generateOtp({ assignmentId: employee.id, tripType, otpPurpose }),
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
//       if (data.otp?.emailSent === false) {
//         setPageMessage(null);
//         if (variables.otpPurpose === "END") {
//           setGeneratedEndOtpIds((current) =>
//             new Set(current).add(`${variables.employee.id}:${variables.tripType}`),
//           );
//         }
//         setPageError(null);
//         setPageMessage("An active OTP was already sent. Use the code from the latest OTP email; no new email was sent.");
//         await refreshDashboard();
//         return;
//       }
//       if (variables.otpPurpose === "END") {
//         setGeneratedEndOtpIds((current) =>
//           new Set(current).add(`${variables.employee.id}:${variables.tripType}`),
//         );
//       }
//       setPageMessage(
//         `${variables.otpPurpose === "END" ? "End " : ""}${
//           variables.tripType === "PICKUP" ? "Pickup" : "Drop"
//         } OTP sent successfully to employee's email.`,
//       );
//       setPageError(null);
//       await refreshDashboard();
//     },
//     onError: (error) => {
//       setPageMessage(null);
//       setPageError(actionError(error, "OTP could not be sent. Please try again."));
//     },
//   });

//   const verifyOtpMutation = useMutation({
//     mutationFn: async ({
//       employee,
//       tripType,
//       otpPurpose,
//       code,
//       locationText,
//     }: OtpModalState & { code: string; locationText: string }) => {
//       let location: LocationPayload | undefined;
//       try {
//         location = await getPosition();
//       } catch {
//         if (!locationText.trim()) {
//           throw new Error("Enter a manual location when GPS is unavailable.");
//         }
//         location = { locationText: locationText.trim(), timestamp: new Date().toISOString() };
//       }
//       return transportApi.verifyOtp({
//         assignmentId: employee.id,
//         tripType,
//         otpPurpose,
//         otp: code,
//         location,
//       });
//     },
//     onSuccess: async (_data, variables) => {
//       setPageError(null);
//       setPageMessage(
//         `${variables.otpPurpose === "END" ? "End " : ""}${
//           variables.tripType === "PICKUP" ? "Pickup" : "Drop"
//         } OTP verified for ${variables.employee.employee.name}.`,
//       );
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
//     mutationFn: ({
//       employee,
//       reasonValue,
//       commentValue,
//     }: {
//       employee: DashboardEmployee;
//       reasonValue: string;
//       commentValue: string;
//     }) =>
//       transportApi.employeeInformed({
//         assignmentId: employee.id,
//         reason: reasonValue,
//         comment: commentValue,
//       }),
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
//   const totalEmployees = useMemo(
//     () => groups.reduce((total, group) => total + group.employees.length, 0),
//     [groups],
//   );
//   const approvedReassignEmployees = useMemo(
//     () =>
//       groups.flatMap((group) =>
//         group.employees.filter(
//           (employee) =>
//             employee.transportRequestStatus === "APPROVED" &&
//             employee.transportRequestType === "CAB_REASSIGNMENT",
//         ),
//       ),
//     [groups],
//   );
//   const approvedNoPickupEmployees = useMemo(
//     () =>
//       groups.flatMap((group) =>
//         group.employees.filter(
//           (employee) =>
//             employee.transportRequestStatus === "APPROVED" &&
//             employee.transportRequestType === "PICKUP_DISCONTINUATION",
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
//     <section
//       className="
//         mx-auto w-full max-w-3xl
//         space-y-3 sm:space-y-4
//         px-3 py-3 sm:px-4 sm:py-4 lg:px-0
//         pb-[env(safe-area-inset-bottom)]
//       "
//     >
//       {/* =========================================================
//           HEADER — Sticky on mobile for quick date change
//       ========================================================= */}
//       <div
//         className="
//           sticky top-0 z-30 -mx-3 mb-1
//           overflow-hidden rounded-none border-b border-blue-200 bg-blue-50
//           px-4 py-4 text-blue-950 shadow-sm
//           sm:static sm:mx-0 sm:mb-0 sm:rounded-xl sm:border sm:px-6 sm:py-6
//         "
//       >
//         <div className="relative flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
//           <div className="min-w-0">
//             <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-blue-700 sm:text-xs">
//               Driver
//             </p>
//             <h1 className="mt-1 truncate text-xl font-bold text-blue-950 sm:mt-2 sm:text-3xl">
//               Welcome, {user?.name}
//             </h1>
//           </div>
//           <label className="grid w-full gap-1 text-xs font-bold text-blue-950 sm:w-auto sm:min-w-[200px] sm:text-sm">
//             Roster Date
//             <input
//               className="
//                 field min-h-11 w-full rounded-lg border border-blue-300 bg-white
//                 px-3 text-base font-bold text-ink
//                 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/20
//                 sm:min-h-12 sm:text-sm
//               "
//               type="date"
//               value={rosterDate}
//               onChange={(event) => setRosterDate(event.target.value)}
//             />
//           </label>
//         </div>
//       </div>

//       {/* =========================================================
//           STAT CARD
//       ========================================================= */}
//       <div className="rounded-xl border border-blue-200 bg-white p-4 shadow-sm sm:p-5">
//         <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 text-blue-700 sm:h-11 sm:w-11">
//           <Car size={20} className="sm:hidden" />
//           <Car size={21} className="hidden sm:block" />
//         </div>
//         <p className="mt-3 text-xs font-bold text-steel sm:mt-4 sm:text-sm">
//           {formatDate(rosterDate)}
//         </p>
//         <p className="mt-1 text-base font-bold text-ink sm:text-xl">
//           {totalEmployees > 0
//             ? `${totalEmployees} assigned employee${totalEmployees === 1 ? "" : "s"}`
//             : "No assigned transport"}
//         </p>
//       </div>

//       {/* =========================================================
//           ALERTS
//       ========================================================= */}
//       {approvedReassignEmployees.length > 0 ? (
//         <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-3 text-xs font-bold text-amber-800 sm:px-4 sm:text-sm">
//           <CheckCircle2 size={16} className="mt-0.5 shrink-0 sm:hidden" />
//           <CheckCircle2 size={17} className="mt-0.5 hidden shrink-0 sm:block" />
//           <span className="min-w-0 break-words">
//             Reassign Cab available for{" "}
//             {approvedReassignEmployees.map((employee) => employee.employee.name).join(", ")}.
//           </span>
//         </div>
//       ) : null}

//       {approvedNoPickupEmployees.length > 0 ? (
//         <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-3 text-xs font-bold text-red-700 sm:px-4 sm:text-sm">
//           <CheckCircle2 size={16} className="mt-0.5 shrink-0 sm:hidden" />
//           <CheckCircle2 size={17} className="mt-0.5 hidden shrink-0 sm:block" />
//           <span className="min-w-0 break-words">
//             No Pickup approved for{" "}
//             {approvedNoPickupEmployees.map((employee) => employee.employee.name).join(", ")}.
//           </span>
//         </div>
//       ) : null}

//       {pageError ? (
//         <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-3 text-xs font-bold text-red-700 sm:px-4 sm:text-sm">
//           <AlertCircle size={16} className="mt-0.5 shrink-0 sm:hidden" />
//           <AlertCircle size={17} className="mt-0.5 hidden shrink-0 sm:block" />
//           <span className="min-w-0 break-words">{pageError}</span>
//         </div>
//       ) : null}

//       {pageMessage ? (
//         <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-3 text-xs font-bold text-emerald-700 sm:px-4 sm:text-sm">
//           <CheckCircle2 size={16} className="mt-0.5 shrink-0 sm:hidden" />
//           <CheckCircle2 size={17} className="mt-0.5 hidden shrink-0 sm:block" />
//           <span className="min-w-0 break-words">{pageMessage}</span>
//         </div>
//       ) : null}

//       {/* =========================================================
//           ROSTER GROUPS
//       ========================================================= */}
//       <div className="space-y-3 sm:space-y-4">
//         {rosterQuery.isLoading ? (
//           <div className="rounded-lg border border-blue-200 bg-white p-4 text-sm font-bold text-steel">
//             Loading your roster...
//           </div>
//         ) : groups.length === 0 ? (
//           <div className="rounded-lg border border-blue-200 bg-white p-5 text-sm font-bold text-steel">
//             No published roster assignments were found for this date.
//           </div>
//         ) : (
//           groups.map((group) => {
//             const rosterUploaded = group.employees.every((employee) => employee.rosterStatusImported);
//             return (
//               <article
//                 key={`${group.rosterDate}-${group.shiftId}-${group.cabId}-${group.routeId}`}
//                 className="overflow-hidden rounded-xl border border-blue-200 bg-white shadow-sm"
//               >
//                 {/* Group Header */}
//                 <div className="border-b border-blue-100 bg-blue-50/60 p-3 sm:p-4">
//                   <p className="text-[11px] font-bold uppercase tracking-wide text-blue-700 sm:text-xs">
//                     Transport Group
//                   </p>
//                   <h2 className="mt-1 text-base font-bold text-ink sm:text-xl">
//                     {formatDate(group.rosterDate)}
//                   </h2>
//                   <div className="mt-2 grid grid-cols-1 gap-1 text-xs font-bold text-steel sm:grid-cols-3 sm:gap-2 sm:text-sm">
//                     <p className="truncate">
//                       Cab: <span className="font-bold text-ink">{group.cab.cabNumber}</span>
//                     </p>
//                     <p className="truncate">
//                       Route: <span className="font-bold text-ink">{group.route.routeCode}</span>
//                     </p>
//                     <p className="truncate">
//                       Shift: <span className="font-bold text-ink">{group.shift.shiftName}</span>
//                     </p>
//                   </div>
//                 </div>

//                 {/* Trip Buttons — 2x2 on mobile (thumb friendly) */}
//                 <div className="grid grid-cols-2 gap-2 p-3 sm:gap-2 sm:p-4">
//                   <button
//                     type="button"
//                     className="
//                       inline-flex min-h-12 items-center justify-center gap-1.5
//                       rounded-lg bg-blue-700 px-3 text-xs font-bold text-white shadow-sm
//                       transition hover:bg-blue-800 active:scale-[0.98]
//                       disabled:cursor-not-allowed disabled:opacity-50
//                       sm:min-h-12 sm:gap-2 sm:text-sm
//                     "
//                     onClick={() => tripMutation.mutate({ group, tripType: "PICKUP", mode: "START" })}
//                     disabled={
//                       !rosterUploaded ||
//                       tripMutation.isPending ||
//                       ((group as any).pickupTripStatus ?? "NOT_STARTED") !== "NOT_STARTED"
//                     }
//                   >
//                     <Play size={16} className="sm:hidden" />
//                     <Play size={18} className="hidden sm:block" />
//                     <span className="truncate">Start Pickup</span>
//                   </button>

//                   <button
//                     type="button"
//                     className="
//                       inline-flex min-h-12 items-center justify-center gap-1.5
//                       rounded-lg border border-blue-300 bg-white px-3 text-xs font-bold text-blue-800 shadow-sm
//                       transition hover:bg-blue-50 active:scale-[0.98]
//                       disabled:cursor-not-allowed disabled:opacity-50
//                       sm:min-h-12 sm:gap-2 sm:text-sm
//                     "
//                     onClick={() => tripMutation.mutate({ group, tripType: "PICKUP", mode: "END" })}
//                     disabled={
//                       !rosterUploaded ||
//                       tripMutation.isPending ||
//                       ((group as any).pickupTripStatus ?? "NOT_STARTED") !== "IN_PROGRESS"
//                     }
//                   >
//                     <Square size={16} className="sm:hidden" />
//                     <Square size={18} className="hidden sm:block" />
//                     <span className="truncate">End Pickup</span>
//                   </button>

//                   <button
//                     type="button"
//                     className="
//                       inline-flex min-h-12 items-center justify-center gap-1.5
//                       rounded-lg bg-blue-700 px-3 text-xs font-bold text-white shadow-sm
//                       transition hover:bg-blue-800 active:scale-[0.98]
//                       disabled:cursor-not-allowed disabled:opacity-50
//                       sm:min-h-12 sm:gap-2 sm:text-sm
//                     "
//                     onClick={() => tripMutation.mutate({ group, tripType: "DROP", mode: "START" })}
//                     disabled={
//                       !rosterUploaded ||
//                       tripMutation.isPending ||
//                       ((group as any).dropTripStatus ?? "NOT_STARTED") !== "NOT_STARTED"
//                     }
//                   >
//                     <Play size={16} className="sm:hidden" />
//                     <Play size={18} className="hidden sm:block" />
//                     <span className="truncate">Start Drop</span>
//                   </button>

//                   <button
//                     type="button"
//                     className="
//                       inline-flex min-h-12 items-center justify-center gap-1.5
//                       rounded-lg border border-blue-300 bg-white px-3 text-xs font-bold text-blue-800 shadow-sm
//                       transition hover:bg-blue-50 active:scale-[0.98]
//                       disabled:cursor-not-allowed disabled:opacity-50
//                       sm:min-h-12 sm:gap-2 sm:text-sm
//                     "
//                     onClick={() => tripMutation.mutate({ group, tripType: "DROP", mode: "END" })}
//                     disabled={
//                       !rosterUploaded ||
//                       tripMutation.isPending ||
//                       ((group as any).dropTripStatus ?? "NOT_STARTED") !== "IN_PROGRESS"
//                     }
//                   >
//                     <Square size={16} className="sm:hidden" />
//                     <Square size={18} className="hidden sm:block" />
//                     <span className="truncate">End Drop</span>
//                   </button>
//                 </div>

//                 {/* Employees */}
//                 <div className="grid gap-2.5 px-3 pb-3 sm:gap-3 sm:px-4 sm:pb-4">
//                   {group.employees.map((employee, index) => {
//                     const outcome = requestOutcome(employee);
//                     const visibleTransportStatus =
//                       employee.transportStatus === "CAB_ARRANGED" &&
//                       employee.transportRequestStatus !== "APPROVED"
//                         ? undefined
//                         : employee.transportStatus;
//                     const topBadgeLabel =
//                       outcome?.label ??
//                       visibleTransportStatus ??
//                       employee.rosterStatus ??
//                       employee.status;
//                     const topBadgeClass =
//                       outcome?.className ??
//                       badgeClass(visibleTransportStatus ?? employee.rosterStatus ?? employee.status);

//                     const isPickupVerified = employee.pickupOtpStatus === "VERIFIED";
//                     const isDropVerified = employee.dropOtpStatus === "VERIFIED";
//                     const otpAvailable = nextOtp(employee, generatedEndOtpIds);
//                     const pickupOtpDisabled =
//                       !canUseOtp(employee, "PICKUP") ||
//                       generateOtpMutation.isPending ||
//                       (isPickupVerified &&
//                         (employee.endPickupOtpStatus === "ACTIVE" ||
//                           employee.endPickupOtpStatus === "GENERATED" ||
//                           generatedEndOtpIds.has(`${employee.id}:PICKUP`)));
//                     const dropOtpDisabled =
//                       !canUseOtp(employee, "DROP") ||
//                       generateOtpMutation.isPending ||
//                       (isDropVerified &&
//                         (employee.endDropOtpStatus === "ACTIVE" ||
//                           employee.endDropOtpStatus === "GENERATED" ||
//                           generatedEndOtpIds.has(`${employee.id}:DROP`)));

//                     return (
//                       <div
//                         key={employee.id}
//                         className="rounded-lg border border-blue-200 border-l-4 border-l-blue-700 bg-white p-3 shadow-sm sm:p-4"
//                       >
//                         {/* Name + Badge */}
//                         <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
//                           <div className="min-w-0 flex-1">
//                             <p className="break-words text-sm font-bold text-ink sm:text-base">
//                               {index + 1}. {employee.employee.name}
//                             </p>
//                             <p className="mt-0.5 text-xs font-bold text-steel sm:text-sm">
//                               {employee.employee.employeeId}
//                             </p>
//                           </div>
//                           <div className="flex flex-wrap gap-1.5 sm:justify-end">
//                             <span
//                               className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold sm:px-2.5 sm:py-1 sm:text-xs ${topBadgeClass}`}
//                             >
//                               {topBadgeLabel}
//                             </span>
//                           </div>
//                         </div>

//                         {/* Details */}
//                         <div className="mt-2 grid gap-1 text-xs font-bold text-steel sm:text-sm">
//                           <p className="break-words">
//                             <Clock3 size={14} className="mr-1 inline text-blue-700 sm:hidden" />
//                             <Clock3 size={15} className="mr-1 hidden text-blue-700 sm:inline" />
//                             Pickup:{" "}
//                             <span className="font-bold text-ink">
//                               {formatDateTime(employee.pickupDateTime)}
//                             </span>
//                           </p>
//                           <p className="break-words">
//                             <MapPinned size={14} className="mr-1 inline text-blue-700 sm:hidden" />
//                             <MapPinned size={15} className="mr-1 hidden text-blue-700 sm:inline" />
//                             {employee.pickupLocation}
//                           </p>
//                           <p className="break-words">
//                             Drop:{" "}
//                             <span className="font-bold text-ink">
//                               {formatDateTime(employee.dropDateTime)}
//                             </span>
//                           </p>
//                           {employee.startDropDateTime ? (
//                             <p className="break-words">
//                               Start Drop:{" "}
//                               <span className="font-bold text-ink">{formatDateTime(employee.startDropDateTime)}</span>
//                             </p>
//                           ) : null}
//                           {employee.endDropDateTime ? (
//                             <p className="break-words">
//                               End Drop:{" "}
//                               <span className="font-bold text-ink">{formatDateTime(employee.endDropDateTime)}</span>
//                             </p>
//                           ) : null}
//                           <p className="break-words">
//                             Roster:{" "}
//                             <span className="font-bold text-ink">
//                               {employee.rosterStatusImported ? employee.rosterStatus ?? "-" : "-"}
//                             </span>
//                           </p>
//                         </div>

//                         {/* OTP status chips */}
//                         <div className="mt-2 flex flex-wrap gap-1.5">
//                           <span
//                             className={`rounded-full px-2 py-0.5 text-[11px] font-bold sm:px-2.5 sm:py-1 sm:text-xs ${badgeClass(employee.pickupOtpStatus)}`}
//                           >
//                             Pickup OTP {employee.pickupOtpStatus ?? "-"}
//                           </span>
//                           <span
//                             className={`rounded-full px-2 py-0.5 text-[11px] font-bold sm:px-2.5 sm:py-1 sm:text-xs ${badgeClass(employee.dropOtpStatus)}`}
//                           >
//                             Drop OTP {employee.dropOtpStatus ?? "-"}
//                           </span>
//                         </div>

//                         {/* Request info */}
//                         {employee.transportRequestType || employee.transportRequestStatus ? (
//                           <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-bold sm:text-sm">
//                             <span className="rounded-full bg-slate-100 px-2 py-0.5 font-bold text-slate-700 ring-1 ring-slate-200 sm:px-2.5 sm:py-1">
//                               Request{" "}
//                               {employee.transportRequestType === "CAB_REASSIGNMENT"
//                                 ? "Reassign Cab"
//                                 : employee.transportRequestType ?? "-"}
//                             </span>
//                             <span className="rounded-full bg-slate-100 px-2 py-0.5 font-bold text-slate-700 ring-1 ring-slate-200 sm:px-2.5 sm:py-1">
//                               Status {employee.transportRequestStatus ?? "-"}
//                             </span>
//                           </div>
//                         ) : null}

//                         {employee.transportRequestType === "CAB_REASSIGNMENT" &&
//                         employee.transportRequestStatus === "APPROVED" ? (
//                           <div className="mt-2.5 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 sm:mt-3 sm:text-sm">
//                             Reassign Cab approved for this employee.
//                           </div>
//                         ) : null}

//                         {employee.transportRequestType === "PICKUP_DISCONTINUATION" &&
//                         employee.transportRequestStatus === "APPROVED" ? (
//                           <div className="mt-2.5 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700 sm:mt-3 sm:text-sm">
//                             No Pickup approved for this employee.
//                           </div>
//                         ) : null}

//                         {employee.exceptionReason ? (
//                           <p className="mt-2.5 rounded-md bg-blue-50 p-2.5 text-xs font-bold text-steel sm:mt-3 sm:p-3 sm:text-sm">
//                             {employee.exceptionReason}
//                           </p>
//                         ) : null}

//                         {/* =========================================================
//                             ACTION BUTTONS — Full width, thumb-friendly on mobile
//                         ========================================================= */}
//                         <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
//                           <button
//                             type="button"
//                             className="
//                               inline-flex min-h-11 items-center justify-center gap-2
//                               rounded-lg border border-blue-300 bg-white px-3
//                               text-xs font-bold text-blue-800 shadow-sm
//                               transition hover:bg-blue-50 active:scale-[0.98]
//                               disabled:cursor-not-allowed disabled:opacity-50
//                               sm:min-h-11 sm:text-sm
//                             "
//                             onClick={() =>
//                               generateOtpMutation.mutate({
//                                 employee,
//                                 tripType: "PICKUP",
//                                 otpPurpose: isPickupVerified ? "END" : "START",
//                               })
//                             }
//                             disabled={pickupOtpDisabled}
//                           >
//                             <KeyRound size={16} className="shrink-0 sm:hidden" />
//                             <KeyRound size={17} className="hidden shrink-0 sm:block" />
//                             <span className="truncate">
//                               {isPickupVerified ? "Send End Pickup OTP" : "Send Pickup OTP"}
//                             </span>
//                           </button>

//                           <button
//                             type="button"
//                             className="
//                               inline-flex min-h-11 items-center justify-center gap-2
//                               rounded-lg border border-blue-300 bg-white px-3
//                               text-xs font-bold text-blue-800 shadow-sm
//                               transition hover:bg-blue-50 active:scale-[0.98]
//                               disabled:cursor-not-allowed disabled:opacity-50
//                               sm:min-h-11 sm:text-sm
//                             "
//                             onClick={() =>
//                               generateOtpMutation.mutate({
//                                 employee,
//                                 tripType: "DROP",
//                                 otpPurpose: isDropVerified ? "END" : "START",
//                               })
//                             }
//                             disabled={dropOtpDisabled}
//                           >
//                             <KeyRound size={16} className="shrink-0 sm:hidden" />
//                             <KeyRound size={17} className="hidden shrink-0 sm:block" />
//                             <span className="truncate">
//                               {isDropVerified ? "Send End Drop OTP" : "Send Drop OTP"}
//                             </span>
//                           </button>

//                           <button
//                             type="button"
//                             className="
//                               inline-flex min-h-11 items-center justify-center gap-2
//                               rounded-lg border border-blue-300 bg-white px-3
//                               text-xs font-bold text-blue-800 shadow-sm
//                               transition hover:bg-blue-50 active:scale-[0.98]
//                               disabled:cursor-not-allowed disabled:opacity-50
//                               sm:min-h-11 sm:text-sm
//                             "
//                             onClick={() => {
//                               const next = nextOtp(employee, generatedEndOtpIds);
//                               if (next) setOtpModal(next);
//                             }}
//                             disabled={
//                               !employee.rosterStatusImported ||
//                               !otpAvailable ||
//                               (employee.transportRequestStatus === "APPROVED" &&
//                                 employee.transportRequestType === "PICKUP_DISCONTINUATION") ||
//                               employee.calledInformed ||
//                               verifyOtpMutation.isPending
//                             }
//                           >
//                             <CheckCircle2 size={16} className="shrink-0 sm:hidden" />
//                             <CheckCircle2 size={17} className="hidden shrink-0 sm:block" />
//                             <span className="truncate">Verify OTP</span>
//                           </button>

//                           <button
//                             type="button"
//                             className="
//                               inline-flex min-h-11 items-center justify-center gap-2
//                               rounded-lg bg-red-600 px-3 text-xs font-bold text-white shadow-sm
//                               transition hover:bg-red-700 active:scale-[0.98]
//                               disabled:cursor-not-allowed disabled:opacity-50
//                               sm:col-span-3 sm:min-h-11 sm:text-sm
//                             "
//                             onClick={() => setInformedModal({ employee })}
//                             disabled={
//                               employee.rosterStatus !== "P" ||
//                               employee.calledInformed ||
//                               employee.transportStatus === "NCNS"
//                             }
//                           >
//                             <PhoneCall size={16} className="shrink-0 sm:hidden" />
//                             <PhoneCall size={17} className="hidden shrink-0 sm:block" />
//                             <span className="truncate">Employee Called / Informed</span>
//                           </button>
//                         </div>
//                       </div>
//                     );
//                   })}
//                 </div>
//               </article>
//             );
//           })
//         )}
//       </div>

//       {/* =========================================================
//           OTP MODAL — Bottom sheet on mobile, centered on desktop
//       ========================================================= */}
//       {otpModal ? (
//         <div
//           className="
//             fixed inset-0 z-50 flex items-end justify-center
//             bg-blue-950/50 backdrop-blur-sm
//             sm:items-center sm:p-4
//           "
//           onClick={() => setOtpModal(null)}
//         >
//           <form
//             className="
//               max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white
//               p-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]
//               shadow-2xl
//               sm:max-w-md sm:rounded-2xl sm:p-6 sm:pb-6
//             "
//             onClick={(event) => event.stopPropagation()}
//             onSubmit={(event) => {
//               event.preventDefault();
//               verifyOtpMutation.mutate({ ...otpModal, code: otp, locationText: manualLocation });
//             }}
//           >
//             {/* Drag handle (mobile only) */}
//             <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-slate-300 sm:hidden" />

//             <div className="flex items-start justify-between gap-3">
//               <div className="min-w-0">
//                 <h2 className="text-lg font-bold text-ink sm:text-xl">
//                   Verify {otpModal.otpPurpose === "END" ? "End " : otpModal.tripType === "DROP" ? "Start " : ""}
//                   {otpModal.tripType === "PICKUP" ? "Pickup" : "Drop"} OTP
//                 </h2>
//                 <p className="mt-1 break-words text-sm font-bold text-steel">
//                   {otpModal.employee.employee.name}
//                 </p>
//               </div>
//               <button
//                 type="button"
//                 className="shrink-0 rounded-full p-1.5 text-slate-500 transition hover:bg-slate-100"
//                 onClick={() => setOtpModal(null)}
//                 aria-label="Close"
//               >
//                 <X size={20} />
//               </button>
//             </div>

//             <div className="mt-4 grid gap-3">
//               <label className="grid gap-1">
//                 <span className="text-sm font-bold text-ink">OTP</span>
//                 <input
//                   className="
//                     h-14 w-full rounded-lg border border-blue-200 bg-white px-4
//                     text-center text-2xl font-bold tracking-[0.4em] text-ink
//                     focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/20
//                   "
//                   value={otp}
//                   onChange={(event) => setOtp(event.target.value.replace(/\D/g, ""))}
//                   inputMode="numeric"
//                   autoComplete="one-time-code"
//                   maxLength={6}
//                   autoFocus
//                 />
//               </label>

//               <label className="grid gap-1">
//                 <span className="text-sm font-bold text-ink">
//                   Manual location if GPS is unavailable
//                 </span>
//                 <input
//                   className="
//                     h-12 w-full rounded-lg border border-blue-200 bg-white px-4
//                     text-sm font-bold text-ink
//                     focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/20
//                   "
//                   value={manualLocation}
//                   onChange={(event) => setManualLocation(event.target.value)}
//                   placeholder="Current stop or area"
//                 />
//               </label>
//             </div>

//             <div className="mt-5 grid grid-cols-2 gap-2">
//               <button
//                 type="button"
//                 className="
//                   inline-flex min-h-12 items-center justify-center
//                   rounded-lg border border-slate-300 bg-white px-4
//                   text-sm font-bold text-slate-700
//                   transition hover:bg-slate-50 active:scale-[0.98]
//                 "
//                 onClick={() => setOtpModal(null)}
//               >
//                 Cancel
//               </button>
//               <button
//                 type="submit"
//                 className="
//                   inline-flex min-h-12 items-center justify-center
//                   rounded-lg bg-blue-700 px-4 text-sm font-bold text-white shadow-sm
//                   transition hover:bg-blue-800 active:scale-[0.98]
//                   disabled:cursor-not-allowed disabled:opacity-50
//                 "
//                 disabled={verifyOtpMutation.isPending || !otp.trim()}
//               >
//                 {verifyOtpMutation.isPending ? "Verifying..." : "Verify"}
//               </button>
//             </div>
//           </form>
//         </div>
//       ) : null}

//       {/* =========================================================
//           INFORMED MODAL — Bottom sheet on mobile
//       ========================================================= */}
//       {informedModal ? (
//         <div
//           className="
//             fixed inset-0 z-50 flex items-end justify-center
//             bg-blue-950/50 backdrop-blur-sm
//             sm:items-center sm:p-4
//           "
//           onClick={() => setInformedModal(null)}
//         >
//           <form
//             className="
//               max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white
//               p-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]
//               shadow-2xl
//               sm:max-w-md sm:rounded-2xl sm:p-6 sm:pb-6
//             "
//             onClick={(event) => event.stopPropagation()}
//             onSubmit={(event) => {
//               event.preventDefault();
//               informedMutation.mutate({
//                 employee: informedModal.employee,
//                 reasonValue: reason,
//                 commentValue: comment,
//               });
//             }}
//           >
//             <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-slate-300 sm:hidden" />

//             <div className="flex items-start justify-between gap-3">
//               <div className="min-w-0">
//                 <h2 className="text-lg font-bold text-ink sm:text-xl">
//                   Employee Called / Informed
//                 </h2>
//                 <p className="mt-1 break-words text-sm font-bold text-steel">
//                   {informedModal.employee.employee.name}
//                 </p>
//               </div>
//               <button
//                 type="button"
//                 className="shrink-0 rounded-full p-1.5 text-slate-500 transition hover:bg-slate-100"
//                 onClick={() => setInformedModal(null)}
//                 aria-label="Close"
//               >
//                 <X size={20} />
//               </button>
//             </div>

//             <div className="mt-4 grid gap-3">
//               <label className="grid gap-1">
//                 <span className="text-sm font-bold text-ink">Reason</span>
//                 <input
//                   className="
//                     h-12 w-full rounded-lg border border-blue-200 bg-white px-4
//                     text-sm font-bold text-ink
//                     focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/20
//                   "
//                   value={reason}
//                   onChange={(event) => setReason(event.target.value)}
//                   autoFocus
//                 />
//               </label>
//               <label className="grid gap-1">
//                 <span className="text-sm font-bold text-ink">Comment</span>
//                 <textarea
//                   className="
//                     min-h-24 w-full resize-y rounded-lg border border-blue-200 bg-white
//                     px-4 py-3 text-sm font-bold text-ink
//                     focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/20
//                   "
//                   value={comment}
//                   onChange={(event) => setComment(event.target.value)}
//                 />
//               </label>
//             </div>

//             <div className="mt-5 grid grid-cols-2 gap-2">
//               <button
//                 type="button"
//                 className="
//                   inline-flex min-h-12 items-center justify-center
//                   rounded-lg border border-slate-300 bg-white px-4
//                   text-sm font-bold text-slate-700
//                   transition hover:bg-slate-50 active:scale-[0.98]
//                 "
//                 onClick={() => setInformedModal(null)}
//               >
//                 Cancel
//               </button>
//               <button
//                 type="submit"
//                 className="
//                   inline-flex min-h-12 items-center justify-center
//                   rounded-lg bg-blue-700 px-4 text-sm font-bold text-white shadow-sm
//                   transition hover:bg-blue-800 active:scale-[0.98]
//                   disabled:cursor-not-allowed disabled:opacity-50
//                 "
//                 disabled={informedMutation.isPending || !reason.trim()}
//               >
//                 {informedMutation.isPending ? "Saving..." : "Save"}
//               </button>
//             </div>
//           </form>
//         </div>
//       ) : null}
//     </section>
//   );
// }; 






import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  Car,
  CheckCircle2,
  Clock3,
  KeyRound,
  MapPinned,
  PhoneCall,
  Play,
  Square,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { ApiClientError } from "../api/client";
import { useAuth } from "../features/auth/AuthProvider";
import { rostersApi } from "../features/rosters/rostersApi";
import {
  transportApi,
  type LocationPayload,
  type OtpPurpose,
  type TripType,
} from "../features/transport/transportApi";
import type { DashboardEmployee, DriverDashboardGroup } from "../types/api";
import { formatDate, formatDateTime } from "../utils/format";

/* =========================================================
   HELPERS (UNCHANGED LOGIC)
========================================================= */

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

const actionError = (error: unknown, fallback: string) =>
  error instanceof ApiClientError ? error.message : fallback;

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
    employee.transportRequestStatus === "APPROVED" &&
    employee.transportRequestType === "PICKUP_DISCONTINUATION";
  if (approvedPickupDiscontinuation) return false;

  const approvedCabReassign =
    employee.transportRequestStatus === "APPROVED" &&
    employee.transportRequestType === "CAB_REASSIGNMENT";
  if (approvedCabReassign) {
    return !employee.calledInformed && employee.transportStatus !== "NCNS";
  }
  const transportActive = employee.rosterStatus === "P";
  if (!transportActive || employee.calledInformed || employee.transportStatus === "NCNS") return false;
  return tripType === "PICKUP"
    ? employee.pickupOtpStatus !== "VERIFIED"
    : employee.dropOtpStatus !== "VERIFIED";
};

const nextOtp = (
  employee: DashboardEmployee,
  generatedEndOtpIds: Set<string>,
): OtpModalState | null => {
  if (employee.pickupOtpStatus === "GENERATED")
    return { employee, tripType: "PICKUP", otpPurpose: "START" };
  if (
    employee.endPickupOtpStatus === "ACTIVE" ||
    employee.endPickupOtpStatus === "GENERATED" ||
    generatedEndOtpIds.has(`${employee.id}:PICKUP`)
  ) {
    return { employee, tripType: "PICKUP", otpPurpose: "END" };
  }
  if (employee.dropOtpStatus === "GENERATED")
    return { employee, tripType: "DROP", otpPurpose: "START" };
  if (
    employee.endDropOtpStatus === "ACTIVE" ||
    employee.endDropOtpStatus === "GENERATED" ||
    generatedEndOtpIds.has(`${employee.id}:DROP`)
  ) {
    return { employee, tripType: "DROP", otpPurpose: "END" };
  }
  return null;
};

/* =========================================================
   COMPONENT
========================================================= */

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

  const generateOtpMutation = useMutation({
    mutationFn: ({ employee, tripType, otpPurpose }: OtpModalState) =>
      transportApi.generateOtp({ assignmentId: employee.id, tripType, otpPurpose }),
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
      if (data.otp?.emailSent === false) {
        setPageMessage(null);
        if (variables.otpPurpose === "END") {
          setGeneratedEndOtpIds((current) =>
            new Set(current).add(`${variables.employee.id}:${variables.tripType}`),
          );
        }
        setPageError(null);
        setPageMessage("An active OTP was already sent. Use the code from the latest OTP email; no new email was sent.");
        await refreshDashboard();
        return;
      }
      if (variables.otpPurpose === "END") {
        setGeneratedEndOtpIds((current) =>
          new Set(current).add(`${variables.employee.id}:${variables.tripType}`),
        );
      }
      setPageMessage(
        `${variables.otpPurpose === "END" ? "End " : ""}${
          variables.tripType === "PICKUP" ? "Pickup" : "Drop"
        } OTP sent successfully to employee's email.`,
      );
      setPageError(null);
      await refreshDashboard();
    },
    onError: (error) => {
      setPageMessage(null);
      setPageError(actionError(error, "OTP could not be sent. Please try again."));
    },
  });

  const verifyOtpMutation = useMutation({
    mutationFn: async ({
      employee,
      tripType,
      otpPurpose,
      code,
      locationText,
    }: OtpModalState & { code: string; locationText: string }) => {
      let location: LocationPayload | undefined;
      try {
        location = await getPosition();
      } catch {
        if (!locationText.trim()) {
          throw new Error("Enter a manual location when GPS is unavailable.");
        }
        location = { locationText: locationText.trim(), timestamp: new Date().toISOString() };
      }
      return transportApi.verifyOtp({
        assignmentId: employee.id,
        tripType,
        otpPurpose,
        otp: code,
        location,
      });
    },
    onSuccess: async (_data, variables) => {
      setPageError(null);
      setPageMessage(
        `${variables.otpPurpose === "END" ? "End " : ""}${
          variables.tripType === "PICKUP" ? "Pickup" : "Drop"
        } OTP verified for ${variables.employee.employee.name}.`,
      );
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
    <section
      className="
        mx-auto w-full max-w-3xl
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
          overflow-hidden rounded-none border-b border-blue-200 bg-blue-50
          px-4 py-4 text-blue-950 shadow-sm
          sm:static sm:mx-0 sm:mb-0 sm:rounded-xl sm:border sm:px-6 sm:py-6
        "
      >
        <div className="relative flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-blue-700 sm:text-xs">
              Driver
            </p>
            <h1 className="mt-1 truncate text-xl font-bold text-blue-950 sm:mt-2 sm:text-3xl">
              Welcome, {user?.name}
            </h1>
          </div>
          <label className="grid w-full gap-1 text-xs font-bold text-blue-950 sm:w-auto sm:min-w-[200px] sm:text-sm">
            Roster Date
            <input
              className="
                field min-h-11 w-full rounded-lg border border-blue-300 bg-white
                px-3 text-base font-bold text-ink
                focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/20
                sm:min-h-12 sm:text-sm
              "
              type="date"
              value={rosterDate}
              onChange={(event) => setRosterDate(event.target.value)}
            />
          </label>
        </div>
      </div>

      {/* =========================================================
          STAT CARD
      ========================================================= */}
      <div className="rounded-xl border border-blue-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 text-blue-700 sm:h-11 sm:w-11">
          <Car size={20} className="sm:hidden" />
          <Car size={21} className="hidden sm:block" />
        </div>
        <p className="mt-3 text-xs font-bold text-steel sm:mt-4 sm:text-sm">
          {formatDate(rosterDate)}
        </p>
        <p className="mt-1 text-base font-bold text-ink sm:text-xl">
          {totalEmployees > 0
            ? `${totalEmployees} assigned employee${totalEmployees === 1 ? "" : "s"}`
            : "No assigned transport"}
        </p>
      </div>

      {/* =========================================================
          ALERTS
      ========================================================= */}
      {approvedReassignEmployees.length > 0 ? (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-3 text-xs font-bold text-amber-800 sm:px-4 sm:text-sm">
          <CheckCircle2 size={16} className="mt-0.5 shrink-0 sm:hidden" />
          <CheckCircle2 size={17} className="mt-0.5 hidden shrink-0 sm:block" />
          <span className="min-w-0 break-words">
            Reassign Cab available for{" "}
            {approvedReassignEmployees.map((employee) => employee.employee.name).join(", ")}.
          </span>
        </div>
      ) : null}

      {approvedNoPickupEmployees.length > 0 ? (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-3 text-xs font-bold text-red-700 sm:px-4 sm:text-sm">
          <CheckCircle2 size={16} className="mt-0.5 shrink-0 sm:hidden" />
          <CheckCircle2 size={17} className="mt-0.5 hidden shrink-0 sm:block" />
          <span className="min-w-0 break-words">
            No Pickup approved for{" "}
            {approvedNoPickupEmployees.map((employee) => employee.employee.name).join(", ")}.
          </span>
        </div>
      ) : null}

      {pageError ? (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-3 text-xs font-bold text-red-700 sm:px-4 sm:text-sm">
          <AlertCircle size={16} className="mt-0.5 shrink-0 sm:hidden" />
          <AlertCircle size={17} className="mt-0.5 hidden shrink-0 sm:block" />
          <span className="min-w-0 break-words">{pageError}</span>
        </div>
      ) : null}

      {pageMessage ? (
        <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-3 text-xs font-bold text-emerald-700 sm:px-4 sm:text-sm">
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
          <div className="rounded-lg border border-blue-200 bg-white p-4 text-sm font-bold text-steel">
            Loading your roster...
          </div>
        ) : groups.length === 0 ? (
          <div className="rounded-lg border border-blue-200 bg-white p-5 text-sm font-bold text-steel">
            No published roster assignments were found for this date.
          </div>
        ) : (
          groups.map((group) => {
            const rosterUploaded = group.employees.every((employee) => employee.rosterStatusImported);
            return (
              <article
                key={`${group.rosterDate}-${group.shiftId}-${group.cabId}-${group.routeId}`}
                className="overflow-hidden rounded-xl border border-blue-200 bg-white shadow-sm"
              >
                {/* Group Header */}
                <div className="border-b border-blue-100 bg-blue-50/60 p-3 sm:p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-blue-700 sm:text-xs">
                    Transport Group
                  </p>
                  <h2 className="mt-1 text-base font-bold text-ink sm:text-xl">
                    {formatDate(group.rosterDate)}
                  </h2>
                  <div className="mt-2 grid grid-cols-1 gap-1 text-xs font-bold text-steel sm:grid-cols-3 sm:gap-2 sm:text-sm">
                    <p className="truncate">
                      Cab: <span className="font-bold text-ink">{group.cab.cabNumber}</span>
                    </p>
                    <p className="truncate">
                      Route: <span className="font-bold text-ink">{group.route.routeCode}</span>
                    </p>
                    <p className="truncate">
                      Shift: <span className="font-bold text-ink">{group.shift.shiftName}</span>
                    </p>
                  </div>
                </div>

                {/* Trip Buttons — 2x2 on mobile (thumb friendly) */}
                <div className="grid grid-cols-2 gap-2 p-3 sm:gap-2 sm:p-4">
                  <button
                    type="button"
                    className="
                      inline-flex min-h-12 items-center justify-center gap-1.5
                      rounded-lg bg-blue-700 px-3 text-xs font-bold text-white shadow-sm
                      transition hover:bg-blue-800 active:scale-[0.98]
                      disabled:cursor-not-allowed disabled:opacity-50
                      sm:min-h-12 sm:gap-2 sm:text-sm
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
                      inline-flex min-h-12 items-center justify-center gap-1.5
                      rounded-lg border border-blue-300 bg-white px-3 text-xs font-bold text-blue-800 shadow-sm
                      transition hover:bg-blue-50 active:scale-[0.98]
                      disabled:cursor-not-allowed disabled:opacity-50
                      sm:min-h-12 sm:gap-2 sm:text-sm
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
                    className="
                      inline-flex min-h-12 items-center justify-center gap-1.5
                      rounded-lg bg-blue-700 px-3 text-xs font-bold text-white shadow-sm
                      transition hover:bg-blue-800 active:scale-[0.98]
                      disabled:cursor-not-allowed disabled:opacity-50
                      sm:min-h-12 sm:gap-2 sm:text-sm
                    "
                    onClick={() => tripMutation.mutate({ group, tripType: "DROP", mode: "START" })}
                    disabled={
                      !rosterUploaded ||
                      tripMutation.isPending ||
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
                      inline-flex min-h-12 items-center justify-center gap-1.5
                      rounded-lg border border-blue-300 bg-white px-3 text-xs font-bold text-blue-800 shadow-sm
                      transition hover:bg-blue-50 active:scale-[0.98]
                      disabled:cursor-not-allowed disabled:opacity-50
                      sm:min-h-12 sm:gap-2 sm:text-sm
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
                <div className="grid gap-2.5 px-3 pb-3 sm:gap-3 sm:px-4 sm:pb-4">
                  {group.employees.map((employee, index) => {
                    const outcome = requestOutcome(employee);
                    const visibleTransportStatus =
                      employee.transportStatus === "CAB_ARRANGED" &&
                      employee.transportRequestStatus !== "APPROVED"
                        ? undefined
                        : employee.transportStatus;
                    const topBadgeLabel =
                      outcome?.label ??
                      (employee.endPickupOtpStatus === "VERIFIED" ? "P" : undefined) ??
                      visibleTransportStatus ??
                      employee.rosterStatus ??
                      employee.status;
                    const topBadgeClass =
                      outcome?.className ??
                      badgeClass(
                        employee.endPickupOtpStatus === "VERIFIED"
                          ? "P"
                          : visibleTransportStatus ?? employee.rosterStatus ?? employee.status,
                      );

                    const isPickupVerified = employee.pickupOtpStatus === "VERIFIED";
                    const isDropVerified = employee.dropOtpStatus === "VERIFIED";
                    const otpAvailable = nextOtp(employee, generatedEndOtpIds);
                    const pickupOtpDisabled =
                      !canUseOtp(employee, "PICKUP") ||
                      generateOtpMutation.isPending ||
                      (isPickupVerified &&
                        (employee.endPickupOtpStatus === "ACTIVE" ||
                          employee.endPickupOtpStatus === "GENERATED" ||
                          generatedEndOtpIds.has(`${employee.id}:PICKUP`)));
                    const dropOtpDisabled =
                      !canUseOtp(employee, "DROP") ||
                      generateOtpMutation.isPending ||
                      (isDropVerified &&
                        (employee.endDropOtpStatus === "ACTIVE" ||
                          employee.endDropOtpStatus === "GENERATED" ||
                          generatedEndOtpIds.has(`${employee.id}:DROP`)));

                    return (
                      <div
                        key={employee.id}
                        className="rounded-lg border border-blue-200 border-l-4 border-l-blue-700 bg-white p-3 shadow-sm sm:p-4"
                      >
                        {/* Name + Badge */}
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                          <div className="min-w-0 flex-1">
                            <p className="break-words text-sm font-bold text-ink sm:text-base">
                              {index + 1}. {employee.employee.name}
                            </p>
                            <p className="mt-0.5 text-xs font-bold text-steel sm:text-sm">
                              {employee.employee.employeeId}
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-1.5 sm:justify-end">
                            <span
                              className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold sm:px-2.5 sm:py-1 sm:text-xs ${topBadgeClass}`}
                            >
                              {topBadgeLabel}
                            </span>
                          </div>
                        </div>

                        {/* Details */}
                        <div className="mt-2 grid gap-1 text-xs font-bold text-steel sm:text-sm">
                          <p className="break-words">
                            <Clock3 size={14} className="mr-1 inline text-blue-700 sm:hidden" />
                            <Clock3 size={15} className="mr-1 hidden text-blue-700 sm:inline" />
                            Pickup:{" "}
                            <span className="font-bold text-ink">
                              {formatDateTime(employee.pickupDateTime)}
                            </span>
                          </p>
                          <p className="break-words">
                            <MapPinned size={14} className="mr-1 inline text-blue-700 sm:hidden" />
                            <MapPinned size={15} className="mr-1 hidden text-blue-700 sm:inline" />
                            {employee.pickupLocation}
                          </p>
                          <p className="break-words">
                            Drop:{" "}
                            <span className="font-bold text-ink">
                              {formatDateTime(employee.dropDateTime)}
                            </span>
                          </p>
                          {employee.startDropDateTime ? (
                            <p className="break-words">
                              Start Drop:{" "}
                              <span className="font-bold text-ink">{formatDateTime(employee.startDropDateTime)}</span>
                            </p>
                          ) : null}
                          {employee.endDropDateTime ? (
                            <p className="break-words">
                              End Drop:{" "}
                              <span className="font-bold text-ink">{formatDateTime(employee.endDropDateTime)}</span>
                            </p>
                          ) : null}
                          <p className="break-words">
                            Roster:{" "}
                            <span className="font-bold text-ink">
                              {employee.rosterStatusImported ? employee.rosterStatus ?? "-" : "-"}
                            </span>
                          </p>
                        </div>

                        {/* OTP status chips */}
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-bold sm:px-2.5 sm:py-1 sm:text-xs ${badgeClass(employee.pickupOtpStatus)}`}
                          >
                            Pickup OTP {employee.pickupOtpStatus ?? "-"}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-bold sm:px-2.5 sm:py-1 sm:text-xs ${badgeClass(employee.dropOtpStatus)}`}
                          >
                            Drop OTP {employee.dropOtpStatus ?? "-"}
                          </span>
                        </div>

                        {/* Request info */}
                        {employee.transportRequestType || employee.transportRequestStatus ? (
                          <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-bold sm:text-sm">
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 font-bold text-slate-700 ring-1 ring-slate-200 sm:px-2.5 sm:py-1">
                              Request{" "}
                              {employee.transportRequestType === "CAB_REASSIGNMENT"
                                ? "Reassign Cab"
                                : employee.transportRequestType ?? "-"}
                            </span>
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 font-bold text-slate-700 ring-1 ring-slate-200 sm:px-2.5 sm:py-1">
                              Status {employee.transportRequestStatus ?? "-"}
                            </span>
                          </div>
                        ) : null}

                        {employee.transportRequestType === "CAB_REASSIGNMENT" &&
                        employee.transportRequestStatus === "APPROVED" ? (
                          <div className="mt-2.5 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 sm:mt-3 sm:text-sm">
                            Reassign Cab approved for this employee.
                          </div>
                        ) : null}

                        {employee.transportRequestType === "PICKUP_DISCONTINUATION" &&
                        employee.transportRequestStatus === "APPROVED" ? (
                          <div className="mt-2.5 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700 sm:mt-3 sm:text-sm">
                            No Pickup approved for this employee.
                          </div>
                        ) : null}

                        {employee.exceptionReason ? (
                          <p className="mt-2.5 rounded-md bg-blue-50 p-2.5 text-xs font-bold text-steel sm:mt-3 sm:p-3 sm:text-sm">
                            {employee.exceptionReason}
                          </p>
                        ) : null}

                        {/* =========================================================
                            ACTION BUTTONS — Full width, thumb-friendly on mobile
                        ========================================================= */}
                        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                          <button
                            type="button"
                            className="
                              inline-flex min-h-11 items-center justify-center gap-2
                              rounded-lg border border-blue-300 bg-white px-3
                              text-xs font-bold text-blue-800 shadow-sm
                              transition hover:bg-blue-50 active:scale-[0.98]
                              disabled:cursor-not-allowed disabled:opacity-50
                              sm:min-h-11 sm:text-sm
                            "
                            onClick={() =>
                              generateOtpMutation.mutate({
                                employee,
                                tripType: "PICKUP",
                                otpPurpose: isPickupVerified ? "END" : "START",
                              })
                            }
                            disabled={pickupOtpDisabled}
                          >
                            <KeyRound size={16} className="shrink-0 sm:hidden" />
                            <KeyRound size={17} className="hidden shrink-0 sm:block" />
                            <span className="truncate">
                              {isPickupVerified ? "Send End Pickup OTP" : "Send Pickup OTP"}
                            </span>
                          </button>

                          <button
                            type="button"
                            className="
                              inline-flex min-h-11 items-center justify-center gap-2
                              rounded-lg border border-blue-300 bg-white px-3
                              text-xs font-bold text-blue-800 shadow-sm
                              transition hover:bg-blue-50 active:scale-[0.98]
                              disabled:cursor-not-allowed disabled:opacity-50
                              sm:min-h-11 sm:text-sm
                            "
                            onClick={() =>
                              generateOtpMutation.mutate({
                                employee,
                                tripType: "DROP",
                                otpPurpose: isDropVerified ? "END" : "START",
                              })
                            }
                            disabled={dropOtpDisabled}
                          >
                            <KeyRound size={16} className="shrink-0 sm:hidden" />
                            <KeyRound size={17} className="hidden shrink-0 sm:block" />
                            <span className="truncate">
                              {isDropVerified ? "Send End Drop OTP" : "Send Drop OTP"}
                            </span>
                          </button>

                          <button
                            type="button"
                            className="
                              inline-flex min-h-11 items-center justify-center gap-2
                              rounded-lg border border-blue-300 bg-white px-3
                              text-xs font-bold text-blue-800 shadow-sm
                              transition hover:bg-blue-50 active:scale-[0.98]
                              disabled:cursor-not-allowed disabled:opacity-50
                              sm:min-h-11 sm:text-sm
                            "
                            onClick={() => {
                              const next = nextOtp(employee, generatedEndOtpIds);
                              if (next) setOtpModal(next);
                            }}
                            disabled={
                              !employee.rosterStatusImported ||
                              !otpAvailable ||
                              (employee.transportRequestStatus === "APPROVED" &&
                                employee.transportRequestType === "PICKUP_DISCONTINUATION") ||
                              employee.calledInformed ||
                              verifyOtpMutation.isPending
                            }
                          >
                            <CheckCircle2 size={16} className="shrink-0 sm:hidden" />
                            <CheckCircle2 size={17} className="hidden shrink-0 sm:block" />
                            <span className="truncate">Verify OTP</span>
                          </button>

                          <button
                            type="button"
                            className="
                              inline-flex min-h-11 items-center justify-center gap-2
                              rounded-lg bg-red-600 px-3 text-xs font-bold text-white shadow-sm
                              transition hover:bg-red-700 active:scale-[0.98]
                              disabled:cursor-not-allowed disabled:opacity-50
                              sm:col-span-3 sm:min-h-11 sm:text-sm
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
          OTP MODAL — Bottom sheet on mobile, centered on desktop
      ========================================================= */}
      {otpModal ? (
        <div
          className="
            fixed inset-0 z-50 flex items-end justify-center
            bg-blue-950/50 backdrop-blur-sm
            sm:items-center sm:p-4
          "
          onClick={() => setOtpModal(null)}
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
              verifyOtpMutation.mutate({ ...otpModal, code: otp, locationText: manualLocation });
            }}
          >
            {/* Drag handle (mobile only) */}
            <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-slate-300 sm:hidden" />

            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-ink sm:text-xl">
                  Verify {otpModal.otpPurpose === "END" ? "End " : otpModal.tripType === "DROP" ? "Start " : ""}
                  {otpModal.tripType === "PICKUP" ? "Pickup" : "Drop"} OTP
                </h2>
                <p className="mt-1 break-words text-sm font-bold text-steel">
                  {otpModal.employee.employee.name}
                </p>
              </div>
              <button
                type="button"
                className="shrink-0 rounded-full p-1.5 text-slate-500 transition hover:bg-slate-100"
                onClick={() => setOtpModal(null)}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-4 grid gap-3">
              <label className="grid gap-1">
                <span className="text-sm font-bold text-ink">OTP</span>
                <input
                  className="
                    h-14 w-full rounded-lg border border-blue-200 bg-white px-4
                    text-center text-2xl font-bold tracking-[0.4em] text-ink
                    focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/20
                  "
                  value={otp}
                  onChange={(event) => setOtp(event.target.value.replace(/\D/g, ""))}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  autoFocus
                />
              </label>

              <label className="grid gap-1">
                <span className="text-sm font-bold text-ink">
                  Manual location if GPS is unavailable
                </span>
                <input
                  className="
                    h-12 w-full rounded-lg border border-blue-200 bg-white px-4
                    text-sm font-bold text-ink
                    focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/20
                  "
                  value={manualLocation}
                  onChange={(event) => setManualLocation(event.target.value)}
                  placeholder="Current stop or area"
                />
              </label>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2">
              <button
                type="button"
                className="
                  inline-flex min-h-12 items-center justify-center
                  rounded-lg border border-slate-300 bg-white px-4
                  text-sm font-bold text-slate-700
                  transition hover:bg-slate-50 active:scale-[0.98]
                "
                onClick={() => setOtpModal(null)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="
                  inline-flex min-h-12 items-center justify-center
                  rounded-lg bg-blue-700 px-4 text-sm font-bold text-white shadow-sm
                  transition hover:bg-blue-800 active:scale-[0.98]
                  disabled:cursor-not-allowed disabled:opacity-50
                "
                disabled={verifyOtpMutation.isPending || !otp.trim()}
              >
                {verifyOtpMutation.isPending ? "Verifying..." : "Verify"}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* =========================================================
          INFORMED MODAL — Bottom sheet on mobile
      ========================================================= */}
      {informedModal ? (
        <div
          className="
            fixed inset-0 z-50 flex items-end justify-center
            bg-blue-950/50 backdrop-blur-sm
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
                <h2 className="text-lg font-bold text-ink sm:text-xl">
                  Employee Called / Informed
                </h2>
                <p className="mt-1 break-words text-sm font-bold text-steel">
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
                <span className="text-sm font-bold text-ink">Reason</span>
                <input
                  className="
                    h-12 w-full rounded-lg border border-blue-200 bg-white px-4
                    text-sm font-bold text-ink
                    focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/20
                  "
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  autoFocus
                />
              </label>
              <label className="grid gap-1">
                <span className="text-sm font-bold text-ink">Comment</span>
                <textarea
                  className="
                    min-h-24 w-full resize-y rounded-lg border border-blue-200 bg-white
                    px-4 py-3 text-sm font-bold text-ink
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
                  text-sm font-bold text-slate-700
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
                  rounded-lg bg-blue-700 px-4 text-sm font-bold text-white shadow-sm
                  transition hover:bg-blue-800 active:scale-[0.98]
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
