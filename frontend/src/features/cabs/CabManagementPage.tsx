// import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
// import { Edit3, Plus, Search, ToggleLeft, ToggleRight } from "lucide-react";
// import { useEffect, useState } from "react";
// import { ApiClientError } from "../../api/client";
// import type { Cab } from "../../types/api";
// import { CabFormModal } from "./CabFormModal";
// import { cabsApi, type CabPayload } from "./cabsApi";

// const PAGE_SIZE = 10;

// export const CabManagementPage = () => {
//   const queryClient = useQueryClient();
//   const [search, setSearch] = useState("");
//   const [status, setStatus] = useState<"active" | "inactive" | "">("");
//   const [page, setPage] = useState(1);
//   const [showCreate, setShowCreate] = useState(false);
//   const [editingCab, setEditingCab] = useState<Cab | null>(null);
//   const [pageError, setPageError] = useState<string | null>(null);

//   useEffect(() => {
//     setPage(1);
//   }, [search, status]);

//   const cabsQuery = useQuery({
//     queryKey: ["cabs", { search, status, page, limit: PAGE_SIZE }],
//     queryFn: () => cabsApi.list({ search, status, page, limit: PAGE_SIZE }),
//   });

//   const invalidateCabs = () => queryClient.invalidateQueries({ queryKey: ["cabs"] });

//   const createMutation = useMutation({
//     mutationFn: (payload: CabPayload) => cabsApi.create(payload),
//     onSuccess: () => {
//       setShowCreate(false);
//       setPageError(null);
//       void invalidateCabs();
//     },
//     onError: (error) => {
//       setPageError(error instanceof ApiClientError ? error.message : "Unable to save cab.");
//     },
//   });

//   const updateMutation = useMutation({
//     mutationFn: ({ id, payload }: { id: string; payload: Partial<CabPayload> }) => cabsApi.update(id, payload),
//     onSuccess: () => {
//       setEditingCab(null);
//       setPageError(null);
//       void invalidateCabs();
//     },
//     onError: (error) => {
//       setPageError(error instanceof ApiClientError ? error.message : "Unable to save cab.");
//     },
//   });

//   const statusMutation = useMutation({
//     mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => cabsApi.updateStatus(id, isActive),
//     onSuccess: () => void invalidateCabs(),
//     onError: (error) => {
//       setPageError(error instanceof ApiClientError ? error.message : "Unable to update cab status.");
//     },
//   });

//   const cabs = cabsQuery.data?.items ?? [];
//   const totalPages = cabsQuery.data?.pagination.pages ?? 1;

//   return (
//     <section className="space-y-5">
//       <div className="relative overflow-hidden rounded-xl bg-cargo px-6 py-6 text-white shadow-panel">
//         <div className="absolute -right-10 -top-14 h-44 w-44 rounded-full bg-white/10" />
//         <div className="absolute -bottom-20 right-36 h-40 w-40 rounded-full border-[20px] border-white/10" />
//         <div className="relative flex flex-col justify-between gap-4 md:flex-row md:items-end">
//           <div>
//           <p className="text-sm font-bold uppercase tracking-[0.18em] text-white/75">Fleet</p>
//           <h1 className="mt-2 text-3xl font-bold">Cab management</h1>
//           <p className="mt-2 max-w-2xl text-base font-bold text-white/80">Track cab records, capacity, and activation status.</p>
//           </div>
//           <button
//             className="inline-flex items-center gap-2 rounded-md bg-white px-4 py-2.5 text-sm font-bold text-cargo shadow-sm transition hover:bg-mist"
//             onClick={() => {
//               setPageError(null);
//               setShowCreate(true);
//             }}
//           >
//             <Plus size={17} />
//             Add Cab
//           </button>
//         </div>
//       </div>

//       <div className="rounded-xl border border-cargo/15 bg-white p-4 shadow-sm">
//         <div className="grid gap-3 md:grid-cols-[1fr_200px]">
//           <div className="relative">
//             <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-cargo" size={17} />
//             <input
//               className="field border-cargo/20 bg-mist pl-10 focus:border-cargo text-base font-bold"
//               placeholder="Search by cab number or registration"
//               value={search}
//               onChange={(event) => setSearch(event.target.value)}
//             />
//           </div>
//           <select className="field border-cargo/20 bg-mist font-bold text-rail focus:border-cargo text-base" value={status} onChange={(event) => setStatus(event.target.value as typeof status)}>
//             <option value="">All statuses</option>
//             <option value="active">Active</option>
//             <option value="inactive">Inactive</option>
//           </select>
//         </div>
//       </div>

//       {pageError ? (
//         <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">{pageError}</div>
//       ) : null}

//       <div className="overflow-hidden rounded-xl border border-cargo/15 bg-white shadow-sm">
//         <div className="overflow-x-auto">
//           <table className="w-full min-w-[900px] text-left text-base font-bold">
//             <thead className="border-b border-cargo/15 bg-cargo/10 text-sm uppercase tracking-wide text-cargo font-bold">
//               <tr>
//                 <th className="px-4 py-3 font-bold">Cab Number</th>
//                 <th className="px-4 py-3 font-bold">Registration Number</th>
//                 <th className="px-4 py-3 font-bold">Capacity</th>
//                 <th className="px-4 py-3 font-bold">Status</th>
//                 <th className="px-4 py-3 text-right font-bold">Actions</th>
//               </tr>
//             </thead>
//             <tbody className="divide-y divide-line">
//               {cabsQuery.isLoading ? (
//                 <tr>
//                   <td className="px-4 py-8 text-center text-steel" colSpan={5}>
//                     Loading cabs...
//                   </td>
//                 </tr>
//               ) : cabs.length === 0 ? (
//                 <tr>
//                   <td className="px-4 py-8 text-center text-steel" colSpan={5}>
//                     No cabs found. Add your first cab to get started.
//                   </td>
//                 </tr>
//               ) : (
//                 cabs.map((cab) => (
//                   <tr key={cab.id} className="align-middle transition-colors hover:bg-cargo/[0.035]">
//                     <td className="px-4 py-3 font-bold text-ink">{cab.cabNumber}</td>
//                     <td className="px-4 py-3 font-bold text-steel">{cab.registrationNumber}</td>
//                     <td className="px-4 py-3 font-bold text-steel">{cab.capacity}</td>
//                     <td className="px-4 py-3">
//                       <span
//                         className={`rounded-full px-2 py-1 text-sm font-bold ${
//                           cab.isActive ? "bg-cargo/10 text-cargo" : "bg-red-50 text-red-700"
//                         }`}
//                       >
//                         {cab.isActive ? "Active" : "Inactive"}
//                       </span>
//                     </td>
//                     <td className="px-4 py-3">
//                       <div className="flex justify-end gap-2">
//                         <button
//                           className="btn-secondary px-2"
//                           onClick={() => {
//                             setPageError(null);
//                             setEditingCab(cab);
//                           }}
//                           aria-label={`Edit ${cab.cabNumber}`}
//                         >
//                           <Edit3 size={16} />
//                         </button>
//                         <button
//                           className={cab.isActive ? "btn-danger px-2" : "btn-secondary px-2"}
//                           onClick={() => {
//                             const confirmed = window.confirm(
//                               cab.isActive ? `Deactivate ${cab.cabNumber}?` : `Activate ${cab.cabNumber}?`,
//                             );
//                             if (confirmed) {
//                               statusMutation.mutate({ id: cab.id, isActive: !cab.isActive });
//                             }
//                           }}
//                           aria-label={cab.isActive ? `Deactivate ${cab.cabNumber}` : `Activate ${cab.cabNumber}`}
//                         >
//                           {cab.isActive ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
//                         </button>
//                       </div>
//                     </td>
//                   </tr>
//                 ))
//               )}
//             </tbody>
//           </table>
//         </div>

//         {cabsQuery.error ? (
//           <div className="border-t border-line bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
//             Could not load cabs. Check your token and API connection.
//           </div>
//         ) : null}
//       </div>

//       <div className="flex items-center justify-between gap-3 rounded-xl border border-cargo/15 bg-white px-4 py-3 shadow-sm">
//         <p className="rounded-full bg-cargo/10 px-3 py-1 text-sm font-bold text-cargo">
//           Page {cabsQuery.data?.pagination.page ?? 1} of {totalPages}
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
//         <CabFormModal
//           onClose={() => setShowCreate(false)}
//           onSubmit={async (payload) => {
//             await createMutation.mutateAsync(payload);
//           }}
//         />
//       ) : null}

//       {editingCab ? (
//         <CabFormModal
//           cab={editingCab}
//           onClose={() => setEditingCab(null)}
//           onSubmit={async (payload) => {
//             await updateMutation.mutateAsync({ id: editingCab.id, payload });
//           }}
//         />
//       ) : null}
//     </section>
//   );
// };




import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Edit3, Plus, Search, ToggleLeft, ToggleRight } from "lucide-react";
import { useEffect, useState } from "react";
import { ApiClientError } from "../../api/client";
import type { Cab } from "../../types/api";
import { CabFormModal } from "./CabFormModal";
import { cabsApi, type CabPayload } from "./cabsApi";

const PAGE_SIZE = 10;

export const CabManagementPage = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"active" | "inactive" | "">("");
  const [page, setPage] = useState(1);
  const [showCreate, setShowCreate] = useState(false);
  const [editingCab, setEditingCab] = useState<Cab | null>(null);
  const [pageError, setPageError] = useState<string | null>(null);

  useEffect(() => {
    setPage(1);
  }, [search, status]);

  const cabsQuery = useQuery({
    queryKey: ["cabs", { search, status, page, limit: PAGE_SIZE }],
    queryFn: () => cabsApi.list({ search, status, page, limit: PAGE_SIZE }),
  });

  const invalidateCabs = () => queryClient.invalidateQueries({ queryKey: ["cabs"] });

  const createMutation = useMutation({
    mutationFn: (payload: CabPayload) => cabsApi.create(payload),
    onSuccess: () => {
      setShowCreate(false);
      setPageError(null);
      void invalidateCabs();
    },
    onError: (error) => {
      setPageError(error instanceof ApiClientError ? error.message : "Unable to save cab.");
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<CabPayload> }) => cabsApi.update(id, payload),
    onSuccess: () => {
      setEditingCab(null);
      setPageError(null);
      void invalidateCabs();
    },
    onError: (error) => {
      setPageError(error instanceof ApiClientError ? error.message : "Unable to save cab.");
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => cabsApi.updateStatus(id, isActive),
    onSuccess: () => void invalidateCabs(),
    onError: (error) => {
      setPageError(error instanceof ApiClientError ? error.message : "Unable to update cab status.");
    },
  });

  const cabs = cabsQuery.data?.items ?? [];
  const totalPages = cabsQuery.data?.pagination.pages ?? 1;

  return (
    <section className="space-y-5">
      {/* Header — light blue banner matching reference */}
      <div className="relative overflow-hidden rounded-xl border border-blue-200 bg-blue-50 px-6 py-6 text-blue-950 shadow-sm">
        <div className="relative flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">Fleet</p>
            <h1 className="mt-2 text-3xl font-bold text-blue-950">Cab management</h1>
            <p className="mt-2 max-w-2xl text-sm font-bold text-blue-800">Track cab records, capacity, and activation status.</p>
          </div>
          <button
            className="inline-flex items-center gap-2 rounded-md bg-blue-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800"
            onClick={() => {
              setPageError(null);
              setShowCreate(true);
            }}
          >
            <Plus size={17} />
            Add Cab
          </button>
        </div>
      </div>

      {/* Filter card */}
      <div className="rounded-xl border border-blue-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-[1fr_200px]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-blue-700" size={17} />
            <input
              className="field border-blue-300 bg-blue-50 pl-10 focus:border-blue-500 text-base font-bold"
              placeholder="Search by cab number or registration"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <select className="field border-blue-300 bg-blue-50 font-bold text-rail focus:border-blue-500 text-base" value={status} onChange={(event) => setStatus(event.target.value as typeof status)}>
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>

      {pageError ? (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">{pageError}</div>
      ) : null}

      {/* Table card */}
      <div className="overflow-hidden rounded-xl border border-blue-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-base font-bold">
            <thead className="border-b border-blue-100 bg-blue-50 text-xs uppercase tracking-wide text-blue-800 font-bold">
              <tr>
                <th className="px-4 py-3 font-bold">Cab Number</th>
                <th className="px-4 py-3 font-bold">Registration Number</th>
                <th className="px-4 py-3 font-bold">Capacity</th>
                <th className="px-4 py-3 font-bold">Status</th>
                <th className="px-4 py-3 text-right font-bold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-100">
              {cabsQuery.isLoading ? (
                <tr>
                  <td className="px-4 py-8 text-center text-steel" colSpan={5}>
                    Loading cabs...
                  </td>
                </tr>
              ) : cabs.length === 0 ? (
                <tr>
                  <td className="px-4 py-8 text-center text-steel" colSpan={5}>
                    No cabs found. Add your first cab to get started.
                  </td>
                </tr>
              ) : (
                cabs.map((cab) => (
                  <tr key={cab.id} className="align-middle transition-colors hover:bg-blue-50/60">
                    <td className="px-4 py-3 font-bold text-ink">{cab.cabNumber}</td>
                    <td className="px-4 py-3 font-bold text-steel">{cab.registrationNumber}</td>
                    <td className="px-4 py-3 font-bold text-steel">{cab.capacity}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-1 text-sm font-bold ${
                          cab.isActive ? "bg-blue-100 text-blue-800" : "bg-red-50 text-red-700"
                        }`}
                      >
                        {cab.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <button
                          className="btn-secondary px-2"
                          onClick={() => {
                            setPageError(null);
                            setEditingCab(cab);
                          }}
                          aria-label={`Edit ${cab.cabNumber}`}
                        >
                          <Edit3 size={16} />
                        </button>
                        <button
                          className={cab.isActive ? "btn-danger px-2" : "btn-secondary px-2"}
                          onClick={() => {
                            const confirmed = window.confirm(
                              cab.isActive ? `Deactivate ${cab.cabNumber}?` : `Activate ${cab.cabNumber}?`,
                            );
                            if (confirmed) {
                              statusMutation.mutate({ id: cab.id, isActive: !cab.isActive });
                            }
                          }}
                          aria-label={cab.isActive ? `Deactivate ${cab.cabNumber}` : `Activate ${cab.cabNumber}`}
                        >
                          {cab.isActive ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {cabsQuery.error ? (
          <div className="border-t border-blue-100 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
            Could not load cabs. Check your token and API connection.
          </div>
        ) : null}
      </div>

      {/* Pagination card */}
      <div className="flex items-center justify-between gap-3 rounded-xl border border-blue-200 bg-white px-4 py-3 shadow-sm">
        <p className="rounded-full bg-blue-100 px-3 py-1 text-sm font-bold text-blue-800">
          Page {cabsQuery.data?.pagination.page ?? 1} of {totalPages}
        </p>
        <div className="flex items-center gap-2">
          <button className="btn-secondary px-3 py-2 font-bold" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1}>
            Prev
          </button>
          <button className="btn-secondary px-3 py-2 font-bold" onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={page >= totalPages}>
            Next
          </button>
        </div>
      </div>

      {showCreate ? (
        <CabFormModal
          onClose={() => setShowCreate(false)}
          onSubmit={async (payload) => {
            await createMutation.mutateAsync(payload);
          }}
        />
      ) : null}

      {editingCab ? (
        <CabFormModal
          cab={editingCab}
          onClose={() => setEditingCab(null)}
          onSubmit={async (payload) => {
            await updateMutation.mutateAsync({ id: editingCab.id, payload });
          }}
        />
      ) : null}
    </section>
  );
};