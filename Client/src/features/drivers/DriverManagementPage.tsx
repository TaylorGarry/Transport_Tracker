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
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-cargo">Administration</p>
          <h1 className="mt-1 text-2xl font-bold text-ink">Driver management</h1>
          <p className="mt-2 max-w-2xl text-sm text-steel">
            Create and manage driver accounts for transport operations.
          </p>
        </div>
        <button
          className="btn-primary"
          onClick={() => {
            setPageError(null);
            setShowCreate(true);
          }}
        >
          <Plus size={17} />
          Add Driver
        </button>
      </div>

      <div className="rounded-md border border-line bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-[1fr_200px]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-steel" size={17} />
            <input
              className="field pl-10"
              placeholder="Search by vehicle number, name, email, or phone"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <select className="field" value={status} onChange={(event) => setStatus(event.target.value as typeof status)}>
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>

      {pageError ? (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{pageError}</div>
      ) : null}

      <div className="overflow-hidden rounded-md border border-line bg-white shadow-sm">
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[920px] text-left text-sm">
            <thead className="border-b border-line bg-mist text-xs uppercase tracking-wide text-steel">
              <tr>
                <th className="px-4 py-3">Vehicle Number</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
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
                  <tr key={driver.id} className="align-middle">
                    <td className="px-4 py-3 font-medium text-ink">{driver.vehicleNumber ?? "-"}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-ink">{driver.name}</p>
                    </td>
                    <td className="px-4 py-3 text-steel">{driver.email}</td>
                    <td className="px-4 py-3 text-steel">{driver.phone ?? "-"}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-1 text-xs font-semibold ${
                          driver.isActive ? "bg-cargo/10 text-cargo" : "bg-red-50 text-red-700"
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

        <div className="space-y-3 p-4 md:hidden">
          {driversQuery.isLoading ? (
            <div className="rounded-md border border-line bg-mist p-4 text-sm text-steel">Loading drivers...</div>
          ) : drivers.length === 0 ? (
            <div className="rounded-md border border-line bg-mist p-4 text-sm text-steel">
              No drivers found. Create your first driver to get started.
            </div>
          ) : (
            drivers.map((driver) => (
              <div key={driver.id} className="rounded-md border border-line bg-white p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <UserRound size={18} className="text-cargo" />
                      <p className="font-semibold text-ink">{driver.name}</p>
                    </div>
                    <p className="mt-1 text-xs text-steel">{driver.vehicleNumber ?? "-"}</p>
                  </div>
                  <span
                    className={`rounded-full px-2 py-1 text-xs font-semibold ${
                      driver.isActive ? "bg-cargo/10 text-cargo" : "bg-red-50 text-red-700"
                    }`}
                  >
                    {driver.isActive ? "Active" : "Inactive"}
                  </span>
                </div>
                <div className="mt-4 grid gap-2 text-sm text-steel">
                  <p>{driver.email}</p>
                  <p>{driver.phone ?? "-"}</p>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button className="btn-secondary px-3 py-2" onClick={() => navigate(`/drivers/${driver.id}`)}>
                    <Eye size={16} />
                    View
                  </button>
                  <button className="btn-secondary px-3 py-2" onClick={() => setEditingDriver(driver)}>
                    <Edit3 size={16} />
                    Edit
                  </button>
                  <button
                    className={driver.isActive ? "btn-danger px-3 py-2" : "btn-secondary px-3 py-2"}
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
                      className="btn-secondary px-3 py-2"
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
          <div className="border-t border-line bg-red-50 px-4 py-3 text-sm text-red-700">
            Could not load drivers. Check your token and API connection.
          </div>
        ) : null}
      </div>

      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-steel">
          Page {driversQuery.data?.pagination.page ?? 1} of {totalPages}
        </p>
        <div className="flex items-center gap-2">
          <button className="btn-secondary px-3 py-2" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1}>
            <ChevronLeft size={16} />
            Prev
          </button>
          <button
            className="btn-secondary px-3 py-2"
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
