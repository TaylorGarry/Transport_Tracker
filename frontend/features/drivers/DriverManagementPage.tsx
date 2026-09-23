// import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
// import {
//   ChevronLeft,
//   ChevronRight,
//   Edit3,
//   Eye,
//   Plus,
//   Search,
//   Trash2,
//   ToggleLeft,
//   ToggleRight,
//   UserRound,
// } from "lucide-react";
// import { useEffect, useState } from "react";
// import { useNavigate } from "react-router-dom";
// import { ApiClientError } from "../../api/client";
// import { ROLES } from "../../constants/access";
// import { useAuth } from "../auth/AuthProvider";
// import type { AuthUser } from "../../types/api";
// import { DriverFormModal } from "./DriverFormModal";
// import { driversApi, type DriverPayload } from "./driversApi";

// const PAGE_SIZE = 10;

// export const DriverManagementPage = () => {
//   const { user } = useAuth();
//   const queryClient = useQueryClient();
//   const navigate = useNavigate();
//   const [search, setSearch] = useState("");
//   const [status, setStatus] = useState<"active" | "inactive" | "">("");
//   const [page, setPage] = useState(1);
//   const [showCreate, setShowCreate] = useState(false);
//   const [editingDriver, setEditingDriver] = useState<AuthUser | null>(null);
//   const [pageError, setPageError] = useState<string | null>(null);

//   useEffect(() => {
//     setPage(1);
//   }, [search, status]);

//   const driversQuery = useQuery({
//     queryKey: ["drivers", { search, status, page, limit: PAGE_SIZE }],
//     queryFn: () => driversApi.list({ search, status, page, limit: PAGE_SIZE }),
//   });

//   const invalidateDrivers = () => queryClient.invalidateQueries({ queryKey: ["drivers"] });

//   const createMutation = useMutation({
//     mutationFn: (payload: DriverPayload & { password?: string; confirmPassword?: string }) =>
//       driversApi.create(payload as DriverPayload & { password: string; confirmPassword: string }),
//     onSuccess: () => {
//       setShowCreate(false);
//       setPageError(null);
//       void invalidateDrivers();
//     },
//   });

//   const updateMutation = useMutation({
//     mutationFn: ({ id, payload }: { id: string; payload: Partial<DriverPayload> }) => driversApi.update(id, payload),
//     onSuccess: () => {
//       setEditingDriver(null);
//       setPageError(null);
//       void invalidateDrivers();
//     },
//   });

//   const statusMutation = useMutation({
//     mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => driversApi.updateStatus(id, isActive),
//     onSuccess: () => void invalidateDrivers(),
//     onError: (error) => {
//       setPageError(error instanceof ApiClientError ? error.message : "Unable to update driver status.");
//     },
//   });

//   const deleteMutation = useMutation({
//     mutationFn: (id: string) => driversApi.delete(id),
//     onSuccess: () => void invalidateDrivers(),
//     onError: (error) => {
//       setPageError(error instanceof ApiClientError ? error.message : "Unable to delete driver.");
//     },
//   });

//   const drivers = driversQuery.data?.items ?? [];
//   const totalPages = driversQuery.data?.pagination.pages ?? 1;

//   return (
//     <section className="space-y-5">
//       <div className="relative overflow-hidden rounded-xl bg-cargo px-6 py-6 text-white shadow-panel">
//         <div className="absolute -right-10 -top-14 h-44 w-44 rounded-full bg-white/10" />
//         <div className="absolute -bottom-20 right-36 h-40 w-40 rounded-full border-[20px] border-white/10" />
//         <div className="relative flex flex-col justify-between gap-4 md:flex-row md:items-end">
//           <div>
//           <p className="text-sm font-bold uppercase tracking-[0.18em] text-white/75">Administration</p>
//           <h1 className="mt-2 text-3xl font-bold">Driver management</h1>
//           <p className="mt-2 max-w-2xl text-base font-bold text-white/80">
//             Create and manage driver accounts for transport operations.
//           </p>
//           </div>
//           <button
//             className="inline-flex items-center gap-2 rounded-md bg-white px-4 py-2.5 text-sm font-bold text-cargo shadow-sm transition hover:bg-mist"
//             onClick={() => {
//               setPageError(null);
//               setShowCreate(true);
//             }}
//           >
//             <Plus size={17} />
//             Add Driver
//           </button>
//         </div>
//       </div>

//       <div className="rounded-xl border border-cargo/15 bg-white p-4 shadow-sm">
//         <div className="grid gap-3 md:grid-cols-[1fr_200px]">
//           <div className="relative">
//             <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-cargo" size={17} />
//             <input
//               className="field border-cargo/20 bg-mist pl-10 focus:border-cargo text-base font-bold"
//               placeholder="Search by vehicle number, name, email, or phone"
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
//         <div className="hidden overflow-x-auto md:block">
//           <table className="w-full min-w-[920px] text-left text-base font-bold">
//             <thead className="border-b border-cargo/15 bg-cargo/10 text-sm uppercase tracking-wide text-cargo font-bold">
//               <tr>
//                 <th className="px-4 py-3 font-bold">Vehicle Number</th>
//                 <th className="px-4 py-3 font-bold">Name</th>
//                 <th className="px-4 py-3 font-bold">Email</th>
//                 <th className="px-4 py-3 font-bold">Phone</th>
//                 <th className="px-4 py-3 font-bold">Status</th>
//                 <th className="px-4 py-3 text-right font-bold">Actions</th>
//               </tr>
//             </thead>
//             <tbody className="divide-y divide-line">
//               {driversQuery.isLoading ? (
//                 <tr>
//                   <td className="px-4 py-8 text-center text-steel" colSpan={6}>
//                     Loading drivers...
//                   </td>
//                 </tr>
//               ) : drivers.length === 0 ? (
//                 <tr>
//                   <td className="px-4 py-8 text-center text-steel" colSpan={6}>
//                     No drivers found. Create your first driver to get started.
//                   </td>
//                 </tr>
//               ) : (
//                 drivers.map((driver) => (
//                   <tr key={driver.id} className="align-middle transition-colors hover:bg-cargo/[0.035]">
//                     <td className="px-4 py-3 font-bold text-ink">{driver.vehicleNumber ?? "-"}</td>
//                     <td className="px-4 py-3">
//                       <p className="font-bold text-ink text-base">{driver.name}</p>
//                     </td>
//                     <td className="px-4 py-3 font-bold text-steel">{driver.email}</td>
//                     <td className="px-4 py-3 font-bold text-steel">{driver.phone ?? "-"}</td>
//                     <td className="px-4 py-3">
//                       <span
//                         className={`rounded-full px-2 py-1 text-sm font-bold ${
//                           driver.isActive ? "bg-cargo/10 text-cargo" : "bg-red-50 text-red-700"
//                         }`}
//                       >
//                         {driver.isActive ? "Active" : "Inactive"}
//                       </span>
//                     </td>
//                     <td className="px-4 py-3">
//                       <div className="flex justify-end gap-2">
//                         <button
//                           className="btn-secondary px-2"
//                           onClick={() => navigate(`/drivers/${driver.id}`)}
//                           aria-label={`View ${driver.name}`}
//                         >
//                           <Eye size={16} />
//                         </button>
//                         <button
//                           className="btn-secondary px-2"
//                           onClick={() => setEditingDriver(driver)}
//                           aria-label={`Edit ${driver.name}`}
//                         >
//                           <Edit3 size={16} />
//                         </button>
//                         <button
//                           className={driver.isActive ? "btn-danger px-2" : "btn-secondary px-2"}
//                           onClick={() => {
//                             const confirmed = window.confirm(
//                               driver.isActive ? `Deactivate ${driver.name}?` : `Activate ${driver.name}?`,
//                             );
//                             if (confirmed) {
//                               statusMutation.mutate({ id: driver.id, isActive: !driver.isActive });
//                             }
//                           }}
//                           aria-label={driver.isActive ? `Deactivate ${driver.name}` : `Activate ${driver.name}`}
//                           >
//                           {driver.isActive ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
//                         </button>
//                         {user?.role === ROLES.SUPER_ADMIN ? (
//                           <button
//                             className="btn-secondary px-2"
//                             onClick={() => {
//                               const confirmed = window.confirm(`Delete ${driver.name}? This cannot be undone.`);
//                               if (confirmed) {
//                                 deleteMutation.mutate(driver.id);
//                               }
//                             }}
//                             aria-label={`Delete ${driver.name}`}
//                           >
//                             <Trash2 size={16} />
//                           </button>
//                         ) : null}
//                       </div>
//                     </td>
//                   </tr>
//                 ))
//               )}
//             </tbody>
//           </table>
//         </div>

//         <div className="space-y-3 p-4 md:hidden">
//           {driversQuery.isLoading ? (
//             <div className="rounded-md border border-line bg-mist p-4 text-sm font-bold text-steel">Loading drivers...</div>
//           ) : drivers.length === 0 ? (
//             <div className="rounded-md border border-line bg-mist p-4 text-sm font-bold text-steel">
//               No drivers found. Create your first driver to get started.
//             </div>
//           ) : (
//             drivers.map((driver) => (
//               <div key={driver.id} className="rounded-lg border border-cargo/15 border-l-4 border-l-cargo bg-white p-4 shadow-sm">
//                 <div className="flex items-start justify-between gap-3">
//                   <div>
//                     <div className="flex items-center gap-2">
//                       <UserRound size={18} className="text-cargo" />
//                       <p className="font-bold text-ink text-base">{driver.name}</p>
//                     </div>
//                     <p className="mt-1 text-sm font-bold text-steel">{driver.vehicleNumber ?? "-"}</p>
//                   </div>
//                   <span
//                     className={`rounded-full px-2 py-1 text-sm font-bold ${
//                       driver.isActive ? "bg-cargo/10 text-cargo" : "bg-red-50 text-red-700"
//                     }`}
//                   >
//                     {driver.isActive ? "Active" : "Inactive"}
//                   </span>
//                 </div>
//                 <div className="mt-4 grid gap-2 text-sm font-bold text-steel">
//                   <p>{driver.email}</p>
//                   <p>{driver.phone ?? "-"}</p>
//                 </div>
//                 <div className="mt-4 flex flex-wrap gap-2">
//                   <button className="btn-secondary px-3 py-2 font-bold" onClick={() => navigate(`/drivers/${driver.id}`)}>
//                     <Eye size={16} />
//                     View
//                   </button>
//                   <button className="btn-secondary px-3 py-2 font-bold" onClick={() => setEditingDriver(driver)}>
//                     <Edit3 size={16} />
//                     Edit
//                   </button>
//                   <button
//                     className={driver.isActive ? "btn-danger px-3 py-2 font-bold" : "btn-secondary px-3 py-2 font-bold"}
//                     onClick={() => {
//                       const confirmed = window.confirm(
//                         driver.isActive ? `Deactivate ${driver.name}?` : `Activate ${driver.name}?`,
//                       );
//                       if (confirmed) {
//                         statusMutation.mutate({ id: driver.id, isActive: !driver.isActive });
//                       }
//                     }}
//                   >
//                     {driver.isActive ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
//                     {driver.isActive ? "Deactivate" : "Activate"}
//                   </button>
//                   {user?.role === ROLES.SUPER_ADMIN ? (
//                     <button
//                       className="btn-secondary px-3 py-2 font-bold"
//                       onClick={() => {
//                         const confirmed = window.confirm(`Delete ${driver.name}? This cannot be undone.`);
//                         if (confirmed) {
//                           deleteMutation.mutate(driver.id);
//                         }
//                       }}
//                     >
//                       <Trash2 size={16} />
//                       Delete
//                     </button>
//                   ) : null}
//                 </div>
//               </div>
//             ))
//           )}
//         </div>

//         {driversQuery.error ? (
//           <div className="border-t border-line bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
//             Could not load drivers. Check your token and API connection.
//           </div>
//         ) : null}
//       </div>

//       <div className="flex items-center justify-between gap-3 rounded-xl border border-cargo/15 bg-white px-4 py-3 shadow-sm">
//         <p className="rounded-full bg-cargo/10 px-3 py-1 text-sm font-bold text-cargo">
//           Page {driversQuery.data?.pagination.page ?? 1} of {totalPages}
//         </p>
//         <div className="flex items-center gap-2">
//           <button className="btn-secondary px-3 py-2 font-bold" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1}>
//             <ChevronLeft size={16} />
//             Prev
//           </button>
//           <button
//             className="btn-secondary px-3 py-2 font-bold"
//             onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
//             disabled={page >= totalPages}
//           >
//             Next
//             <ChevronRight size={16} />
//           </button>
//         </div>
//       </div>

//       {showCreate ? (
//         <DriverFormModal
//           onClose={() => setShowCreate(false)}
//           onSubmit={async (payload) => {
//             await createMutation.mutateAsync(payload);
//           }}
//         />
//       ) : null}

//       {editingDriver ? (
//         <DriverFormModal
//           driver={editingDriver}
//           onClose={() => setEditingDriver(null)}
//           onSubmit={async (payload) => {
//             await updateMutation.mutateAsync({ id: editingDriver.id, payload });
//           }}
//         />
//       ) : null}
//     </section>
//   );
// };






import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ChevronLeft,
  ChevronRight,
  Edit3,
  Eye,
  Plus,
  Search,
  Trash2,
  ToggleLeft,
  ToggleRight,
  UserRound,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ApiClientError } from "../../api/client";
import { ROLES } from "../../constants/access";
import { useAuth } from "../auth/AuthProvider";
import type { AuthUser } from "../../types/api";
import { DriverFormModal } from "./DriverFormModal";
import { driversApi, type DriverPayload } from "./driversApi";

const PAGE_SIZE = 10;

export const DriverManagementPage = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"active" | "inactive" | "">("");
  const [page, setPage] = useState(1);
  const [showCreate, setShowCreate] = useState(false);
  const [editingDriver, setEditingDriver] = useState<AuthUser | null>(null);
  const [pageError, setPageError] = useState<string | null>(null);

  useEffect(() => {
    setPage(1);
  }, [search, status]);

  const driversQuery = useQuery({
    queryKey: ["drivers", { search, status, page, limit: PAGE_SIZE }],
    queryFn: () => driversApi.list({ search, status, page, limit: PAGE_SIZE }),
  });

  const invalidateDrivers = () => queryClient.invalidateQueries({ queryKey: ["drivers"] });

  const createMutation = useMutation({
    mutationFn: (payload: DriverPayload & { password?: string; confirmPassword?: string }) =>
      driversApi.create(payload as DriverPayload & { password: string; confirmPassword: string }),
    onSuccess: () => {
      setShowCreate(false);
      setPageError(null);
      void invalidateDrivers();
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<DriverPayload> }) => driversApi.update(id, payload),
    onSuccess: () => {
      setEditingDriver(null);
      setPageError(null);
      void invalidateDrivers();
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => driversApi.updateStatus(id, isActive),
    onSuccess: () => void invalidateDrivers(),
    onError: (error) => {
      setPageError(error instanceof ApiClientError ? error.message : "Unable to update driver status.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => driversApi.delete(id),
    onSuccess: () => void invalidateDrivers(),
    onError: (error) => {
      setPageError(error instanceof ApiClientError ? error.message : "Unable to delete driver.");
    },
  });

  const drivers = driversQuery.data?.items ?? [];
  const totalPages = driversQuery.data?.pagination.pages ?? 1;

  return (
    <section className="space-y-5">
      {/* Header — light blue banner matching reference */}
      <div className="relative overflow-hidden rounded-xl border border-blue-200 bg-blue-50 px-6 py-6 text-blue-950 shadow-sm">
        <div className="relative flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">Administration</p>
            <h1 className="mt-2 text-3xl font-bold text-blue-950">Driver management</h1>
            <p className="mt-2 max-w-2xl text-sm font-bold text-blue-800">
              Create and manage driver accounts for transport operations.
            </p>
          </div>
          <button
            className="inline-flex items-center gap-2 rounded-md bg-blue-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800"
            onClick={() => {
              setPageError(null);
              setShowCreate(true);
            }}
          >
            <Plus size={17} />
            Add Driver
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
              placeholder="Search by vehicle number, name, email, or phone"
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
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[920px] text-left text-base font-bold">
            <thead className="border-b border-blue-100 bg-blue-50 text-xs uppercase tracking-wide text-blue-800 font-bold">
              <tr>
                <th className="px-4 py-3 font-bold">Vehicle Number</th>
                <th className="px-4 py-3 font-bold">Name</th>
                <th className="px-4 py-3 font-bold">Email</th>
                <th className="px-4 py-3 font-bold">Phone</th>
                <th className="px-4 py-3 font-bold">Status</th>
                <th className="px-4 py-3 text-right font-bold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-100">
              {driversQuery.isLoading ? (
                <tr>
                  <td className="px-4 py-8 text-center text-steel" colSpan={6}>
                    Loading drivers...
                  </td>
                </tr>
              ) : drivers.length === 0 ? (
                <tr>
                  <td className="px-4 py-8 text-center text-steel" colSpan={6}>
                    No drivers found. Create your first driver to get started.
                  </td>
                </tr>
              ) : (
                drivers.map((driver) => (
                  <tr key={driver.id} className="align-middle transition-colors hover:bg-blue-50/60">
                    <td className="px-4 py-3 font-bold text-ink">{driver.vehicleNumber ?? "-"}</td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-ink text-base">{driver.name}</p>
                    </td>
                    <td className="px-4 py-3 font-bold text-steel">{driver.email}</td>
                    <td className="px-4 py-3 font-bold text-steel">{driver.phone ?? "-"}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-1 text-sm font-bold ${
                          driver.isActive ? "bg-blue-100 text-blue-800" : "bg-red-50 text-red-700"
                        }`}
                      >
                        {driver.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <button
                          className="btn-secondary px-2"
                          onClick={() => navigate(`/drivers/${driver.id}`)}
                          aria-label={`View ${driver.name}`}
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          className="btn-secondary px-2"
                          onClick={() => setEditingDriver(driver)}
                          aria-label={`Edit ${driver.name}`}
                        >
                          <Edit3 size={16} />
                        </button>
                        <button
                          className={driver.isActive ? "btn-danger px-2" : "btn-secondary px-2"}
                          onClick={() => {
                            const confirmed = window.confirm(
                              driver.isActive ? `Deactivate ${driver.name}?` : `Activate ${driver.name}?`,
                            );
                            if (confirmed) {
                              statusMutation.mutate({ id: driver.id, isActive: !driver.isActive });
                            }
                          }}
                          aria-label={driver.isActive ? `Deactivate ${driver.name}` : `Activate ${driver.name}`}
                          >
                          {driver.isActive ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
                        </button>
                        {user?.role === ROLES.SUPER_ADMIN ? (
                          <button
                            className="btn-secondary px-2"
                            onClick={() => {
                              const confirmed = window.confirm(`Delete ${driver.name}? This cannot be undone.`);
                              if (confirmed) {
                                deleteMutation.mutate(driver.id);
                              }
                            }}
                            aria-label={`Delete ${driver.name}`}
                          >
                            <Trash2 size={16} />
                          </button>
                        ) : null}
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
          {driversQuery.isLoading ? (
            <div className="rounded-md border border-blue-100 bg-blue-50 p-4 text-sm font-bold text-steel">Loading drivers...</div>
          ) : drivers.length === 0 ? (
            <div className="rounded-md border border-blue-100 bg-blue-50 p-4 text-sm font-bold text-steel">
              No drivers found. Create your first driver to get started.
            </div>
          ) : (
            drivers.map((driver) => (
              <div key={driver.id} className="rounded-lg border border-blue-200 border-l-4 border-l-blue-700 bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <UserRound size={18} className="text-blue-700" />
                      <p className="font-bold text-ink text-base">{driver.name}</p>
                    </div>
                    <p className="mt-1 text-sm font-bold text-steel">{driver.vehicleNumber ?? "-"}</p>
                  </div>
                  <span
                    className={`rounded-full px-2 py-1 text-sm font-bold ${
                      driver.isActive ? "bg-blue-100 text-blue-800" : "bg-red-50 text-red-700"
                    }`}
                  >
                    {driver.isActive ? "Active" : "Inactive"}
                  </span>
                </div>
                <div className="mt-4 grid gap-2 text-sm font-bold text-steel">
                  <p>{driver.email}</p>
                  <p>{driver.phone ?? "-"}</p>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button className="btn-secondary px-3 py-2 font-bold" onClick={() => navigate(`/drivers/${driver.id}`)}>
                    <Eye size={16} />
                    View
                  </button>
                  <button className="btn-secondary px-3 py-2 font-bold" onClick={() => setEditingDriver(driver)}>
                    <Edit3 size={16} />
                    Edit
                  </button>
                  <button
                    className={driver.isActive ? "btn-danger px-3 py-2 font-bold" : "btn-secondary px-3 py-2 font-bold"}
                    onClick={() => {
                      const confirmed = window.confirm(
                        driver.isActive ? `Deactivate ${driver.name}?` : `Activate ${driver.name}?`,
                      );
                      if (confirmed) {
                        statusMutation.mutate({ id: driver.id, isActive: !driver.isActive });
                      }
                    }}
                  >
                    {driver.isActive ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
                    {driver.isActive ? "Deactivate" : "Activate"}
                  </button>
                  {user?.role === ROLES.SUPER_ADMIN ? (
                    <button
                      className="btn-secondary px-3 py-2 font-bold"
                      onClick={() => {
                        const confirmed = window.confirm(`Delete ${driver.name}? This cannot be undone.`);
                        if (confirmed) {
                          deleteMutation.mutate(driver.id);
                        }
                      }}
                    >
                      <Trash2 size={16} />
                      Delete
                    </button>
                  ) : null}
                </div>
              </div>
            ))
          )}
        </div>

        {driversQuery.error ? (
          <div className="border-t border-blue-100 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
            Could not load drivers. Check your token and API connection.
          </div>
        ) : null}
      </div>

      {/* Pagination card */}
      <div className="flex items-center justify-between gap-3 rounded-xl border border-blue-200 bg-white px-4 py-3 shadow-sm">
        <p className="rounded-full bg-blue-100 px-3 py-1 text-sm font-bold text-blue-800">
          Page {driversQuery.data?.pagination.page ?? 1} of {totalPages}
        </p>
        <div className="flex items-center gap-2">
          <button className="btn-secondary px-3 py-2 font-bold" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1}>
            <ChevronLeft size={16} />
            Prev
          </button>
          <button
            className="btn-secondary px-3 py-2 font-bold"
            onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
            disabled={page >= totalPages}
          >
            Next
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {showCreate ? (
        <DriverFormModal
          onClose={() => setShowCreate(false)}
          onSubmit={async (payload) => {
            await createMutation.mutateAsync(payload);
          }}
        />
      ) : null}

      {editingDriver ? (
        <DriverFormModal
          driver={editingDriver}
          onClose={() => setEditingDriver(null)}
          onSubmit={async (payload) => {
            await updateMutation.mutateAsync({ id: editingDriver.id, payload });
          }}
        />
      ) : null}
    </section>
  );
};