import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Edit3, KeyRound, Plus, Search, ShieldCheck, ToggleLeft, ToggleRight } from "lucide-react";
import { useState } from "react";
import { ROLE_LABELS, ROLES, type Role } from "../../constants/access";
import type { AuthUser } from "../../types/api";
import { PermissionModal } from "./PermissionModal";
import { UserFormModal } from "./UserFormModal";
import { usersApi, type UserPayload } from "./usersApi";

const roleOptions = Object.entries(ROLE_LABELS) as [Role, string][];

export const UserManagementPage = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<Role | "">("");
  const [status, setStatus] = useState<"active" | "inactive" | "">("");
  const [editingUser, setEditingUser] = useState<AuthUser | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [permissionUser, setPermissionUser] = useState<AuthUser | null>(null);

  const usersQuery = useQuery({
    queryKey: ["users", { search, role, status }],
    queryFn: () => usersApi.list({ search, role, status, limit: 50 }),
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

  return (
    <section className="space-y-5">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-cargo">Administration</p>
          <h1 className="mt-1 text-2xl font-bold text-ink">User management</h1>
        </div>
        <button className="btn-primary" onClick={() => setShowCreate(true)}>
          <Plus size={17} />
          Create user
        </button>
      </div>

      <div className="rounded-md border border-line bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-[1fr_220px_180px]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-steel" size={17} />
            <input
              className="field pl-10"
              placeholder="Search by name, email, or employee ID"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <select className="field" value={role} onChange={(event) => setRole(event.target.value as Role | "")}>
            <option value="">All roles</option>
            {roleOptions.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <select
            className="field"
            value={status}
            onChange={(event) => setStatus(event.target.value as "active" | "inactive" | "")}
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>

      <div className="overflow-hidden rounded-md border border-line bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-line bg-mist text-xs uppercase tracking-wide text-steel">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Employee ID</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Permissions</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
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
                  <tr key={user.id} className="align-middle">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-ink">{user.name}</p>
                      <p className="text-xs text-steel">{user.email}</p>
                    </td>
                    <td className="px-4 py-3">{ROLE_LABELS[user.role]}</td>
                    <td className="px-4 py-3 text-steel">{user.employeeId || "-"}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-1 text-xs font-semibold ${
                          user.isActive ? "bg-cargo/10 text-cargo" : "bg-red-50 text-red-700"
                        }`}
                      >
                        {user.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-steel">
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
          <div className="border-t border-line bg-red-50 px-4 py-3 text-sm text-red-700">
            Could not load users. Check your token and API connection.
          </div>
        ) : null}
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
