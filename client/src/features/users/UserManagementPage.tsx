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
import { ChevronLeft, ChevronRight, Edit3, KeyRound, Plus, Search, ShieldCheck, ToggleLeft, ToggleRight } from "lucide-react";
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

  const invalidateUsers = () => queryClient.invalidateQueries({ queryKey: ["users"] });

  const createMutation = useMutation({
    mutationFn: (payload: UserPayload & { password: string; confirmPassword: string }) => usersApi.create(payload),
    onSuccess: () => {
      setShowCreate(false);
      void invalidateUsers();
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<UserPayload> }) => usersApi.update(id, payload),
    onSuccess: () => {
      setEditingUser(null);
      void invalidateUsers();
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => usersApi.updateStatus(id, isActive),
    onSuccess: () => void invalidateUsers(),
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
  const totalPages = usersQuery.data?.pagination.pages ?? 1;

  return (
    <section className="space-y-5">
      {/* Header — light blue banner matching reference */}
      <div className="relative overflow-hidden rounded-xl border border-blue-200 bg-blue-50 px-6 py-6 text-blue-950 shadow-sm">
        <div className="relative flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">Administration</p>
            <h1 className="mt-2 text-3xl font-bold text-blue-950">User management</h1>
            <p className="mt-2 text-sm font-bold text-blue-800">Create, manage, and control access for all system users.</p>
          </div>
          <button
            className="inline-flex items-center gap-2 rounded-md bg-blue-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800"
            onClick={() => setShowCreate(true)}
          >
            <Plus size={17} />
            Create user
          </button>
        </div>
      </div>

      {/* Filters card */}
      <div className="rounded-xl border border-blue-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-[1fr_220px_180px]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-blue-700" size={17} />
            <input
              className="field border-blue-300 bg-blue-50 pl-10 focus:border-blue-500 text-base font-bold"
              placeholder="Search by name, email, or employee ID"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <select className="field border-blue-300 bg-blue-50 font-bold text-rail focus:border-blue-500 text-base" value={role} onChange={(event) => setRole(event.target.value as Role | "")}>
            <option value="">All roles</option>
            {roleOptions.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <select
            className="field border-blue-300 bg-blue-50 font-bold text-rail focus:border-blue-500 text-base"
            value={status}
            onChange={(event) => setStatus(event.target.value as "active" | "inactive" | "")}
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>

      {/* Table card */}
      <div className="overflow-hidden rounded-xl border border-blue-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-base font-bold">
            <thead className="border-b border-blue-100 bg-blue-50 text-xs uppercase tracking-wide text-blue-800 font-bold">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Employee ID</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Permissions</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-100">
              {usersQuery.isLoading ? (
                <tr>
                  <td className="px-4 py-8 text-center text-steel" colSpan={6}>
                    Loading users...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td className="px-4 py-8 text-center text-steel" colSpan={6}>
                    No users found.
                  </td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr key={user.id} className="align-middle transition-colors hover:bg-blue-50/60">
                    <td className="px-4 py-3">
                      <p className="font-bold text-ink text-base">{user.name}</p>
                      <p className="text-sm font-bold text-steel">{user.email}</p>
                    </td>
                    <td className="px-4 py-3 font-bold">{ROLE_LABELS[user.role]}</td>
                    <td className="px-4 py-3 font-bold text-steel">{user.employeeId || "-"}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-1 text-sm font-bold ${
                          user.isActive ? "bg-blue-100 text-blue-800" : "bg-red-50 text-red-700"
                        }`}
                      >
                        {user.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-bold text-steel">
                      {user.role === ROLES.SUPER_ADMIN ? "All" : user.permissions.length}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <button className="btn-secondary px-2" onClick={() => setEditingUser(user)} aria-label="Edit user">
                          <Edit3 size={16} />
                        </button>
                        {user.role === ROLES.TRANSPORT_MANAGER ? (
                          <button
                            className="btn-secondary px-2"
                            onClick={() => setPermissionUser(user)}
                            aria-label="Manage permissions"
                          >
                            <KeyRound size={16} />
                          </button>
                        ) : null}
                        <button
                          className={user.isActive ? "btn-danger px-2" : "btn-secondary px-2"}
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
                          {user.isActive ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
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
          <div className="border-t border-blue-100 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
            Could not load users. Check your token and API connection.
          </div>
        ) : null}
      </div>

      {/* Pagination card */}
      <div className="flex items-center justify-between gap-3 rounded-xl border border-blue-200 bg-white px-4 py-3 shadow-sm">
        <p className="rounded-full bg-blue-100 px-3 py-1 text-sm font-bold text-blue-800">
          Page {usersQuery.data?.pagination.page ?? 1} of {totalPages}
        </p>
        <div className="flex items-center gap-2">
          <button
            className="btn-secondary px-3 py-2 font-bold"
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            disabled={page <= 1}
          >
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