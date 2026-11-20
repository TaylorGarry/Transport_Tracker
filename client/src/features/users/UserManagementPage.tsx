// import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
// import { ChevronLeft, ChevronRight, Edit3, KeyRound, Plus, Search, ShieldCheck, ToggleLeft, ToggleRight } from "lucide-react";
// import { useEffect, useState } from "react";
// import { ROLE_LABELS, ROLES, type Role } from "../../constants/access";
// import type { AuthUser } from "../../types/api";
// import { PermissionModal } from "./PermissionModal";
// import { UserFormModal } from "./UserFormModal";
// import { usersApi, type UserPayload } from "./usersApi";

// const roleOptions = Object.entries(ROLE_LABELS) as [Role, string][];
// const PAGE_SIZE = 10;

// export const UserManagementPage = () => {
//   const queryClient = useQueryClient();
//   const [search, setSearch] = useState("");
//   const [role, setRole] = useState<Role | "">("");
//   const [status, setStatus] = useState<"active" | "inactive" | "">("");
//   const [page, setPage] = useState(1);
//   const [editingUser, setEditingUser] = useState<AuthUser | null>(null);
//   const [showCreate, setShowCreate] = useState(false);
//   const [permissionUser, setPermissionUser] = useState<AuthUser | null>(null);

//   useEffect(() => {
//     setPage(1);
//   }, [search, role, status]);

//   const usersQuery = useQuery({
//     queryKey: ["users", { search, role, status, page, limit: PAGE_SIZE }],
//     queryFn: () => usersApi.list({ search, role, status, page, limit: PAGE_SIZE }),
//   });

//   const invalidateUsers = () => queryClient.invalidateQueries({ queryKey: ["users"] });

//   const createMutation = useMutation({
//     mutationFn: (payload: UserPayload & { password: string; confirmPassword: string }) => usersApi.create(payload),
//     onSuccess: () => {
//       setShowCreate(false);
//       void invalidateUsers();
//     },
//   });

//   const updateMutation = useMutation({
//     mutationFn: ({ id, payload }: { id: string; payload: Partial<UserPayload> }) => usersApi.update(id, payload),
//     onSuccess: () => {
//       setEditingUser(null);
//       void invalidateUsers();
//     },
//   });

//   const statusMutation = useMutation({
//     mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => usersApi.updateStatus(id, isActive),
//     onSuccess: () => void invalidateUsers(),
//   });

//   const permissionMutation = useMutation({
//     mutationFn: ({ user, permissions }: { user: AuthUser; permissions: AuthUser["permissions"] }) =>
//       usersApi.updatePermissions(user.id, permissions),
//     onSuccess: () => {
//       setPermissionUser(null);
//       void invalidateUsers();
//     },
//   });

//   const users = usersQuery.data?.items ?? [];
//   const totalPages = usersQuery.data?.pagination.pages ?? 1;

//   return (
//     <section className="space-y-5">
//       <div className="relative overflow-hidden rounded-xl bg-cargo px-6 py-6 text-white shadow-panel">
//         <div className="absolute -right-10 -top-14 h-44 w-44 rounded-full bg-white/10" />
//         <div className="absolute -bottom-20 right-36 h-40 w-40 rounded-full border-[20px] border-white/10" />
//         <div className="relative flex flex-col justify-between gap-4 md:flex-row md:items-end">
//           <div>
//             <p className="text-sm font-semibold uppercase tracking-[0.18em] text-white/75">Administration</p>
//             <h1 className="mt-2 text-3xl font-bold">User management</h1>
//             <p className="mt-2 text-sm text-white/80">Create, manage, and control access for all system users.</p>
//           </div>
//           <button className="inline-flex items-center gap-2 rounded-md bg-white px-4 py-2.5 text-sm font-semibold text-cargo shadow-sm transition hover:bg-mist" onClick={() => setShowCreate(true)}>
//             <Plus size={17} />
//             Create user
//           </button>
//         </div>
//       </div>

//       <div className="rounded-xl border border-cargo/15 bg-white p-4 shadow-sm">
//         <div className="grid gap-3 md:grid-cols-[1fr_220px_180px]">
//           <div className="relative">
//             <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-cargo" size={17} />
//             <input
//               className="field border-cargo/20 bg-mist pl-10 focus:border-cargo text-base font-bold"
//               placeholder="Search by name, email, or employee ID"
//               value={search}
//               onChange={(event) => setSearch(event.target.value)}
//             />
//           </div>
//           <select className="field border-cargo/20 bg-mist font-bold text-rail focus:border-cargo text-base" value={role} onChange={(event) => setRole(event.target.value as Role | "")}>
//             <option value="">All roles</option>
//             {roleOptions.map(([value, label]) => (
//               <option key={value} value={value}>
//                 {label}
//               </option>
//             ))}
//           </select>
//           <select
//             className="field border-cargo/20 bg-mist font-bold text-rail focus:border-cargo text-base"
//             value={status}
//             onChange={(event) => setStatus(event.target.value as "active" | "inactive" | "")}
//           >
//             <option value="">All statuses</option>
//             <option value="active">Active</option>
//             <option value="inactive">Inactive</option>
//           </select>
//         </div>
//       </div>

//       <div className="overflow-hidden rounded-xl border border-cargo/15 bg-white shadow-sm">
//         <div className="overflow-x-auto">
//           <table className="w-full min-w-[820px] text-left text-base font-bold">
//             <thead className="border-b border-cargo/15 bg-cargo/10 text-sm uppercase tracking-wide text-cargo font-bold">
//               <tr>
//                 <th className="px-4 py-3">User</th>
//                 <th className="px-4 py-3">Role</th>
//                 <th className="px-4 py-3">Employee ID</th>
//                 <th className="px-4 py-3">Status</th>
//                 <th className="px-4 py-3">Permissions</th>
//                 <th className="px-4 py-3 text-right">Actions</th>
//               </tr>
//             </thead>
//             <tbody className="divide-y divide-line">
//               {usersQuery.isLoading ? (
//                 <tr>
//                   <td className="px-4 py-8 text-center text-steel" colSpan={6}>
//                     Loading users...
//                   </td>
//                 </tr>
//               ) : users.length === 0 ? (
//                 <tr>
//                   <td className="px-4 py-8 text-center text-steel" colSpan={6}>
//                     No users found.
//                   </td>
//                 </tr>
//               ) : (
//                 users.map((user) => (
//                   <tr key={user.id} className="align-middle transition-colors hover:bg-cargo/[0.035]">
//                     <td className="px-4 py-3">
//                       <p className="font-bold text-ink text-base">{user.name}</p>
//                       <p className="text-sm font-bold text-steel">{user.email}</p>
//                     </td>
//                     <td className="px-4 py-3 font-bold">{ROLE_LABELS[user.role]}</td>
//                     <td className="px-4 py-3 font-bold text-steel">{user.employeeId || "-"}</td>
//                     <td className="px-4 py-3">
//                       <span
//                         className={`rounded-full px-2 py-1 text-sm font-bold ${
//                           user.isActive ? "bg-cargo/10 text-cargo" : "bg-red-50 text-red-700"
//                         }`}
//                       >
//                         {user.isActive ? "Active" : "Inactive"}
//                       </span>
//                     </td>
//                     <td className="px-4 py-3 font-bold text-steel">
//                       {user.role === ROLES.SUPER_ADMIN ? "All" : user.permissions.length}
//                     </td>
//                     <td className="px-4 py-3">
//                       <div className="flex justify-end gap-2">
//                         <button className="btn-secondary px-2" onClick={() => setEditingUser(user)} aria-label="Edit user">
//                           <Edit3 size={16} />
//                         </button>
//                         {user.role === ROLES.TRANSPORT_MANAGER ? (
//                           <button
//                             className="btn-secondary px-2"
//                             onClick={() => setPermissionUser(user)}
//                             aria-label="Manage permissions"
//                           >
//                             <KeyRound size={16} />
//                           </button>
//                         ) : null}
//                         <button
//                           className={user.isActive ? "btn-danger px-2" : "btn-secondary px-2"}
//                           onClick={() => {
//                             const confirmed = window.confirm(
//                               user.isActive ? `Deactivate ${user.name}?` : `Activate ${user.name}?`,
//                             );
//                             if (confirmed) {
//                               statusMutation.mutate({ id: user.id, isActive: !user.isActive });
//                             }
//                           }}
//                           aria-label={user.isActive ? "Deactivate user" : "Activate user"}
//                         >
//                           {user.isActive ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
//                         </button>
//                       </div>
//                     </td>
//                   </tr>
//                 ))
//               )}
//             </tbody>
//           </table>
//         </div>
//         {usersQuery.error ? (
//           <div className="border-t border-line bg-red-50 px-4 py-3 text-sm text-red-700">
//             Could not load users. Check your token and API connection.
//           </div>
//         ) : null}
//       </div>

//       <div className="flex items-center justify-between gap-3 rounded-xl border border-cargo/15 bg-white px-4 py-3 shadow-sm">
//         <p className="rounded-full bg-cargo/10 px-3 py-1 text-sm font-bold text-cargo">
//           Page {usersQuery.data?.pagination.page ?? 1} of {totalPages}
//         </p>
//         <div className="flex items-center gap-2">
//           <button
//             className="btn-secondary px-3 py-2 font-bold"
//             onClick={() => setPage((current) => Math.max(1, current - 1))}
//             disabled={page <= 1}
//           >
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
//         <UserFormModal
//           onClose={() => setShowCreate(false)}
//           onSubmit={async (payload) => {
//             if (!payload.password || !payload.confirmPassword) return;
//             await createMutation.mutateAsync({ ...payload, password: payload.password, confirmPassword: payload.confirmPassword });
//           }}
//         />
//       ) : null}

//       {editingUser ? (
//         <UserFormModal
//           user={editingUser}
//           onClose={() => setEditingUser(null)}
//           onSubmit={async (payload) => {
//             await updateMutation.mutateAsync({ id: editingUser.id, payload });
//           }}
//         />
//       ) : null}

//       {permissionUser ? (
//         <PermissionModal
//           user={permissionUser}
//           onClose={() => setPermissionUser(null)}
//           onSubmit={async (permissions) => {
//             await permissionMutation.mutateAsync({ user: permissionUser, permissions });
//           }}
//         />
//       ) : null}
//     </section>
//   );
// };





import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Edit3, KeyRound, Plus, Search, ToggleLeft, ToggleRight, UserRoundCheck, UserRoundX, UsersRound } from "lucide-react";
import { useEffect, useState } from "react";
import { ROLE_LABELS, ROLES, type Role } from "../../constants/access";
import type { AuthUser } from "../../types/api";
import { PermissionModal } from "./PermissionModal";
import { UserFormModal } from "./UserFormModal";
import { usersApi, type UserPayload } from "./usersApi";

const roleOptions = Object.entries(ROLE_LABELS) as [Role, string][];
const PAGE_SIZE = 10;

export const UserManagementPage = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<Role | "">("");
  const [status, setStatus] = useState<"active" | "inactive" | "">("");
  const [page, setPage] = useState(1);
  const [editingUser, setEditingUser] = useState<AuthUser | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [permissionUser, setPermissionUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    setPage(1);
  }, [search, role, status]);

  const usersQuery = useQuery({
    queryKey: ["users", { search, role, status, page, limit: PAGE_SIZE }],
    queryFn: () => usersApi.list({ search, role, status, page, limit: PAGE_SIZE }),
  });
  const summaryQuery = useQuery({
    queryKey: ["user-summary"],
    queryFn: () => usersApi.summary(),
  });

  useEffect(() => {
    const pages = usersQuery.data?.pagination.pages;
    if (pages !== undefined && page > Math.max(1, pages)) {
      setPage(Math.max(1, pages));
    }
  }, [usersQuery.data?.pagination.pages, page]);

  const invalidateUsers = () => queryClient.invalidateQueries({ queryKey: ["users"] });
  const invalidateSummary = () => queryClient.invalidateQueries({ queryKey: ["user-summary"] });

  const createMutation = useMutation({
    mutationFn: (payload: UserPayload & { password: string; confirmPassword: string }) => usersApi.create(payload),
    onSuccess: () => {
      setShowCreate(false);
      void invalidateUsers();
      void invalidateSummary();
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<UserPayload> }) => usersApi.update(id, payload),
    onSuccess: () => {
      setEditingUser(null);
      void invalidateUsers();
      void invalidateSummary();
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => usersApi.updateStatus(id, isActive),
    onSuccess: () => {
      void invalidateUsers();
      void invalidateSummary();
    },
  });

  const permissionMutation = useMutation({
    mutationFn: ({ user, permissions }: { user: AuthUser; permissions: AuthUser["permissions"] }) =>
      usersApi.updatePermissions(user.id, permissions),
    onSuccess: () => {
      setPermissionUser(null);
      void invalidateUsers();
    },
  });

  const users = usersQuery.data?.items ?? [];
  const totalPages = Math.max(1, usersQuery.data?.pagination.pages ?? 1);
  const totalUsers = usersQuery.data?.pagination.total ?? 0;
  const pageWindowStart = Math.max(1, Math.min(page - 2, totalPages - 4));
  const visiblePages = Array.from({ length: Math.min(5, totalPages) }, (_, index) => pageWindowStart + index);

  return (
    <section className="employee-management-page mx-auto w-full max-w-7xl space-y-5 px-4 py-6 sm:space-y-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Header — gradient banner with decorative blobs */}
      <div className="relative overflow-hidden rounded-2xl border border-blue-200/70 bg-gradient-to-br from-white via-blue-50/40 to-blue-50 px-5 py-6 shadow-sm sm:px-8 sm:py-7">
        <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-blue-200/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-10 h-40 w-40 rounded-full bg-sky-200/30 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-600/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-blue-700 ring-1 ring-inset ring-blue-600/20 sm:text-[11px]">
              Administration
            </span>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-blue-950 sm:text-3xl">
              User Management
            </h1>
            <p className="mt-1.5 max-w-xl text-xs font-medium leading-relaxed text-blue-800/90 sm:text-sm">
              Create, manage, and control access for all system users.
            </p>
          </div>
          <button
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-500/25 transition hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-500/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:w-auto sm:px-5 sm:text-sm"
            onClick={() => setShowCreate(true)}
          >
            <Plus size={17} />
            Create user
          </button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-3 xs:grid-cols-2 sm:grid-cols-3 sm:gap-4">
        {[
          { label: "Total Users", value: summaryQuery.data?.total ?? "-", note: "All system users", Icon: UsersRound, color: "blue" },
          { label: "Active Users", value: summaryQuery.data?.active ?? "-", note: summaryQuery.data ? `${Math.round((summaryQuery.data.active / Math.max(summaryQuery.data.total, 1)) * 100)}% of total` : "All system users", Icon: UserRoundCheck, color: "green" },
          { label: "Inactive Users", value: summaryQuery.data?.inactive ?? "-", note: summaryQuery.data ? `${Math.round((summaryQuery.data.inactive / Math.max(summaryQuery.data.total, 1)) * 100)}% of total` : "All system users", Icon: UserRoundX, color: "red" },
        ].map(({ label, value, note, Icon, color }) => (
          <article
            key={label}
            className="group relative overflow-hidden rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
          >
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-blue-50/0 to-blue-50/60 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
            <div className="relative flex items-center gap-3">
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-sm ring-1 ring-inset ring-white/20 ${
                  color === "green"
                    ? "bg-gradient-to-br from-emerald-400 to-emerald-500 text-white shadow-emerald-500/25"
                    : color === "red"
                    ? "bg-gradient-to-br from-rose-400 to-rose-500 text-white shadow-rose-500/25"
                    : "bg-gradient-to-br from-blue-400 to-blue-500 text-white shadow-blue-500/25"
                }`}
              >
                <Icon size={18} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[10px] font-semibold uppercase tracking-wide text-slate-500 sm:text-[11px]">
                  {label}
                </p>
                <p className="text-xl font-bold leading-tight tracking-tight text-slate-900 sm:text-2xl">
                  {value}
                </p>
              </div>
            </div>
            <p className="relative mt-2 text-[10px] font-medium text-slate-500 sm:text-[11px]">{note}</p>
          </article>
        ))}
      </div>

      {/* Filters card */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-3 shadow-sm sm:p-4">
        <div className="grid gap-2.5 sm:gap-3 grid-cols-1 sm:grid-cols-2 md:grid-cols-[minmax(220px,1fr)_180px_180px_auto]">
          <div className="relative sm:col-span-2 md:col-span-1">
  <Search
    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
    size={16}
  />
  <input
    type="search"
    className="field-search h-10 text-xs font-medium sm:text-sm"
    placeholder="Search by name, email, or employee ID"
    value={search}
    onChange={(event) => setSearch(event.target.value)}
  />
</div>
          <select
            className="field h-10 w-full border-slate-200 bg-white py-1 text-xs font-medium text-rail focus:border-blue-500 sm:text-sm"
            value={role}
            onChange={(event) => setRole(event.target.value as Role | "")}
          >
            <option value="">All roles</option>
            {roleOptions.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <select
            className="field h-10 w-full border-slate-200 bg-white py-1 text-xs font-medium text-rail focus:border-blue-500 sm:text-sm"
            value={status}
            onChange={(event) => setStatus(event.target.value as "active" | "inactive" | "")}
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
          <button
            className="btn-secondary h-10 w-full px-3 text-xs font-semibold sm:w-auto sm:text-sm"
            onClick={() => { setSearch(""); setRole(""); setStatus(""); }}
          >
            Clear Filters
          </button>
        </div>
      </div>

      {/* Table card */}
      <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-[11px] font-medium sm:text-xs">
            <thead className="border-b border-slate-200 bg-gradient-to-r from-blue-50 to-slate-50 text-[9px] font-bold uppercase tracking-wider text-blue-800 sm:text-[10px]">
              <tr>
                <th className="px-3 py-3 sm:px-4">User</th>
                <th className="px-3 py-3 sm:px-4">Role</th>
                <th className="px-3 py-3 sm:px-4">Employee ID</th>
                <th className="px-3 py-3 sm:px-4">Status</th>
                <th className="px-3 py-3 sm:px-4">Permissions</th>
                <th className="px-3 py-3 text-right sm:px-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {usersQuery.isLoading ? (
                <tr>
                  <td className="px-4 py-10 text-center text-sm text-slate-500" colSpan={6}>
                    <span className="inline-flex items-center gap-2">
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600" />
                      Loading users...
                    </span>
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td className="px-4 py-10 text-center text-sm text-slate-500" colSpan={6}>
                    No users found.
                  </td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr key={user.id} className="align-middle transition-colors hover:bg-blue-50/50">
                    <td className="px-3 py-3 sm:px-4">
                      <p className="font-semibold text-slate-900">{user.name}</p>
                      <p className="text-[10px] font-medium text-slate-500 break-all sm:text-[11px]">{user.email}</p>
                    </td>
                    <td className="px-3 py-3 font-semibold text-slate-700 sm:px-4">{ROLE_LABELS[user.role]}</td>
                    <td className="px-3 py-3 text-slate-500 sm:px-4">{user.employeeId || "-"}</td>
                    <td className="px-3 py-3 sm:px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold sm:text-xs ${
                          user.isActive
                            ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200"
                            : "bg-red-50 text-red-700 ring-1 ring-inset ring-red-200"
                        }`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${user.isActive ? "bg-emerald-500" : "bg-red-500"}`} />
                        {user.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-3 py-3 font-medium text-slate-500 sm:px-4">
                      {user.role === ROLES.SUPER_ADMIN ? "All" : user.permissions.length}
                    </td>
                    <td className="px-3 py-3 sm:px-4">
                      <div className="flex justify-end gap-1.5">
                        <button
                          className="btn-secondary px-2 py-1.5"
                          onClick={() => setEditingUser(user)}
                          aria-label="Edit user"
                        >
                          <Edit3 size={15} />
                        </button>
                        {user.role === ROLES.TRANSPORT_MANAGER ? (
                          <button
                            className="btn-secondary px-2 py-1.5"
                            onClick={() => setPermissionUser(user)}
                            aria-label="Manage permissions"
                          >
                            <KeyRound size={15} />
                          </button>
                        ) : null}
                        <button
                          className={user.isActive ? "btn-danger px-2 py-1.5" : "btn-secondary px-2 py-1.5"}
                          onClick={() => {
                            const confirmed = window.confirm(
                              user.isActive ? `Deactivate ${user.name}?` : `Activate ${user.name}?`,
                            );
                            if (confirmed) {
                              statusMutation.mutate({ id: user.id, isActive: !user.isActive });
                            }
                          }}
                          aria-label={user.isActive ? "Deactivate user" : "Activate user"}
                        >
                          {user.isActive ? <ToggleRight size={15} /> : <ToggleLeft size={15} />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {usersQuery.error ? (
          <div className="border-t border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
            Could not load users. Check your token and API connection.
          </div>
        ) : null}
      </div>

      {/* Pagination card */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-3 shadow-sm sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <p className="text-xs font-medium text-slate-500 sm:text-sm">
          Showing {users.length ? (page - 1) * PAGE_SIZE + 1 : 0}-{Math.min(page * PAGE_SIZE, totalUsers)} of {totalUsers} users
        </p>
        <div className="flex flex-wrap items-center gap-1">
          <button
            className="btn-secondary h-8 px-2"
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            disabled={page <= 1}
            aria-label="Previous page"
          >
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
          <button
            className="btn-secondary h-8 px-2"
            onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
            disabled={page >= totalPages}
            aria-label="Next page"
          >
            <ChevronRight size={15} />
          </button>
          <span className="ml-1 text-[10px] text-slate-500 sm:text-xs">of {totalPages} pages</span>
        </div>
      </div>

      {showCreate ? (
        <UserFormModal
          onClose={() => setShowCreate(false)}
          onSubmit={async (payload) => {
            if (!payload.password || !payload.confirmPassword) return;
            await createMutation.mutateAsync({ ...payload, password: payload.password, confirmPassword: payload.confirmPassword });
          }}
        />
      ) : null}

      {editingUser ? (
        <UserFormModal
          user={editingUser}
          onClose={() => setEditingUser(null)}
          onSubmit={async (payload) => {
            await updateMutation.mutateAsync({ id: editingUser.id, payload });
          }}
        />
      ) : null}

      {permissionUser ? (
        <PermissionModal
          user={permissionUser}
          onClose={() => setPermissionUser(null)}
          onSubmit={async (permissions) => {
            await permissionMutation.mutateAsync({ user: permissionUser, permissions });
          }}
        />
      ) : null}
    </section>
  );
};