// import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
// import { useState } from "react";
// import { AlertCircle, CheckCircle2, ClipboardList, Eye, RefreshCw, Search, X, XCircle } from "lucide-react";
// import { ApiClientError } from "../../api/client";
// import { formatDate, formatDateTime } from "../../utils/format";
// import { transportApi } from "./transportApi";
// import type { TransportRequest } from "../../types/api";

// const requestTypeLabel = (value: TransportRequest["requestType"]) => {
//   switch (value) {
//     case "CAB_REASSIGNMENT":
//       return "Cab Reassign";
//     case "CAB_ARRANGEMENT":
//       return "Cab Arrangement";
//     case "PICKUP_DISCONTINUATION":
//       return "Cancel";
//   }
// };

// const requestStatusLabel = (value: TransportRequest["status"]) => {
//   switch (value) {
//     case "PENDING":
//       return "Pending";
//     case "APPROVED":
//       return "Accepted";
//     case "REJECTED":
//       return "Rejected";
//     case "ARRANGED":
//       return "Arranged";
//     case "CANCELLED":
//       return "Cancelled";
//   }
// };

// const requestStatusClass = (value: TransportRequest["status"]) => {
//   switch (value) {
//     case "PENDING":
//       return "bg-amber-100 text-amber-700";
//     case "APPROVED":
//       return "bg-emerald-100 text-emerald-700";
//     case "REJECTED":
//       return "bg-red-100 text-red-700";
//     case "ARRANGED":
//       return "bg-blue-100 text-blue-800";
//     case "CANCELLED":
//       return "bg-slate-100 text-slate-700";
//   }
// };

// const entityName = (value: TransportRequest["employeeId"]) => (typeof value === "string" ? value : value?.name ?? value?.pseudoName ?? "Employee");

// const assignmentDate = (value: TransportRequest["assignmentId"]) => {
//   if (value == null || typeof value === "string") return "-";
//   return formatDate(value.rosterDate);
// };

// const assignmentRosterStatus = (value: TransportRequest["assignmentId"]) => {
//   if (value == null || typeof value === "string") return "-";
//   return value.rosterStatus ?? "-";
// };

// const requestId = (request: TransportRequest) => request.id ?? request._id ?? "";
// const displayedRequestTypes: TransportRequest["requestType"][] = ["PICKUP_DISCONTINUATION", "CAB_REASSIGNMENT"];

// interface RequestCardProps {
//   request: TransportRequest;
//   isReviewing?: boolean;
//   onReview?: (id: string, status: "APPROVED" | "REJECTED") => void;
//   history?: boolean;
// }

// const RequestCard = ({ request, isReviewing = false, onReview, history = false }: RequestCardProps) => (
//   <article className={history ? "rounded-lg border border-blue-300 border-l-4 border-l-blue-700 bg-white p-4 shadow-sm transition hover:shadow-md" : "rounded-md border border-line p-4"}>
//     <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
//       <div>
//         <p className="text-base font-bold text-ink">{entityName(request.employeeId)}</p>
//         <p className="text-sm font-bold text-steel">
//           {requestTypeLabel(request.requestType)} - {assignmentDate(request.assignmentId)}
//         </p>
//         <p className="text-sm font-bold text-steel">
//           Roster Status: <span className="font-bold text-ink">{assignmentRosterStatus(request.assignmentId)}</span>
//         </p>
//       </div>
//       <span className={`rounded-full px-2 py-1 text-sm font-bold ${requestStatusClass(request.status)}`}>
//         {requestStatusLabel(request.status)}
//       </span>
//     </div>

//     <div className="mt-3 grid gap-2 text-sm font-bold text-steel sm:grid-cols-2">
//       <p>
//         Reason: <span className="font-bold text-ink">{request.reason}</span>
//       </p>
//       <p>
//         Requested: <span className="font-bold text-ink">{formatDateTime(request.createdAt)}</span>
//       </p>
//       {request.reviewedAt ? (
//         <p>
//           Reviewed: <span className="font-bold text-ink">{formatDateTime(request.reviewedAt)}</span>
//         </p>
//       ) : null}
//     </div>

//     {request.status === "PENDING" && onReview ? (
//       <div className="mt-4 grid gap-2 sm:grid-cols-2">
//         <button
//           className="inline-flex items-center justify-center gap-2 rounded-md bg-blue-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800 disabled:opacity-70 min-h-11"
//           disabled={isReviewing}
//           onClick={() => onReview(requestId(request), "APPROVED")}
//         >
//           <CheckCircle2 size={17} />
//           Accept
//         </button>
//         <button
//           className="btn-danger min-h-11 font-bold"
//           disabled={isReviewing}
//           onClick={() => onReview(requestId(request), "REJECTED")}
//         >
//           <XCircle size={17} />
//           Reject
//         </button>
//       </div>
//     ) : null}
//   </article>
// );

// export const TransportRequestsPanel = () => {
//   const queryClient = useQueryClient();
//   const [historyOpen, setHistoryOpen] = useState(false);
//   const [historySearch, setHistorySearch] = useState("");
//   const [historyType, setHistoryType] = useState<TransportRequest["requestType"] | "">("");
//   const [historyPage, setHistoryPage] = useState(1);
//   const requestsQuery = useQuery({
//     queryKey: ["transport-requests"],
//     queryFn: () => transportApi.listRequests({ status: "PENDING", requestTypes: displayedRequestTypes, limit: 20 }),
//   });
//   const historyQuery = useQuery({
//     queryKey: ["transport-requests-history", historyPage, historySearch, historyType],
//     queryFn: () => transportApi.listRequests({
//       history: true,
//       requestType: historyType || undefined,
//       requestTypes: historyType ? undefined : displayedRequestTypes,
//       search: historySearch,
//       page: historyPage,
//       limit: 20,
//     }),
//     enabled: historyOpen,
//   });

//   const reviewMutation = useMutation({
//     mutationFn: ({ id, status }: { id: string; status: "APPROVED" | "REJECTED" }) => transportApi.reviewRequest({ id, status }),
//     onSuccess: async () => {
//       await queryClient.invalidateQueries({ queryKey: ["transport-requests"] });
//       await queryClient.invalidateQueries({ queryKey: ["transport-requests-history"] });
//       await queryClient.invalidateQueries({ queryKey: ["employee-dashboard"] });
//       await queryClient.invalidateQueries({ queryKey: ["driver-dashboard"] });
//     },
//   });

//   const requests = requestsQuery.data?.items ?? [];

//   return (
//     <section className="rounded-md border border-blue-300 bg-white p-5 shadow-sm">
//       <div className="flex items-center justify-between gap-3">
//         <div>
//           <p className="text-base font-bold text-ink">Cab Reassign Requests</p>
//           <p className="text-sm font-bold text-steel">Approve or reject pending employee requests.</p>
//         </div>
//         <div className="flex items-center gap-2">
//           <button
//             className="btn-secondary px-3 font-bold"
//             onClick={() => void requestsQuery.refetch()}
//             disabled={requestsQuery.isFetching}
//           >
//             <RefreshCw className={requestsQuery.isFetching ? "animate-spin" : ""} size={17} />
//             Refresh
//           </button>
//           <button className="btn-secondary px-3 font-bold" onClick={() => setHistoryOpen(true)}>
//             <Eye size={17} />
//             History
//           </button>
//           <ClipboardList className="text-blue-700" size={20} />
//         </div>
//       </div>

//       {requestsQuery.isLoading ? (
//         <div className="mt-4 rounded-md border border-line bg-blue-50 p-4 text-sm font-bold text-steel">Loading requests...</div>
//       ) : requests.length === 0 ? (
//         <div className="mt-4 rounded-md border border-line bg-blue-50 p-4 text-sm font-bold text-steel">No pending requests found.</div>
//       ) : (
//         <div className="mt-4 space-y-3">
//           {requests.map((request) => (
//             <RequestCard
//               key={requestId(request)}
//               request={request}
//               isReviewing={reviewMutation.isPending}
//               onReview={(id, status) => reviewMutation.mutate({ id, status })}
//             />
//           ))}
//         </div>
//       )}

//       {requestsQuery.error instanceof ApiClientError ? (
//         <div className="mt-4 flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
//           <AlertCircle size={17} className="mt-0.5 shrink-0" />
//           {requestsQuery.error.message}
//         </div>
//       ) : null}

//       {historyOpen ? (
//         <div className="fixed inset-0 z-50 overflow-y-auto bg-blue-950/55 p-4 sm:p-6">
//           <div className="mx-auto my-6 max-w-4xl overflow-hidden rounded-xl border border-blue-300 bg-blue-50 shadow-panel">
//             <div className="flex items-start justify-between gap-4 bg-blue-300 px-5 py-5 text-blue-950 sm:px-6">
//               <div>
//                 <div className="flex items-center gap-2">
//                   <div className="rounded-md bg-blue-700/15 p-2"><ClipboardList size={19} /></div>
//                   <h2 className="text-xl font-bold">Request History</h2>
//                 </div>
//                 <p className="mt-2 text-sm font-bold text-blue-900">Search employee cab cancellation and reassignment requests.</p>
//               </div>
//               <button className="rounded-md border border-blue-700/40 bg-blue-700/10 p-2 text-blue-950 transition hover:bg-blue-700/20" onClick={() => setHistoryOpen(false)} aria-label="Close history">
//                 <X size={17} />
//               </button>
//             </div>
//             <div className="space-y-5 p-5 sm:p-6">
//               <div className="grid gap-3 rounded-lg border border-blue-300 bg-white p-3 shadow-sm sm:grid-cols-[1fr_190px]">
//               <div className="relative">
//                 <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-blue-700" size={17} />
//                 <input
//                   className="field border-blue-400 bg-blue-50 pl-10 focus:border-blue-600 text-base font-bold"
//                   placeholder="Search by employee name or ID"
//                   value={historySearch}
//                   onChange={(event) => {
//                     setHistorySearch(event.target.value);
//                     setHistoryPage(1);
//                   }}
//                 />
//               </div>
//               <select
//                 className="field border-blue-400 bg-blue-50 font-bold text-rail focus:border-blue-600 text-base"
//                 value={historyType}
//                 onChange={(event) => {
//                   setHistoryType(event.target.value as TransportRequest["requestType"] | "");
//                   setHistoryPage(1);
//                 }}
//               >
//                 <option value="">All requests</option>
//                 <option value="PICKUP_DISCONTINUATION">Cancel</option>
//                 <option value="CAB_REASSIGNMENT">Reassign Cab</option>
//               </select>
//               </div>

//               {historyQuery.isLoading ? (
//                 <div className="rounded-md border border-line bg-blue-50 p-4 text-sm font-bold text-steel">Loading history...</div>
//               ) : (historyQuery.data?.items.length ?? 0) === 0 ? (
//                 <div className="rounded-md border border-line bg-blue-50 p-4 text-sm font-bold text-steel">No matching request history found.</div>
//               ) : (
//                 <div className="space-y-3">
//                   {historyQuery.data?.items.map((request) => <RequestCard key={requestId(request)} request={request} history />)}
//                 </div>
//               )}

//               {(historyQuery.data?.pagination.pages ?? 0) > 1 ? (
//                 <div className="flex items-center justify-between gap-3 border-t border-blue-300 pt-4 text-sm font-bold text-steel">
//                   <span className="rounded-full bg-blue-200 px-3 py-1 font-bold text-blue-900">
//                     Page {historyQuery.data?.pagination.page} of {historyQuery.data?.pagination.pages} · {historyQuery.data?.pagination.total} requests
//                   </span>
//                   <div className="flex gap-2">
//                     <button className="btn-secondary font-bold" disabled={historyPage === 1} onClick={() => setHistoryPage((page) => page - 1)}>Previous</button>
//                     <button
//                       className="btn-secondary font-bold"
//                       disabled={historyPage >= (historyQuery.data?.pagination.pages ?? 1)}
//                       onClick={() => setHistoryPage((page) => page + 1)}
//                     >
//                       Next
//                     </button>
//                   </div>
//                 </div>
//               ) : null}
//             </div>
//           </div>
//         </div>
//       ) : null}
//     </section>
//   );
// };









import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { AlertCircle, CheckCircle2, ClipboardList, Eye, RefreshCw, Search, X, XCircle } from "lucide-react";
import { ApiClientError } from "../../api/client";
import { formatDate, formatDateTime } from "../../utils/format";
import { transportApi } from "./transportApi";
import type { TransportRequest } from "../../types/api";

const requestTypeLabel = (value: TransportRequest["requestType"]) => {
  switch (value) {
    case "CAB_REASSIGNMENT":
      return "Cab Reassign";
    case "CAB_ARRANGEMENT":
      return "Cab Arrangement";
    case "PICKUP_DISCONTINUATION":
      return "Cancel";
  }
};

const requestStatusLabel = (value: TransportRequest["status"]) => {
  switch (value) {
    case "PENDING":
      return "Pending";
    case "APPROVED":
      return "Accepted";
    case "REJECTED":
      return "Rejected";
    case "ARRANGED":
      return "Arranged";
    case "CANCELLED":
      return "Cancelled";
  }
};

const requestStatusClass = (value: TransportRequest["status"]) => {
  switch (value) {
    case "PENDING":
      return "bg-amber-50 text-amber-700 ring-amber-200";
    case "APPROVED":
      return "bg-emerald-50 text-emerald-700 ring-emerald-200";
    case "REJECTED":
      return "bg-red-50 text-red-700 ring-red-200";
    case "ARRANGED":
      return "bg-blue-50 text-blue-700 ring-blue-200";
    case "CANCELLED":
      return "bg-slate-50 text-slate-600 ring-slate-200";
  }
};

const requestStatusDot = (value: TransportRequest["status"]) => {
  switch (value) {
    case "PENDING":
      return "bg-amber-500";
    case "APPROVED":
      return "bg-emerald-500";
    case "REJECTED":
      return "bg-red-500";
    case "ARRANGED":
      return "bg-blue-500";
    case "CANCELLED":
      return "bg-slate-400";
  }
};

const entityName = (value: TransportRequest["employeeId"]) => (typeof value === "string" ? value : value?.name ?? value?.pseudoName ?? "Employee");

const assignmentDate = (value: TransportRequest["assignmentId"]) => {
  if (value == null || typeof value === "string") return "-";
  return formatDate(value.rosterDate);
};

const assignmentRosterStatus = (value: TransportRequest["assignmentId"]) => {
  if (value == null || typeof value === "string") return "-";
  return value.rosterStatus ?? "-";
};

const requestId = (request: TransportRequest) => request.id ?? request._id ?? "";
const displayedRequestTypes: TransportRequest["requestType"][] = ["PICKUP_DISCONTINUATION", "CAB_REASSIGNMENT"];

interface RequestCardProps {
  request: TransportRequest;
  isReviewing?: boolean;
  onReview?: (id: string, status: "APPROVED" | "REJECTED") => void;
  history?: boolean;
}

const RequestCard = ({ request, isReviewing = false, onReview, history = false }: RequestCardProps) => (
  <article
    className={
      history
        ? "group relative overflow-hidden rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all duration-300 hover:border-blue-300 hover:shadow-md"
        : "relative overflow-hidden rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all duration-300 hover:border-blue-300 hover:shadow-md sm:p-5"
    }
  >
    <div className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-blue-500 to-blue-600" />

    <div className="flex flex-col gap-3 pl-2 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <p className="break-words text-sm font-bold text-slate-900 sm:text-base">{entityName(request.employeeId)}</p>
        <p className="mt-1 text-xs font-medium text-slate-500 sm:text-sm">
          {requestTypeLabel(request.requestType)} · {assignmentDate(request.assignmentId)}
        </p>
        <p className="mt-0.5 text-xs font-medium text-slate-500 sm:text-sm">
          Roster Status: <span className="font-semibold text-slate-700">{assignmentRosterStatus(request.assignmentId)}</span>
        </p>
      </div>
      <span
        className={`inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ring-inset sm:text-xs ${requestStatusClass(request.status)}`}
      >
        <span className={`h-1.5 w-1.5 rounded-full ${requestStatusDot(request.status)}`} />
        {requestStatusLabel(request.status)}
      </span>
    </div>

    <div className="mt-3 grid gap-2 pl-2 text-xs font-medium text-slate-500 sm:grid-cols-2 sm:text-sm">
      <p className="break-words">
        Reason: <span className="font-semibold text-slate-700">{request.reason}</span>
      </p>
      <p>
        Requested: <span className="font-semibold text-slate-700">{formatDateTime(request.createdAt)}</span>
      </p>
      {request.reviewedAt ? (
        <p>
          Reviewed: <span className="font-semibold text-slate-700">{formatDateTime(request.reviewedAt)}</span>
        </p>
      ) : null}
    </div>

    {request.status === "PENDING" && onReview ? (
      <div className="mt-4 grid gap-2 pl-2 sm:grid-cols-2">
        <button
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-500/25 transition hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-500/30 disabled:opacity-70 sm:text-sm"
          disabled={isReviewing}
          onClick={() => onReview(requestId(request), "APPROVED")}
        >
          <CheckCircle2 size={16} />
          Accept
        </button>
        <button
          className="btn-danger min-h-10 justify-center text-xs font-bold sm:text-sm"
          disabled={isReviewing}
          onClick={() => onReview(requestId(request), "REJECTED")}
        >
          <XCircle size={16} />
          Reject
        </button>
      </div>
    ) : null}
  </article>
);

export const TransportRequestsPanel = () => {
  const queryClient = useQueryClient();
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historySearch, setHistorySearch] = useState("");
  const [historyType, setHistoryType] = useState<TransportRequest["requestType"] | "">("");
  const [historyPage, setHistoryPage] = useState(1);
  const requestsQuery = useQuery({
    queryKey: ["transport-requests"],
    queryFn: () => transportApi.listRequests({ status: "PENDING", requestTypes: displayedRequestTypes, limit: 20 }),
  });
  const historyQuery = useQuery({
    queryKey: ["transport-requests-history", historyPage, historySearch, historyType],
    queryFn: () => transportApi.listRequests({
      history: true,
      requestType: historyType || undefined,
      requestTypes: historyType ? undefined : displayedRequestTypes,
      search: historySearch,
      page: historyPage,
      limit: 20,
    }),
    enabled: historyOpen,
  });

  const reviewMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: "APPROVED" | "REJECTED" }) => transportApi.reviewRequest({ id, status }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["transport-requests"] });
      await queryClient.invalidateQueries({ queryKey: ["transport-requests-history"] });
      await queryClient.invalidateQueries({ queryKey: ["employee-dashboard"] });
      await queryClient.invalidateQueries({ queryKey: ["driver-dashboard"] });
    },
  });

  const requests = requestsQuery.data?.items ?? [];

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm font-bold text-slate-900 sm:text-base">Cab Reassign Requests</p>
          <p className="mt-0.5 text-xs font-medium text-slate-500 sm:text-sm">Approve or reject pending employee requests.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            className="btn-secondary px-3 py-2 text-xs font-semibold sm:text-sm"
            onClick={() => void requestsQuery.refetch()}
            disabled={requestsQuery.isFetching}
          >
            <RefreshCw className={requestsQuery.isFetching ? "animate-spin" : ""} size={16} />
            Refresh
          </button>
          <button className="btn-secondary px-3 py-2 text-xs font-semibold sm:text-sm" onClick={() => setHistoryOpen(true)}>
            <Eye size={16} />
            History
          </button>
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-sm shadow-blue-500/25">
            <ClipboardList size={18} />
          </span>
        </div>
      </div>

      {requestsQuery.isLoading ? (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm font-medium text-slate-600">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600" />
          Loading requests...
        </div>
      ) : requests.length === 0 ? (
        <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm font-medium text-slate-600">
          No pending requests found.
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {requests.map((request) => (
            <RequestCard
              key={requestId(request)}
              request={request}
              isReviewing={reviewMutation.isPending}
              onReview={(id, status) => reviewMutation.mutate({ id, status })}
            />
          ))}
        </div>
      )}

      {requestsQuery.error instanceof ApiClientError ? (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          {requestsQuery.error.message}
        </div>
      ) : null}

      {historyOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/60 p-4 backdrop-blur-sm sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="history-title"
        >
          <div className="my-4 w-full max-w-4xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/20 sm:my-8">
            {/* Sticky Header — gradient banner */}
            <div className="sticky top-0 z-10 relative overflow-hidden bg-gradient-to-br from-blue-600 to-blue-700 px-5 py-5 text-white sm:px-6 sm:py-6">
              <div className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
              <div className="pointer-events-none absolute -bottom-16 -left-8 h-32 w-32 rounded-full bg-white/5 blur-2xl" />

              <div className="relative flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-white ring-1 ring-inset ring-white/25 sm:text-[11px]">
                    <ClipboardList size={11} className="shrink-0" />
                    Request history
                  </span>
                  <h2 id="history-title" className="mt-2 text-xl font-bold tracking-tight sm:text-2xl">
                    Request History
                  </h2>
                  <p className="mt-1 max-w-lg text-xs font-medium leading-relaxed text-blue-100 sm:text-sm">
                    Search employee cab cancellation and reassignment requests.
                  </p>
                </div>
                <button
                  className="shrink-0 rounded-lg border border-white/20 bg-white/10 p-2 text-white transition hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  onClick={() => setHistoryOpen(false)}
                  aria-label="Close history"
                >
                  <X size={17} />
                </button>
              </div>
            </div>

            {/* Scrollable Content Area */}
            <div className="max-h-[70vh] space-y-4 overflow-y-auto bg-slate-50 p-4 sm:space-y-5 sm:p-6">
              <div className="grid gap-2.5 sm:gap-3 grid-cols-1 sm:grid-cols-[1fr_190px] rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    size={16}
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    className="field-search h-10 w-full text-xs font-medium sm:text-sm"
                    placeholder="Search by employee name or ID"
                    value={historySearch}
                    onChange={(event) => {
                      setHistorySearch(event.target.value);
                      setHistoryPage(1);
                    }}
                    aria-label="Search request history"
                  />
                </div>
                <select
                  className="field h-10 w-full border-slate-200 bg-white text-xs font-medium text-rail focus:border-blue-500 sm:text-sm"
                  value={historyType}
                  onChange={(event) => {
                    setHistoryType(event.target.value as TransportRequest["requestType"] | "");
                    setHistoryPage(1);
                  }}
                >
                  <option value="">All requests</option>
                  <option value="PICKUP_DISCONTINUATION">Cancel</option>
                  <option value="CAB_REASSIGNMENT">Reassign Cab</option>
                </select>
              </div>

              {historyQuery.isLoading ? (
                <div className="flex items-center gap-2 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm font-medium text-slate-600">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600" />
                  Loading history...
                </div>
              ) : (historyQuery.data?.items.length ?? 0) === 0 ? (
                <div className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm font-medium text-slate-600">
                  No matching request history found.
                </div>
              ) : (
                <div className="space-y-3">
                  {historyQuery.data?.items.map((request) => <RequestCard key={requestId(request)} request={request} history />)}
                </div>
              )}

              {/* Pagination */}
              {(historyQuery.data?.pagination.pages ?? 0) > 1 ? (
                <div className="flex flex-col gap-3 border-t border-slate-200 pt-4 text-xs font-medium text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:text-sm">
                  <span className="rounded-full bg-blue-100 px-3 py-1 text-center text-[11px] font-bold text-blue-700 ring-1 ring-inset ring-blue-200 sm:text-xs">
                    Page {historyQuery.data?.pagination.page} of {historyQuery.data?.pagination.pages} · {historyQuery.data?.pagination.total} requests
                  </span>
                  <div className="flex justify-center gap-2 sm:justify-end">
                    <button
                      className="btn-secondary px-3 py-2 text-xs font-semibold sm:text-sm"
                      disabled={historyPage === 1}
                      onClick={() => setHistoryPage((page) => page - 1)}
                    >
                      Previous
                    </button>
                    <button
                      className="btn-secondary px-3 py-2 text-xs font-semibold sm:text-sm"
                      disabled={historyPage >= (historyQuery.data?.pagination.pages ?? 1)}
                      onClick={() => setHistoryPage((page) => page + 1)}
                    >
                      Next
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
};