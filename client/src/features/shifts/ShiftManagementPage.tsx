// import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
// import { Edit3, Plus, Search, ToggleLeft, ToggleRight } from "lucide-react";
// import { useEffect, useState } from "react";
// import { ApiClientError } from "../../api/client";
// import { formatTime } from "../../utils/format";
// import type { Shift } from "../../types/api";
// import { ShiftFormModal } from "./ShiftFormModal";
// import { shiftsApi, type ShiftPayload } from "./shiftsApi";

// const PAGE_SIZE = 10;

// export const ShiftManagementPage = () => {
//   const queryClient = useQueryClient();
//   const [search, setSearch] = useState("");
//   const [status, setStatus] = useState<"active" | "inactive" | "">("");
//   const [page, setPage] = useState(1);
//   const [showCreate, setShowCreate] = useState(false);
//   const [editingShift, setEditingShift] = useState<Shift | null>(null);
//   const [pageError, setPageError] = useState<string | null>(null);

//   useEffect(() => {
//     setPage(1);
//   }, [search, status]);

//   const shiftsQuery = useQuery({
//     queryKey: ["shifts", { search, status, page, limit: PAGE_SIZE }],
//     queryFn: () => shiftsApi.list({ search, status, page, limit: PAGE_SIZE }),
//   });

//   const invalidateShifts = () => queryClient.invalidateQueries({ queryKey: ["shifts"] });

//   const createMutation = useMutation({
//     mutationFn: (payload: ShiftPayload) => shiftsApi.create(payload),
//     onSuccess: () => {
//       setShowCreate(false);
//       setPageError(null);
//       void invalidateShifts();
//     },
//     onError: (error) => {
//       setPageError(error instanceof ApiClientError ? error.message : "Unable to save shift.");
//     },
//   });

//   const updateMutation = useMutation({
//     mutationFn: ({ id, payload }: { id: string; payload: Partial<ShiftPayload> }) => shiftsApi.update(id, payload),
//     onSuccess: () => {
//       setEditingShift(null);
//       setPageError(null);
//       void invalidateShifts();
//     },
//     onError: (error) => {
//       setPageError(error instanceof ApiClientError ? error.message : "Unable to save shift.");
//     },
//   });

//   const toggleMutation = useMutation({
//     mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => shiftsApi.updateStatus(id, isActive),
//     onSuccess: () => void invalidateShifts(),
//   });

//   const shifts = shiftsQuery.data?.items ?? [];
//   const totalPages = shiftsQuery.data?.pagination.pages ?? 1;

//   return (
//     <section className="space-y-5">
//       <div className="relative overflow-hidden rounded-xl bg-cargo px-6 py-6 text-white shadow-panel">
//         <div className="absolute -right-10 -top-14 h-44 w-44 rounded-full bg-white/10" />
//         <div className="absolute -bottom-20 right-36 h-40 w-40 rounded-full border-[20px] border-white/10" />
//         <div className="relative flex flex-col justify-between gap-4 md:flex-row md:items-end">
//           <div>
//             <p className="text-sm font-bold uppercase tracking-[0.18em] text-white/75">Scheduling</p>
//             <h1 className="mt-2 text-3xl font-bold">Shift management</h1>
//             <p className="mt-2 max-w-2xl text-base font-bold text-white/80">Create explicit daytime and overnight shifts for roster planning.</p>
//           </div>
//           <button className="inline-flex items-center gap-2 rounded-md bg-white px-4 py-2.5 text-sm font-bold text-cargo shadow-sm transition hover:bg-mist" onClick={() => { setPageError(null); setShowCreate(true); }}>
//             <Plus size={17} />
//             Add Shift
//           </button>
//         </div>
//       </div>

//       <div className="rounded-xl border border-cargo/15 bg-white p-4 shadow-sm">
//         <div className="grid gap-3 md:grid-cols-[1fr_180px]">
//           <div className="relative">
//             <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-cargo" size={17} />
//             <input className="field border-cargo/20 bg-mist pl-10 focus:border-cargo text-base font-bold" placeholder="Search by name or code" value={search} onChange={(event) => setSearch(event.target.value)} />
//           </div>
//           <select className="field border-cargo/20 bg-mist font-bold text-rail focus:border-cargo text-base" value={status} onChange={(event) => setStatus(event.target.value as typeof status)}>
//             <option value="">All statuses</option>
//             <option value="active">Active</option>
//             <option value="inactive">Inactive</option>
//           </select>
//         </div>
//       </div>

//       {pageError ? <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">{pageError}</div> : null}

//       <div className="overflow-hidden rounded-xl border border-cargo/15 bg-white shadow-sm">
//         <div className="overflow-x-auto">
//           <table className="w-full min-w-[900px] text-left text-base font-bold">
//             <thead className="border-b border-cargo/15 bg-cargo/10 text-sm uppercase tracking-wide text-cargo font-bold">
//               <tr>
//                 <th className="px-4 py-3 font-bold">Shift</th>
//                 <th className="px-4 py-3 font-bold">Code</th>
//                 <th className="px-4 py-3 font-bold">Window</th>
//                 <th className="px-4 py-3 font-bold">Overnight</th>
//                 <th className="px-4 py-3 font-bold">Status</th>
//                 <th className="px-4 py-3 text-right font-bold">Actions</th>
//               </tr>
//             </thead>
//             <tbody className="divide-y divide-line">
//               {shiftsQuery.isLoading ? (
//                 <tr>
//                   <td className="px-4 py-8 text-center text-steel" colSpan={6}>
//                     Loading shifts...
//                   </td>
//                 </tr>
//               ) : shifts.length === 0 ? (
//                 <tr>
//                   <td className="px-4 py-8 text-center text-steel" colSpan={6}>
//                     No shifts found. Create one to begin roster planning.
//                   </td>
//                 </tr>
//               ) : (
//                 shifts.map((shift) => (
//                   <tr key={shift.id} className="transition-colors hover:bg-cargo/[0.035]">
//                     <td className="px-4 py-3 font-bold text-ink">{shift.shiftName}</td>
//                     <td className="px-4 py-3 font-bold text-steel">{shift.shiftCode}</td>
//                     <td className="px-4 py-3 font-bold text-steel">
//                       {formatTime(shift.startTime)} - {formatTime(shift.endTime)}
//                     </td>
//                     <td className="px-4 py-3 font-bold text-steel">{shift.isOvernight ? "Yes" : "No"}</td>
//                     <td className="px-4 py-3">
//                       <span className={`rounded-full px-2 py-1 text-sm font-bold ${shift.isActive ? "bg-cargo/10 text-cargo" : "bg-red-50 text-red-700"}`}>
//                         {shift.isActive ? "Active" : "Inactive"}
//                       </span>
//                     </td>
//                     <td className="px-4 py-3">
//                       <div className="flex justify-end gap-2">
//                         <button className="btn-secondary px-2" onClick={() => setEditingShift(shift)} aria-label={`Edit ${shift.shiftName}`}>
//                           <Edit3 size={16} />
//                         </button>
//                         <button
//                           className={shift.isActive ? "btn-danger px-2" : "btn-secondary px-2"}
//                           onClick={() => toggleMutation.mutate({ id: shift.id, isActive: !shift.isActive })}
//                         >
//                           {shift.isActive ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
//                         </button>
//                       </div>
//                     </td>
//                   </tr>
//                 ))
//               )}
//             </tbody>
//           </table>
//         </div>
//       </div>

//       <div className="flex items-center justify-between gap-3 rounded-xl border border-cargo/15 bg-white px-4 py-3 shadow-sm">
//         <p className="rounded-full bg-cargo/10 px-3 py-1 text-sm font-bold text-cargo">
//           Page {shiftsQuery.data?.pagination.page ?? 1} of {totalPages}
//         </p>
//         <div className="flex items-center gap-2">
//           <button className="btn-secondary px-3 py-2 font-bold" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1}>
//             Prev
//           </button>
//           <button className="btn-secondary px-3 py-2 font-bold" onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={page >= totalPages}>
//             Next
//           </button>
//         </div>
//       </div>

//       {showCreate ? (
//         <ShiftFormModal
//           onClose={() => setShowCreate(false)}
//           onSubmit={async (payload) => {
//             await createMutation.mutateAsync(payload);
//           }}
//         />
//       ) : null}

//       {editingShift ? (
//         <ShiftFormModal
//           shift={editingShift}
//           onClose={() => setEditingShift(null)}
//           onSubmit={async (payload) => {
//             await updateMutation.mutateAsync({ id: editingShift.id, payload });
//           }}
//         />
//       ) : null}
//     </section>
//   );
// };








import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Edit3, Plus, Search, ToggleLeft, ToggleRight, Clock } from "lucide-react";
import { useEffect, useState } from "react";
import { ApiClientError } from "../../api/client";
import { formatTime } from "../../utils/format";
import type { Shift } from "../../types/api";
import { ShiftFormModal } from "./ShiftFormModal";
import { shiftsApi, type ShiftPayload } from "./shiftsApi";

const PAGE_SIZE = 10;

export const ShiftManagementPage = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"active" | "inactive" | "">("");
  const [page, setPage] = useState(1);
  const [showCreate, setShowCreate] = useState(false);
  const [editingShift, setEditingShift] = useState<Shift | null>(null);
  const [pageError, setPageError] = useState<string | null>(null);

  useEffect(() => {
    setPage(1);
  }, [search, status]);

  const shiftsQuery = useQuery({
    queryKey: ["shifts", { search, status, page, limit: PAGE_SIZE }],
    queryFn: () => shiftsApi.list({ search, status, page, limit: PAGE_SIZE }),
  });

  const invalidateShifts = () => queryClient.invalidateQueries({ queryKey: ["shifts"] });

  const createMutation = useMutation({
    mutationFn: (payload: ShiftPayload) => shiftsApi.create(payload),
    onSuccess: () => {
      setShowCreate(false);
      setPageError(null);
      void invalidateShifts();
    },
    onError: (error) => {
      setPageError(error instanceof ApiClientError ? error.message : "Unable to save shift.");
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<ShiftPayload> }) => shiftsApi.update(id, payload),
    onSuccess: () => {
      setEditingShift(null);
      setPageError(null);
      void invalidateShifts();
    },
    onError: (error) => {
      setPageError(error instanceof ApiClientError ? error.message : "Unable to save shift.");
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => shiftsApi.updateStatus(id, isActive),
    onSuccess: () => void invalidateShifts(),
  });

  const shifts = shiftsQuery.data?.items ?? [];
  const totalPages = shiftsQuery.data?.pagination.pages ?? 1;

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5 px-4 py-6 sm:space-y-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Header — gradient banner */}
      <div className="relative overflow-hidden rounded-2xl border border-blue-200/70 bg-gradient-to-br from-white via-blue-50/40 to-blue-50 px-5 py-6 shadow-sm sm:px-8 sm:py-7">
        <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-blue-200/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-10 h-40 w-40 rounded-full bg-sky-200/30 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-600/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-blue-700 ring-1 ring-inset ring-blue-600/20 sm:text-[11px]">
              Scheduling
            </span>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-blue-950 sm:text-3xl">
              Shift management
            </h1>
            <p className="mt-1.5 max-w-2xl text-xs font-medium leading-relaxed text-blue-800/90 sm:text-sm">
              Create explicit daytime and overnight shifts for roster planning.
            </p>
          </div>
          <button
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-500/25 transition hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-500/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:w-auto sm:px-5 sm:text-sm"
            onClick={() => { setPageError(null); setShowCreate(true); }}
          >
            <Plus size={17} />
            Add Shift
          </button>
        </div>
      </div>

      {/* Filter card */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-3 shadow-sm sm:p-4">
        <div className="grid gap-2.5 sm:gap-3 grid-cols-1 sm:grid-cols-2 md:grid-cols-[minmax(220px,1fr)_180px]">
          <div className="relative sm:col-span-2 md:col-span-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              size={16}
              aria-hidden="true"
            />
            <input
              type="search"
              className="field-search h-10 w-full text-xs font-medium sm:text-sm"
              placeholder="Search by name or code"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search shifts"
            />
          </div>
          <select
            className="field h-10 w-full border-slate-200 bg-white py-1 text-xs font-medium text-rail focus:border-blue-500 sm:text-sm"
            value={status}
            onChange={(event) => setStatus(event.target.value as typeof status)}
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>

      {pageError ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">{pageError}</div>
      ) : null}

      {/* Table card */}
      <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm">
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[900px] text-left text-[11px] font-medium sm:text-xs">
            <thead className="border-b border-slate-200 bg-gradient-to-r from-blue-50 to-slate-50 text-[9px] font-bold uppercase tracking-wider text-blue-800 sm:text-[10px]">
              <tr>
                <th className="px-3 py-3 sm:px-4">Shift</th>
                <th className="px-3 py-3 sm:px-4">Code</th>
                <th className="px-3 py-3 sm:px-4">Window</th>
                <th className="px-3 py-3 sm:px-4">Overnight</th>
                <th className="px-3 py-3 sm:px-4">Status</th>
                <th className="px-3 py-3 text-right sm:px-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {shiftsQuery.isLoading ? (
                <tr>
                  <td className="px-4 py-10 text-center text-sm text-slate-500" colSpan={6}>
                    <span className="inline-flex items-center gap-2">
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600" />
                      Loading shifts...
                    </span>
                  </td>
                </tr>
              ) : shifts.length === 0 ? (
                <tr>
                  <td className="px-4 py-10 text-center text-sm text-slate-500" colSpan={6}>
                    No shifts found. Create one to begin roster planning.
                  </td>
                </tr>
              ) : (
                shifts.map((shift) => (
                  <tr key={shift.id} className="transition-colors hover:bg-blue-50/50">
                    <td className="px-3 py-3 font-semibold text-slate-900 sm:px-4">{shift.shiftName}</td>
                    <td className="px-3 py-3 text-slate-500 sm:px-4">{shift.shiftCode}</td>
                    <td className="px-3 py-3 text-slate-500 sm:px-4">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock size={12} className="shrink-0 text-slate-400" />
                        {formatTime(shift.startTime)} - {formatTime(shift.endTime)}
                      </span>
                    </td>
                    <td className="px-3 py-3 sm:px-4">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold ring-1 ring-inset sm:text-xs ${
                          shift.isOvernight
                            ? "bg-indigo-50 text-indigo-700 ring-indigo-200"
                            : "bg-slate-50 text-slate-600 ring-slate-200"
                        }`}
                      >
                        {shift.isOvernight ? "Yes" : "No"}
                      </span>
                    </td>
                    <td className="px-3 py-3 sm:px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ring-inset sm:text-xs ${
                          shift.isActive
                            ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                            : "bg-red-50 text-red-700 ring-red-200"
                        }`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${shift.isActive ? "bg-emerald-500" : "bg-red-500"}`} />
                        {shift.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-3 py-3 sm:px-4">
                      <div className="flex justify-end gap-1.5">
                        <button
                          className="btn-secondary px-2 py-1.5"
                          onClick={() => setEditingShift(shift)}
                          aria-label={`Edit ${shift.shiftName}`}
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          className={shift.isActive ? "btn-danger px-2 py-1.5" : "btn-secondary px-2 py-1.5"}
                          onClick={() => toggleMutation.mutate({ id: shift.id, isActive: !shift.isActive })}
                          aria-label={shift.isActive ? `Deactivate ${shift.shiftName}` : `Activate ${shift.shiftName}`}
                        >
                          {shift.isActive ? <ToggleRight size={15} /> : <ToggleLeft size={15} />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile cards */}
        <div className="space-y-3 p-4 md:hidden">
          {shiftsQuery.isLoading ? (
            <div className="flex items-center gap-2 rounded-lg border border-blue-100 bg-blue-50 p-4 text-sm font-medium text-slate-600">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600" />
              Loading shifts...
            </div>
          ) : shifts.length === 0 ? (
            <div className="rounded-lg border border-blue-100 bg-blue-50 p-4 text-sm font-medium text-slate-600">
              No shifts found. Create one to begin roster planning.
            </div>
          ) : (
            shifts.map((shift) => (
              <div
                key={shift.id}
                className="group relative overflow-hidden rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all duration-300 hover:border-blue-300 hover:shadow-md"
              >
                <div className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-blue-500 to-blue-600" />

                <div className="flex items-start justify-between gap-3 pl-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-sm shadow-blue-500/25">
                        <Clock size={16} />
                      </span>
                      <p className="break-words text-base font-bold text-slate-900">{shift.shiftName}</p>
                    </div>
                    <p className="mt-1.5 text-xs font-semibold text-slate-500">{shift.shiftCode}</p>
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ring-inset ${
                      shift.isActive
                        ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                        : "bg-red-50 text-red-700 ring-red-200"
                    }`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${shift.isActive ? "bg-emerald-500" : "bg-red-500"}`} />
                    {shift.isActive ? "Active" : "Inactive"}
                  </span>
                </div>

                <div className="mt-3 grid gap-1.5 pl-2 text-xs font-medium text-slate-600">
                  <p className="inline-flex items-center gap-1.5">
                    <Clock size={12} className="shrink-0 text-slate-400" />
                    {formatTime(shift.startTime)} - {formatTime(shift.endTime)}
                  </p>
                  <p>
                    <span className="text-slate-400">Overnight:</span>{" "}
                    <span className={shift.isOvernight ? "font-semibold text-indigo-700" : "text-slate-600"}>
                      {shift.isOvernight ? "Yes" : "No"}
                    </span>
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap gap-2 pl-2">
                  <button
                    className="btn-secondary px-3 py-2 text-xs font-bold"
                    onClick={() => setEditingShift(shift)}
                  >
                    <Edit3 size={15} />
                    Edit
                  </button>
                  <button
                    className={shift.isActive ? "btn-danger px-3 py-2 text-xs font-bold" : "btn-secondary px-3 py-2 text-xs font-bold"}
                    onClick={() => toggleMutation.mutate({ id: shift.id, isActive: !shift.isActive })}
                  >
                    {shift.isActive ? <ToggleRight size={15} /> : <ToggleLeft size={15} />}
                    {shift.isActive ? "Deactivate" : "Activate"}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {shiftsQuery.error ? (
          <div className="border-t border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
            Could not load shifts. Check your token and API connection.
          </div>
        ) : null}
      </div>

      {/* Pagination card */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <p className="rounded-full bg-blue-100 px-3 py-1 text-center text-xs font-bold text-blue-800 sm:text-sm">
          Page {shiftsQuery.data?.pagination.page ?? 1} of {totalPages}
        </p>
        <div className="flex items-center justify-center gap-2 sm:justify-end">
          <button
            className="btn-secondary px-3 py-2 text-xs font-semibold sm:text-sm"
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            disabled={page <= 1}
          >
            Prev
          </button>
          <button
            className="btn-secondary px-3 py-2 text-xs font-semibold sm:text-sm"
            onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
            disabled={page >= totalPages}
          >
            Next
          </button>
        </div>
      </div>

      {showCreate ? (
        <ShiftFormModal
          onClose={() => setShowCreate(false)}
          onSubmit={async (payload) => {
            await createMutation.mutateAsync(payload);
          }}
        />
      ) : null}

      {editingShift ? (
        <ShiftFormModal
          shift={editingShift}
          onClose={() => setEditingShift(null)}
          onSubmit={async (payload) => {
            await updateMutation.mutateAsync({ id: editingShift.id, payload });
          }}
        />
      ) : null}
    </section>
  );
};