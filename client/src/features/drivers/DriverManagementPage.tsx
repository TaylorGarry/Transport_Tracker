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
  UserRoundCheck,
  UserRoundX,
  UsersRound,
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
  const summaryQuery = useQuery({
    queryKey: ["driver-summary"],
    queryFn: () => driversApi.summary(),
  });

  useEffect(() => {
    const pages = driversQuery.data?.pagination.pages;
    if (pages !== undefined && page > Math.max(1, pages)) {
      setPage(Math.max(1, pages));
    }
  }, [driversQuery.data?.pagination.pages, page]);

  const invalidateDrivers = () => queryClient.invalidateQueries({ queryKey: ["drivers"] });
  const invalidateSummary = () => queryClient.invalidateQueries({ queryKey: ["driver-summary"] });

  const createMutation = useMutation({
    mutationFn: (payload: DriverPayload & { password?: string; confirmPassword?: string }) =>
      driversApi.create(payload as DriverPayload & { password: string; confirmPassword: string }),
    onSuccess: () => {
      setShowCreate(false);
      setPageError(null);
      void invalidateDrivers();
      void invalidateSummary();
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<DriverPayload> }) => driversApi.update(id, payload),
    onSuccess: () => {
      setEditingDriver(null);
      setPageError(null);
      void invalidateDrivers();
      void invalidateSummary();
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => driversApi.updateStatus(id, isActive),
    onSuccess: () => {
      void invalidateDrivers();
      void invalidateSummary();
    },
    onError: (error) => {
      setPageError(error instanceof ApiClientError ? error.message : "Unable to update driver status.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => driversApi.delete(id),
    onSuccess: () => {
      void invalidateDrivers();
      void invalidateSummary();
    },
    onError: (error) => {
      setPageError(error instanceof ApiClientError ? error.message : "Unable to delete driver.");
    },
  });

  const drivers = driversQuery.data?.items ?? [];
  const totalPages = Math.max(1, driversQuery.data?.pagination.pages ?? 1);
  const totalDrivers = driversQuery.data?.pagination.total ?? 0;
  const pageWindowStart = Math.max(1, Math.min(page - 2, totalPages - 4));
  const visiblePages = Array.from({ length: Math.min(5, totalPages) }, (_, index) => pageWindowStart + index);

  return (
    <section className="employee-management-page mx-auto w-full max-w-7xl space-y-5 px-4 py-6 sm:space-y-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Header — gradient banner */}
      <div className="relative overflow-hidden rounded-2xl border border-blue-200/70 bg-gradient-to-br from-white via-blue-50/40 to-blue-50 px-5 py-6 shadow-sm sm:px-8 sm:py-7">
        <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-blue-200/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-10 h-40 w-40 rounded-full bg-sky-200/30 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-600/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-blue-700 ring-1 ring-inset ring-blue-600/20 sm:text-[11px]">
              Administration
            </span>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-blue-950 sm:text-3xl">
              Driver Management
            </h1>
            <p className="mt-1.5 max-w-2xl text-xs font-medium leading-relaxed text-blue-800/90 sm:text-sm">
              Create and manage driver accounts for transport operations.
            </p>
          </div>
          <button
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-500/25 transition hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-500/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:w-auto sm:px-5 sm:text-sm"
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

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-3 xs:grid-cols-2 sm:grid-cols-3 sm:gap-4">
        {[
          { label: "Total Drivers", value: summaryQuery.data?.total ?? "-", note: "All drivers", Icon: UsersRound, color: "blue" },
          { label: "Active Drivers", value: summaryQuery.data?.active ?? "-", note: summaryQuery.data ? `${Math.round((summaryQuery.data.active / Math.max(summaryQuery.data.total, 1)) * 100)}% of total` : "All drivers", Icon: UserRoundCheck, color: "green" },
          { label: "Inactive Drivers", value: summaryQuery.data?.inactive ?? "-", note: summaryQuery.data ? `${Math.round((summaryQuery.data.inactive / Math.max(summaryQuery.data.total, 1)) * 100)}% of total` : "All drivers", Icon: UserRoundX, color: "red" },
        ].map(({ label, value, note, Icon, color }) => (
          <article
            key={label}
            className="group relative overflow-hidden rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
          >
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-blue-50/0 to-blue-50/60 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
            <div className="relative flex items-center gap-3">
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-sm ring-1 ring-inset ring-white/20 ${
                  color === "green"
                    ? "bg-gradient-to-br from-emerald-400 to-emerald-500 shadow-emerald-500/25"
                    : color === "red"
                    ? "bg-gradient-to-br from-rose-400 to-rose-500 shadow-rose-500/25"
                    : "bg-gradient-to-br from-blue-400 to-blue-500 shadow-blue-500/25"
                }`}
              >
                <Icon size={18} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[10px] font-semibold uppercase tracking-wide text-slate-500 sm:text-[11px]">{label}</p>
                <p className="text-xl font-bold leading-tight tracking-tight text-slate-900 sm:text-2xl">{value}</p>
              </div>
            </div>
            <p className="relative mt-2 text-[10px] font-medium text-slate-500 sm:text-[11px]">{note}</p>
          </article>
        ))}
      </div>

      {/* Filter card */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-3 shadow-sm sm:p-4">
        <div className="grid gap-2.5 sm:gap-3 grid-cols-1 sm:grid-cols-2 md:grid-cols-[minmax(220px,1fr)_180px_auto]">
          <div className="relative sm:col-span-2 md:col-span-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              size={16}
              aria-hidden="true"
            />
            <input
              type="search"
              className="field-search h-10 w-full text-xs font-medium sm:text-sm"
              placeholder="Search by vehicle number, name, email, or phone"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search drivers"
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
          <button
            className="btn-secondary h-10 w-full px-3 text-xs font-semibold sm:w-auto sm:text-sm"
            onClick={() => { setSearch(""); setStatus(""); }}
          >
            Clear Filters
          </button>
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
                <th className="px-3 py-3 sm:px-4">Vehicle Number</th>
                <th className="px-3 py-3 sm:px-4">Name</th>
                <th className="px-3 py-3 sm:px-4">Email</th>
                <th className="px-3 py-3 sm:px-4">Phone</th>
                <th className="px-3 py-3 sm:px-4">Status</th>
                <th className="px-3 py-3 text-right sm:px-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {driversQuery.isLoading ? (
                <tr>
                  <td className="px-4 py-10 text-center text-sm text-slate-500" colSpan={6}>
                    <span className="inline-flex items-center gap-2">
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600" />
                      Loading drivers...
                    </span>
                  </td>
                </tr>
              ) : drivers.length === 0 ? (
                <tr>
                  <td className="px-4 py-10 text-center text-sm text-slate-500" colSpan={6}>
                    No drivers found. Create your first driver to get started.
                  </td>
                </tr>
              ) : (
                drivers.map((driver) => (
                  <tr key={driver.id} className="align-middle transition-colors hover:bg-blue-50/50">
                    <td className="px-3 py-3 font-semibold text-slate-900 sm:px-4">{driver.vehicleNumber ?? "-"}</td>
                    <td className="px-3 py-3 sm:px-4">
                      <p className="font-semibold text-slate-900">{driver.name}</p>
                    </td>
                    <td className="px-3 py-3 text-slate-500 break-all sm:px-4">{driver.email}</td>
                    <td className="px-3 py-3 text-slate-500 sm:px-4">{driver.phone ?? "-"}</td>
                    <td className="px-3 py-3 sm:px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ring-inset sm:text-xs ${
                          driver.isActive
                            ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                            : "bg-red-50 text-red-700 ring-red-200"
                        }`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${driver.isActive ? "bg-emerald-500" : "bg-red-500"}`} />
                        {driver.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-3 py-3 sm:px-4">
                      <div className="flex justify-end gap-1.5">
                        <button
                          className="btn-secondary px-2 py-1.5"
                          onClick={() => navigate(`/drivers/${driver.id}`)}
                          aria-label={`View ${driver.name}`}
                        >
                          <Eye size={15} />
                        </button>
                        <button
                          className="btn-secondary px-2 py-1.5"
                          onClick={() => setEditingDriver(driver)}
                          aria-label={`Edit ${driver.name}`}
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          className={driver.isActive ? "btn-danger px-2 py-1.5" : "btn-secondary px-2 py-1.5"}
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
                          {driver.isActive ? <ToggleRight size={15} /> : <ToggleLeft size={15} />}
                        </button>
                        {user?.role === ROLES.SUPER_ADMIN ? (
                          <button
                            className="btn-secondary px-2 py-1.5 text-red-600 hover:bg-red-50 hover:border-red-200"
                            onClick={() => {
                              const confirmed = window.confirm(`Delete ${driver.name}? This cannot be undone.`);
                              if (confirmed) {
                                deleteMutation.mutate(driver.id);
                              }
                            }}
                            aria-label={`Delete ${driver.name}`}
                          >
                            <Trash2 size={15} />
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
            <div className="flex items-center gap-2 rounded-lg border border-blue-100 bg-blue-50 p-4 text-sm font-medium text-slate-600">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600" />
              Loading drivers...
            </div>
          ) : drivers.length === 0 ? (
            <div className="rounded-lg border border-blue-100 bg-blue-50 p-4 text-sm font-medium text-slate-600">
              No drivers found. Create your first driver to get started.
            </div>
          ) : (
            drivers.map((driver) => (
              <div
                key={driver.id}
                className="group relative overflow-hidden rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all duration-300 hover:border-blue-300 hover:shadow-md"
              >
                <div className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-blue-500 to-blue-600" />

                <div className="flex items-start justify-between gap-3 pl-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-sm shadow-blue-500/25">
                        <UserRound size={16} />
                      </span>
                      <p className="break-words text-base font-bold text-slate-900">{driver.name}</p>
                    </div>
                    <p className="mt-1.5 text-xs font-semibold text-slate-500">{driver.vehicleNumber ?? "-"}</p>
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ring-inset ${
                      driver.isActive
                        ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                        : "bg-red-50 text-red-700 ring-red-200"
                    }`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${driver.isActive ? "bg-emerald-500" : "bg-red-500"}`} />
                    {driver.isActive ? "Active" : "Inactive"}
                  </span>
                </div>

                <div className="mt-3 grid gap-1.5 pl-2 text-xs font-medium text-slate-600">
                  <p className="break-all">{driver.email}</p>
                  <p>{driver.phone ?? "-"}</p>
                </div>

                <div className="mt-4 flex flex-wrap gap-2 pl-2">
                  <button
                    className="btn-secondary px-3 py-2 text-xs font-bold"
                    onClick={() => navigate(`/drivers/${driver.id}`)}
                  >
                    <Eye size={15} />
                    View
                  </button>
                  <button
                    className="btn-secondary px-3 py-2 text-xs font-bold"
                    onClick={() => setEditingDriver(driver)}
                  >
                    <Edit3 size={15} />
                    Edit
                  </button>
                  <button
                    className={driver.isActive ? "btn-danger px-3 py-2 text-xs font-bold" : "btn-secondary px-3 py-2 text-xs font-bold"}
                    onClick={() => {
                      const confirmed = window.confirm(
                        driver.isActive ? `Deactivate ${driver.name}?` : `Activate ${driver.name}?`,
                      );
                      if (confirmed) {
                        statusMutation.mutate({ id: driver.id, isActive: !driver.isActive });
                      }
                    }}
                  >
                    {driver.isActive ? <ToggleRight size={15} /> : <ToggleLeft size={15} />}
                    {driver.isActive ? "Deactivate" : "Activate"}
                  </button>
                  {user?.role === ROLES.SUPER_ADMIN ? (
                    <button
                      className="btn-secondary px-3 py-2 text-xs font-bold text-red-600"
                      onClick={() => {
                        const confirmed = window.confirm(`Delete ${driver.name}? This cannot be undone.`);
                        if (confirmed) {
                          deleteMutation.mutate(driver.id);
                        }
                      }}
                    >
                      <Trash2 size={15} />
                      Delete
                    </button>
                  ) : null}
                </div>
              </div>
            ))
          )}
        </div>

        {driversQuery.error ? (
          <div className="border-t border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
            Could not load drivers. Check your token and API connection.
          </div>
        ) : null}
      </div>

      {/* Pagination card */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-3 shadow-sm sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <p className="text-xs font-medium text-slate-500 sm:text-sm">
          Showing {drivers.length ? (page - 1) * PAGE_SIZE + 1 : 0}-{Math.min(page * PAGE_SIZE, totalDrivers)} of {totalDrivers} drivers
        </p>
        <div className="flex flex-wrap items-center gap-1">
          <button className="btn-secondary h-8 px-2" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1} aria-label="Previous page">
            <ChevronLeft size={15} />
          </button>
          {visiblePages.map((pageNumber) => (
            <button
              key={pageNumber}
              className={
                pageNumber === page
                  ? "h-8 min-w-8 rounded-md bg-blue-600 px-2 text-xs font-bold text-white shadow-sm shadow-blue-500/30"
                  : "btn-secondary h-8 min-w-8 px-2 text-xs"
              }
              onClick={() => setPage(pageNumber)}
              aria-current={pageNumber === page ? "page" : undefined}
            >
              {pageNumber}
            </button>
          ))}
          <button className="btn-secondary h-8 px-2" onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={page >= totalPages} aria-label="Next page">
            <ChevronRight size={15} />
          </button>
          <span className="ml-1 text-[10px] text-slate-500 sm:text-xs">of {totalPages} pages</span>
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
