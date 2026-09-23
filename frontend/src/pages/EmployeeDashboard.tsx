// import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
// import { AlertCircle, CalendarDays, CheckCircle2, Car, IdCard, UserRound, Clock3, RefreshCw, Route } from "lucide-react";
// import { useMemo, useState } from "react";
// import { ApiClientError } from "../api/client";
// import { useAuth } from "../features/auth/AuthProvider";
// import { rostersApi } from "../features/rosters/rostersApi";
// import { transportApi, type TransportRequestType } from "../features/transport/transportApi";
// import type { DashboardEmployee, EmployeeDashboardGroup } from "../types/api";
// import { formatDate, formatDateTime, formatRange } from "../utils/format";

// const todayKey = () => {
//   const now = new Date();
//   return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
// };

// const requestLabel = (requestType: TransportRequestType) =>
//   requestType === "CAB_REASSIGNMENT" ? "Reassign Cab" : "Cancel";

// const requestTitle = (requestType: TransportRequestType) =>
//   requestType === "CAB_REASSIGNMENT" ? "Cab Reassign Request" : "Cancel Request";

// const rosterLabel = (value?: string | null, imported?: boolean) => (imported ? value ?? "-" : "-");

// const parseLocalDate = (value: string) => {
//   const [year, month, day] = value.split("-").map(Number);
//   return new Date(year, month - 1, day);
// };

// const toDateKey = (value: Date) => `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;

// const normalizeDateKey = (value: string | Date) => {
//   if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
//     return value;
//   }
//   return toDateKey(typeof value === "string" ? new Date(value) : value);
// };

// const getWeekDates = (value: string) => {
//   const date = parseLocalDate(value);
//   return Array.from({ length: 7 }, (_, index) => {
//     const current = new Date(date);
//     current.setDate(date.getDate() + index);
//     return current;
//   });
// };

// const rosterClass = (value?: string | null) => {
//   switch (value) {
//     case "P":
//       return "bg-emerald-100 text-emerald-700";
//     case "WO":
//     case "L":
//     case "UL":
//     case "LWP":
//     case "BL":
//     case "H":
//     case "LWD":
//     case "HD":
//     case "OT":
//     case "FWO":
//     case "EXIT":
//     case "SELF":
//     case "DID_NOT_BOARD":
//     case "CAB_MOVED":
//     case "NO_CHANGE":
//       return "bg-amber-100 text-amber-700";
//     case "NCNS":
//       return "bg-red-100 text-red-700";
//     default:
//       return "bg-slate-100 text-slate-700";
//   }
// };

// const requestClass = (value?: string | null) => {
//   switch (value) {
//     case "PENDING":
//       return "bg-blue-100 text-blue-800";
//     case "APPROVED":
//       return "bg-emerald-100 text-emerald-700";
//     case "REJECTED":
//       return "bg-red-100 text-red-700";
//     case "ARRANGED":
//       return "bg-amber-100 text-amber-700";
//     default:
//       return "bg-slate-100 text-slate-700";
//   }
// };

// const actionError = (error: unknown, fallback: string) => (error instanceof ApiClientError ? error.message : fallback);

// type WeeklyEmployeeRow = DashboardEmployee & {
//   rosterDate: string | Date;
//   driver?: EmployeeDashboardGroup["driver"];
//   cab?: EmployeeDashboardGroup["cab"];
//   route?: EmployeeDashboardGroup["route"];
//   shift?: EmployeeDashboardGroup["shift"];
//   transportRequestId?: string;
//   transportRequestType?: TransportRequestType;
//   transportRequestStatus?: string;
//   transportRequestReason?: string;
//   transportRequestComment?: string;
//   transportRequestReviewComment?: string;
//   transportRequestReviewedAt?: string;
// };

// export const EmployeeDashboard = () => {
//   const { user } = useAuth();
//   const queryClient = useQueryClient();
//   const [rosterDate, setRosterDate] = useState(todayKey());
//   const [requestTarget, setRequestTarget] = useState<{ employee: DashboardEmployee; requestType: TransportRequestType } | null>(null);
//   const [reason, setReason] = useState("");
//   const [pageError, setPageError] = useState<string | null>(null);
//   const [pageMessage, setPageMessage] = useState<string | null>(null);

//   const rosterQuery = useQuery({
//     queryKey: ["employee-dashboard", rosterDate],
//     queryFn: () => rostersApi.employeeDashboard(rosterDate),
//   });

//   const requestMutation = useMutation({
//     mutationFn: ({ employee, requestType, reasonValue }: { employee: DashboardEmployee; requestType: TransportRequestType; reasonValue: string }) =>
//       transportApi.createRequest({ assignmentId: employee.id, requestType, reason: reasonValue }),
//     onSuccess: async (_data, variables) => {
//       setPageError(null);
//       setPageMessage(`${requestLabel(variables.requestType)} submitted.`);
//       setRequestTarget(null);
//       setReason("");
//       await queryClient.invalidateQueries({ queryKey: ["employee-dashboard"] });
//     },
//     onError: (error) => {
//       setPageMessage(null);
//       setPageError(actionError(error, "Unable to submit request."));
//     },
//   });

//   const groups = rosterQuery.data ?? [];
//   const weekDates = useMemo(() => getWeekDates(rosterDate), [rosterDate]);
//   const weeklyRows = useMemo<WeeklyEmployeeRow[]>(() => {
//     const rows = groups.flatMap((group) =>
//       group.employees.map((employee) => ({
//         ...employee,
//         rosterDate: group.rosterDate,
//         driver: group.driver,
//         cab: group.cab,
//         route: group.route,
//         shift: group.shift,
//       })),
//     );
//     const rowByDate = new Map(rows.map((row) => [normalizeDateKey(row.rosterDate), row] as const));
//     return weekDates.map((date) => {
//       const row = rowByDate.get(toDateKey(date));
//       return (
//         row ?? {
//           id: `empty-${toDateKey(date)}`,
//           rosterDate: date,
//           employee: { id: "", employeeId: "", pseudoName: "", name: "No Assignment", email: "", isActive: true },
//           pickupLocation: "-",
//           pickupDateTime: date.toISOString(),
//           dropLocation: "-",
//           dropDateTime: date.toISOString(),
//           status: "ASSIGNED",
//           rosterStatus: undefined,
//           transportStatus: undefined,
//           transportRequestStatus: undefined,
//         }
//       );
//     });
//   }, [groups, weekDates]);

//   const summary = {
//     assignedDays: weeklyRows.filter((row) => row.employee.id).length,
//     presentDays: weeklyRows.filter((row) => row.rosterStatus === "P").length,
//     offDays: weeklyRows.filter((row) => row.employee.id && row.rosterStatus && row.rosterStatus !== "P").length,
//     pendingRequests: weeklyRows.filter((row) => row.transportRequestStatus === "PENDING").length,
//   };

//   const weekStart = weekDates[0];
//   const weekEnd = weekDates[6];

//   return (
//     <section className="space-y-6">
//       {/* Header — light blue banner with dark blue accents */}
//       <div className="relative overflow-hidden rounded-xl border border-blue-200 bg-blue-50 px-5 py-6 text-blue-950 sm:px-6">
//         <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
//           <div>
//             <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">Employee</p>
//             <h1 className="mt-2 text-3xl font-bold text-blue-950">Welcome, {user?.name}</h1>
//             <p className="mt-2 text-sm font-bold text-blue-800">Your weekly roster from {formatRange(weekStart, weekEnd)}</p>
//           </div>
//           <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
//             <label className="grid gap-1 text-sm font-bold text-blue-900">
//               Week Date
//               <input
//                 className="field min-h-11 border-blue-300 bg-white text-ink text-base font-bold"
//                 type="date"
//                 value={rosterDate}
//                 onChange={(event) => setRosterDate(event.target.value)}
//               />
//             </label>
//             <button
//               type="button"
//               className="inline-flex min-h-11 items-center gap-2 rounded-md bg-blue-700 px-4 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800 disabled:opacity-60"
//               onClick={() => void rosterQuery.refetch()}
//               disabled={rosterQuery.isFetching}
//               aria-label="Refresh roster"
//             >
//               <RefreshCw size={16} className={rosterQuery.isFetching ? "animate-spin" : undefined} />
//               Refresh
//             </button>
//           </div>
//         </div>
//       </div>

//       {/* Stat cards — 4 cards matching reference layout */}
//       <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
//         <div className="group rounded-xl border border-blue-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-md">
//           <div className="flex items-center gap-2">
//             <UserRound size={18} className="text-blue-700" />
//             <p className="text-sm font-bold text-steel">Profile</p>
//           </div>
//           <p className="mt-3 text-base font-bold text-ink">{user?.email}</p>
//         </div>
//         <div className="group rounded-xl border border-blue-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-md">
//           <div className="flex items-center gap-2">
//             <CalendarDays size={18} className="text-blue-700" />
//             <p className="text-sm font-bold text-steel">Assigned Days</p>
//           </div>
//           <p className="mt-3 text-base font-bold text-ink">{summary.assignedDays}</p>
//         </div>
//         <div className="group rounded-xl border border-blue-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-md">
//           <div className="flex items-center gap-2">
//             <IdCard size={18} className="text-blue-700" />
//             <p className="text-sm font-bold text-steel">Pending Requests</p>
//           </div>
//           <p className="mt-3 text-base font-bold text-ink">{summary.pendingRequests}</p>
//         </div>
//         <div className="group rounded-xl border border-blue-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-md">
//           <div className="flex items-center gap-2">
//             <Clock3 size={18} className="text-blue-700" />
//             <p className="text-sm font-bold text-steel">Selected Week</p>
//           </div>
//           <p className="mt-3 text-base font-bold text-ink">{formatDate(rosterDate)}</p>
//         </div>
//       </div>

//       {pageError ? (
//         <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
//           <AlertCircle size={17} className="mt-0.5 shrink-0" />
//           {pageError}
//         </div>
//       ) : null}
//       {pageMessage ? (
//         <div className="flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700">
//           <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
//           {pageMessage}
//         </div>
//       ) : null}

//       {/* Weekly Roster Status — matches reference layout with light blue header row */}
//       <div className="overflow-hidden rounded-xl border border-blue-200 bg-white shadow-sm">
//         <div className="flex items-center justify-between gap-3 border-b border-blue-100 px-5 py-4">
//           <div>
//             <p className="text-base font-bold text-ink">Weekly Roster Status</p>
//             <p className="text-sm font-bold text-steel">Status is shown date-wise for your account.</p>
//           </div>
//           <Route className="text-blue-700" size={20} />
//         </div>

//         {rosterQuery.isLoading ? (
//           <div className="m-5 rounded-md border border-blue-200 bg-blue-50 p-4 text-sm font-bold text-steel">
//             Loading your roster...
//           </div>
//         ) : (
//           <div className="overflow-x-auto">
//             <table className="min-w-full divide-y divide-blue-100 text-base font-bold">
//               <thead>
//                 <tr className="bg-blue-50 text-left text-xs uppercase tracking-wide text-blue-800 font-bold">
//                   <th className="px-5 py-3 font-bold">Date</th>
//                   <th className="px-5 py-3 font-bold">Transport</th>
//                   <th className="px-5 py-3 font-bold">Roster Status</th>
//                   <th className="px-5 py-3 font-bold">Request Status</th>
//                   <th className="px-5 py-3 font-bold">Action</th>
//                 </tr>
//               </thead>
//               <tbody className="divide-y divide-blue-100">
//                 {weeklyRows.map((row) => {
//                   const requestType = row.rosterStatus === "P" ? "PICKUP_DISCONTINUATION" : "CAB_REASSIGNMENT";
//                   const canRequest = Boolean(row.employee.id) && !row.transportRequestStatus;
//                   return (
//                     <tr key={row.id} className="transition-colors hover:bg-blue-50/60">
//                       <td className="px-5 py-4">
//                         <p className="font-bold text-ink text-base">{formatDate(row.rosterDate)}</p>
//                         <p className="text-sm font-bold text-steel">{row.employee.id ? row.employee.name : "No assignment"}</p>
//                       </td>
//                       <td className="px-5 py-4">
//                         {row.employee.id ? (
//                           <div className="flex items-start gap-3">
//                             <div className="mt-0.5 rounded-md bg-blue-100 p-1.5 text-blue-700">
//                               <Car size={16} />
//                             </div>
//                             <div className="space-y-1">
//                               <p className="font-bold text-ink text-base">{row.driver?.name ?? "-"}</p>
//                               <p className="text-sm font-bold text-steel">
//                                 {row.cab?.cabNumber ?? "-"} · {row.route?.routeCode ?? "-"} · {row.shift?.shiftName ?? "-"}
//                               </p>
//                               <p className="text-sm font-bold text-steel">Pickup: {formatDateTime(row.pickupDateTime)}</p>
//                             </div>
//                           </div>
//                         ) : (
//                           <p className="font-bold text-steel">No assignment</p>
//                         )}
//                       </td>
//                       <td className="px-5 py-4">
//                         <span className={`inline-flex rounded-full px-2.5 py-1 text-sm font-bold ${rosterClass(row.rosterStatusImported ? row.rosterStatus : undefined)}`}>
//                           {rosterLabel(row.rosterStatus, row.rosterStatusImported)}
//                         </span>
//                       </td>
//                       <td className="px-5 py-4">
//                         {row.transportRequestStatus ? (
//                           <span className={`inline-flex rounded-full px-2.5 py-1 text-sm font-bold ${requestClass(row.transportRequestStatus)}`}>
//                             {row.transportRequestType ? requestLabel(row.transportRequestType) : "Request"} · {row.transportRequestStatus}
//                           </span>
//                         ) : (
//                           <span className="font-bold text-steel">No request</span>
//                         )}
//                       </td>
//                       <td className="px-5 py-4">
//                         {row.employee.id ? (
//                           <button
//                             className="inline-flex items-center gap-2 rounded-md border border-blue-300 bg-white px-3 py-2 text-sm font-bold text-blue-700 shadow-sm transition hover:border-blue-400 hover:bg-blue-50 disabled:opacity-60"
//                             disabled={!canRequest || requestMutation.isPending}
//                             onClick={() => setRequestTarget({ employee: row, requestType })}
//                           >
//                             <Car size={15} />
//                             {requestType === "CAB_REASSIGNMENT" ? "Reassign Cab" : "Cancel"}
//                           </button>
//                         ) : (
//                           <span className="font-bold text-steel">-</span>
//                         )}
//                       </td>
//                     </tr>
//                   );
//                 })}
//               </tbody>
//             </table>
//           </div>
//         )}
//       </div>

//       {requestTarget ? (
//         <div className="fixed inset-0 z-50 grid place-items-end bg-blue-950/55 p-0 sm:place-items-center sm:p-4">
//           <form
//             className="w-full overflow-hidden rounded-t-xl bg-white p-5 shadow-xl sm:max-w-md sm:rounded-xl"
//             onSubmit={(event) => {
//               event.preventDefault();
//               requestMutation.mutate({
//                 employee: requestTarget.employee,
//                 requestType: requestTarget.requestType,
//                 reasonValue: reason,
//               });
//             }}
//           >
//             <div className="-mx-5 -mt-5 mb-5 bg-blue-50 px-5 py-4 text-blue-950">
//               <h2 className="text-lg font-bold">{requestTitle(requestTarget.requestType)}</h2>
//             </div>
//             <p className="mt-1 text-sm font-bold text-steel">{formatDateTime(requestTarget.employee.pickupDateTime)}</p>
//             <div className="mt-4 grid gap-3">
//               <label className="grid gap-1">
//                 <span className="label font-bold">Reason</span>
//                 <textarea
//                   className="field min-h-20 resize-none border-blue-300 bg-white focus:border-blue-500 text-base font-bold"
//                   value={reason}
//                   onChange={(event) => setReason(event.target.value)}
//                   autoFocus
//                   rows={3}
//                 />
//               </label>
//             </div>
//             <div className="mt-5 grid grid-cols-2 gap-2">
//               <button type="button" className="btn-secondary min-h-12 font-bold" onClick={() => setRequestTarget(null)}>
//                 Cancel
//               </button>
//               <button
//                 className="inline-flex items-center justify-center rounded-md bg-blue-700 px-4 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800 disabled:opacity-60 min-h-12"
//                 disabled={requestMutation.isPending || !reason.trim()}
//               >
//                 Submit
//               </button>
//             </div>
//           </form>
//         </div>
//       ) : null}
//     </section>
//   );
// };






import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, CalendarDays, CheckCircle2, Car, IdCard, UserRound, Clock3, RefreshCw, Route } from "lucide-react";
import { useMemo, useState } from "react";
import { ApiClientError } from "../api/client";
import { useAuth } from "../features/auth/AuthProvider";
import { rostersApi } from "../features/rosters/rostersApi";
import { transportApi, type TransportRequestType } from "../features/transport/transportApi";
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
      return "bg-emerald-100 text-emerald-700";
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
      return "bg-amber-100 text-amber-700";
    case "NCNS":
      return "bg-red-100 text-red-700";
    default:
      return "bg-slate-100 text-slate-700";
  }
};

const requestClass = (value?: string | null) => {
  switch (value) {
    case "PENDING":
      return "bg-blue-100 text-blue-800";
    case "APPROVED":
      return "bg-emerald-100 text-emerald-700";
    case "REJECTED":
      return "bg-red-100 text-red-700";
    case "ARRANGED":
      return "bg-amber-100 text-amber-700";
    default:
      return "bg-slate-100 text-slate-700";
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

  /**
   * Sirf wahi dates dikhani hain jinke liye roster actually uploaded/published hai.
   * `groups` me har group ek rosterDate represent karta hai jo backend se aayi hai.
   * Isliye hum sirf unhi dates ko render karenge jo groups me maujood hain.
   */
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

    // Sirf wahi dates jo actually roster me publish hui hain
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
            employee: { id: "", employeeId: "", pseudoName: "", name: "No Assignment", email: "", isActive: true },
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

  // Selected week ki pehli aur aakhri published date nikaalo (header range ke liye)
  const publishedDates = useMemo(() => {
    return weekDates
      .map((date) => toDateKey(date))
      .filter((dateKey) => publishedDateKeys.has(dateKey))
      .map((dateKey) => parseLocalDate(dateKey));
  }, [weekDates, publishedDateKeys]);

  const weekStart = publishedDates[0] ?? parseLocalDate(rosterDate);
  const weekEnd = publishedDates[publishedDates.length - 1] ?? parseLocalDate(rosterDate);

  return (
    <section className="space-y-6">
      {/* Header — light blue banner with dark blue accents */}
      <div className="relative overflow-hidden rounded-xl border border-blue-200 bg-blue-50 px-5 py-6 text-blue-950 sm:px-6">
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">Employee</p>
            <h1 className="mt-2 text-3xl font-bold text-blue-950">Welcome, {user?.name}</h1>
            <p className="mt-2 text-sm font-bold text-blue-800">Your weekly roster from {formatRange(weekStart, weekEnd)}</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <label className="grid gap-1 text-sm font-bold text-blue-900">
              Week Date
              <input
                className="field min-h-11 border-blue-300 bg-white text-ink text-base font-bold"
                type="date"
                value={rosterDate}
                onChange={(event) => setRosterDate(event.target.value)}
              />
            </label>
            <button
              type="button"
              className="inline-flex min-h-11 items-center gap-2 rounded-md bg-blue-700 px-4 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800 disabled:opacity-60"
              onClick={() => void rosterQuery.refetch()}
              disabled={rosterQuery.isFetching}
              aria-label="Refresh roster"
            >
              <RefreshCw size={16} className={rosterQuery.isFetching ? "animate-spin" : undefined} />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Stat cards — 4 cards matching reference layout */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="group rounded-xl border border-blue-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-md">
          <div className="flex items-center gap-2">
            <UserRound size={18} className="text-blue-700" />
            <p className="text-sm font-bold text-steel">Profile</p>
          </div>
          <p className="mt-3 text-base font-bold text-ink">{user?.email}</p>
        </div>
        <div className="group rounded-xl border border-blue-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-md">
          <div className="flex items-center gap-2">
            <CalendarDays size={18} className="text-blue-700" />
            <p className="text-sm font-bold text-steel">Assigned Days</p>
          </div>
          <p className="mt-3 text-base font-bold text-ink">{summary.assignedDays}</p>
        </div>
        <div className="group rounded-xl border border-blue-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-md">
          <div className="flex items-center gap-2">
            <IdCard size={18} className="text-blue-700" />
            <p className="text-sm font-bold text-steel">Pending Requests</p>
          </div>
          <p className="mt-3 text-base font-bold text-ink">{summary.pendingRequests}</p>
        </div>
        <div className="group rounded-xl border border-blue-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-md">
          <div className="flex items-center gap-2">
            <Clock3 size={18} className="text-blue-700" />
            <p className="text-sm font-bold text-steel">Selected Week</p>
          </div>
          <p className="mt-3 text-base font-bold text-ink">{formatDate(rosterDate)}</p>
        </div>
      </div>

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

      {/* Weekly Roster Status — matches reference layout with light blue header row */}
      <div className="overflow-hidden rounded-xl border border-blue-200 bg-white shadow-sm">
        <div className="flex items-center justify-between gap-3 border-b border-blue-100 px-5 py-4">
          <div>
            <p className="text-base font-bold text-ink">Weekly Roster Status</p>
            <p className="text-sm font-bold text-steel">Status is shown date-wise for your account.</p>
          </div>
          <Route className="text-blue-700" size={20} />
        </div>

        {rosterQuery.isLoading ? (
          <div className="m-5 rounded-md border border-blue-200 bg-blue-50 p-4 text-sm font-bold text-steel">
            Loading your roster...
          </div>
        ) : weeklyRows.length === 0 ? (
          <div className="m-5 rounded-md border border-blue-200 bg-blue-50 p-4 text-sm font-bold text-steel">
            No roster published for this week.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-blue-100 text-base font-bold">
              <thead>
                <tr className="bg-blue-50 text-left text-xs uppercase tracking-wide text-blue-800 font-bold">
                  <th className="px-5 py-3 font-bold">Date</th>
                  <th className="px-5 py-3 font-bold">Transport</th>
                  <th className="px-5 py-3 font-bold">Roster Status</th>
                  <th className="px-5 py-3 font-bold">Request Status</th>
                  <th className="px-5 py-3 font-bold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-100">
                {weeklyRows.map((row) => {
                  const requestType = row.rosterStatus === "P" ? "PICKUP_DISCONTINUATION" : "CAB_REASSIGNMENT";
                  const canRequest = Boolean(row.employee.id) && !row.transportRequestStatus;
                  return (
                    <tr key={row.id} className="transition-colors hover:bg-blue-50/60">
                      <td className="px-5 py-4">
                        <p className="font-bold text-ink text-base">{formatDate(row.rosterDate)}</p>
                        <p className="text-sm font-bold text-steel">{row.employee.id ? row.employee.name : "No assignment"}</p>
                      </td>
                      <td className="px-5 py-4">
                        {row.employee.id ? (
                          <div className="flex items-start gap-3">
                            <div className="mt-0.5 rounded-md bg-blue-100 p-1.5 text-blue-700">
                              <Car size={16} />
                            </div>
                            <div className="space-y-1">
                              <p className="font-bold text-ink text-base">{row.driver?.name ?? "-"}</p>
                              <p className="text-sm font-bold text-steel">
                                {row.cab?.cabNumber ?? "-"} · {row.route?.routeCode ?? "-"} · {row.shift?.shiftName ?? "-"}
                              </p>
                              <p className="text-sm font-bold text-steel">Pickup: {formatDateTime(row.pickupDateTime)}</p>
                            </div>
                          </div>
                        ) : (
                          <p className="font-bold text-steel">No assignment</p>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-sm font-bold ${rosterClass(row.rosterStatusImported ? row.rosterStatus : undefined)}`}>
                          {rosterLabel(row.rosterStatus, row.rosterStatusImported)}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        {row.transportRequestStatus ? (
                          <span className={`inline-flex rounded-full px-2.5 py-1 text-sm font-bold ${requestClass(row.transportRequestStatus)}`}>
                            {row.transportRequestType ? requestLabel(row.transportRequestType) : "Request"} · {row.transportRequestStatus}
                          </span>
                        ) : (
                          <span className="font-bold text-steel">No request</span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        {row.employee.id ? (
                          <button
                            className="inline-flex items-center gap-2 rounded-md border border-blue-300 bg-white px-3 py-2 text-sm font-bold text-blue-700 shadow-sm transition hover:border-blue-400 hover:bg-blue-50 disabled:opacity-60"
                            disabled={!canRequest || requestMutation.isPending}
                            onClick={() => setRequestTarget({ employee: row, requestType })}
                          >
                            <Car size={15} />
                            {requestType === "CAB_REASSIGNMENT" ? "Reassign Cab" : "Cancel"}
                          </button>
                        ) : (
                          <span className="font-bold text-steel">-</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {requestTarget ? (
        <div className="fixed inset-0 z-50 grid place-items-end bg-blue-950/55 p-0 sm:place-items-center sm:p-4">
          <form
            className="w-full overflow-hidden rounded-t-xl bg-white p-5 shadow-xl sm:max-w-md sm:rounded-xl"
            onSubmit={(event) => {
              event.preventDefault();
              requestMutation.mutate({
                employee: requestTarget.employee,
                requestType: requestTarget.requestType,
                reasonValue: reason,
              });
            }}
          >
            <div className="-mx-5 -mt-5 mb-5 bg-blue-50 px-5 py-4 text-blue-950">
              <h2 className="text-lg font-bold">{requestTitle(requestTarget.requestType)}</h2>
            </div>
            <p className="mt-1 text-sm font-bold text-steel">{formatDateTime(requestTarget.employee.pickupDateTime)}</p>
            <div className="mt-4 grid gap-3">
              <label className="grid gap-1">
                <span className="label font-bold">Reason</span>
                <textarea
                  className="field min-h-20 resize-none border-blue-300 bg-white focus:border-blue-500 text-base font-bold"
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  autoFocus
                  rows={3}
                />
              </label>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <button type="button" className="btn-secondary min-h-12 font-bold" onClick={() => setRequestTarget(null)}>
                Cancel
              </button>
              <button
                className="inline-flex items-center justify-center rounded-md bg-blue-700 px-4 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800 disabled:opacity-60 min-h-12"
                disabled={requestMutation.isPending || !reason.trim()}
              >
                Submit
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </section>
  );
};