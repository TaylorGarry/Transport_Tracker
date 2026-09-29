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
      return "bg-amber-100 text-amber-700";
    case "APPROVED":
      return "bg-emerald-100 text-emerald-700";
    case "REJECTED":
      return "bg-red-100 text-red-700";
    case "ARRANGED":
      return "bg-blue-100 text-blue-800";
    case "CANCELLED":
      return "bg-slate-100 text-slate-700";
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
  <article className={history ? "rounded-lg border border-blue-300 border-l-4 border-l-blue-700 bg-white p-4 shadow-sm transition hover:shadow-md" : "rounded-md border border-line p-4"}>
    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <p className="text-base font-bold text-ink">{entityName(request.employeeId)}</p>
        <p className="text-sm font-bold text-steel">
          {requestTypeLabel(request.requestType)} - {assignmentDate(request.assignmentId)}
        </p>
        <p className="text-sm font-bold text-steel">
          Roster Status: <span className="font-bold text-ink">{assignmentRosterStatus(request.assignmentId)}</span>
        </p>
      </div>
      <span className={`rounded-full px-2 py-1 text-sm font-bold ${requestStatusClass(request.status)}`}>
        {requestStatusLabel(request.status)}
      </span>
    </div>

    <div className="mt-3 grid gap-2 text-sm font-bold text-steel sm:grid-cols-2">
      <p>
        Reason: <span className="font-bold text-ink">{request.reason}</span>
      </p>
      <p>
        Requested: <span className="font-bold text-ink">{formatDateTime(request.createdAt)}</span>
      </p>
      {request.reviewedAt ? (
        <p>
          Reviewed: <span className="font-bold text-ink">{formatDateTime(request.reviewedAt)}</span>
        </p>
      ) : null}
    </div>

    {request.status === "PENDING" && onReview ? (
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <button
          className="inline-flex items-center justify-center gap-2 rounded-md bg-blue-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800 disabled:opacity-70 min-h-11"
          disabled={isReviewing}
          onClick={() => onReview(requestId(request), "APPROVED")}
        >
          <CheckCircle2 size={17} />
          Accept
        </button>
        <button
          className="btn-danger min-h-11 font-bold"
          disabled={isReviewing}
          onClick={() => onReview(requestId(request), "REJECTED")}
        >
          <XCircle size={17} />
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
    <section className="rounded-md border border-blue-300 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-base font-bold text-ink">Cab Reassign Requests</p>
          <p className="text-sm font-bold text-steel">Approve or reject pending employee requests.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            className="btn-secondary px-3 font-bold"
            onClick={() => void requestsQuery.refetch()}
            disabled={requestsQuery.isFetching}
          >
            <RefreshCw className={requestsQuery.isFetching ? "animate-spin" : ""} size={17} />
            Refresh
          </button>
          <button className="btn-secondary px-3 font-bold" onClick={() => setHistoryOpen(true)}>
            <Eye size={17} />
            History
          </button>
          <ClipboardList className="text-blue-700" size={20} />
        </div>
      </div>

      {requestsQuery.isLoading ? (
        <div className="mt-4 rounded-md border border-line bg-blue-50 p-4 text-sm font-bold text-steel">Loading requests...</div>
      ) : requests.length === 0 ? (
        <div className="mt-4 rounded-md border border-line bg-blue-50 p-4 text-sm font-bold text-steel">No pending requests found.</div>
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
        <div className="mt-4 flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          {requestsQuery.error.message}
        </div>
      ) : null}

      {historyOpen ? (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-blue-950/55 p-4 sm:p-6">
          <div className="mx-auto my-6 max-w-4xl overflow-hidden rounded-xl border border-blue-300 bg-blue-50 shadow-panel">
            {/* Sticky Header */}
            <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-blue-300 bg-blue-300 px-5 py-5 text-blue-950 sm:px-6">
              <div>
                <div className="flex items-center gap-2">
                  <div className="rounded-md bg-blue-700/15 p-2"><ClipboardList size={19} /></div>
                  <h2 className="text-xl font-bold">Request History</h2>
                </div>
                <p className="mt-2 text-sm font-bold text-blue-900">Search employee cab cancellation and reassignment requests.</p>
              </div>
              <button className="rounded-md border border-blue-700/40 bg-blue-700/10 p-2 text-blue-950 transition hover:bg-blue-700/20" onClick={() => setHistoryOpen(false)} aria-label="Close history">
                <X size={17} />
              </button>
            </div>

            {/* Scrollable Content Area */}
            <div className="max-h-[70vh] overflow-y-auto p-5 sm:p-6 space-y-5">
              <div className="grid gap-3 rounded-lg border border-blue-300 bg-white p-3 shadow-sm sm:grid-cols-[1fr_190px]">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-blue-700" size={17} />
                  <input
                    className="field border-blue-400 bg-blue-50 pl-10 focus:border-blue-600 text-base font-bold"
                    placeholder="Search by employee name or ID"
                    value={historySearch}
                    onChange={(event) => {
                      setHistorySearch(event.target.value);
                      setHistoryPage(1);
                    }}
                  />
                </div>
                <select
                  className="field border-blue-400 bg-blue-50 font-bold text-rail focus:border-blue-600 text-base"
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
                <div className="rounded-md border border-line bg-blue-50 p-4 text-sm font-bold text-steel">Loading history...</div>
              ) : (historyQuery.data?.items.length ?? 0) === 0 ? (
                <div className="rounded-md border border-line bg-blue-50 p-4 text-sm font-bold text-steel">No matching request history found.</div>
              ) : (
                <div className="space-y-3">
                  {historyQuery.data?.items.map((request) => <RequestCard key={requestId(request)} request={request} history />)}
                </div>
              )}

              {/* Pagination */}
              {(historyQuery.data?.pagination.pages ?? 0) > 1 ? (
                <div className="flex items-center justify-between gap-3 border-t border-blue-300 pt-4 text-sm font-bold text-steel">
                  <span className="rounded-full bg-blue-200 px-3 py-1 font-bold text-blue-900">
                    Page {historyQuery.data?.pagination.page} of {historyQuery.data?.pagination.pages} · {historyQuery.data?.pagination.total} requests
                  </span>
                  <div className="flex gap-2">
                    <button className="btn-secondary font-bold" disabled={historyPage === 1} onClick={() => setHistoryPage((page) => page - 1)}>Previous</button>
                    <button
                      className="btn-secondary font-bold"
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