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
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-cargo">Fleet</p>
          <h1 className="mt-1 text-2xl font-bold text-ink">Cab management</h1>
          <p className="mt-2 max-w-2xl text-sm text-steel">Track cab records, capacity, and activation status.</p>
        </div>
        <button
          className="btn-primary"
          onClick={() => {
            setPageError(null);
            setShowCreate(true);
          }}
        >
          <Plus size={17} />
          Add Cab
        </button>
      </div>

      <div className="rounded-md border border-line bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-[1fr_200px]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-steel" size={17} />
            <input
              className="field pl-10"
              placeholder="Search by cab number or registration"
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
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="border-b border-line bg-mist text-xs uppercase tracking-wide text-steel">
              <tr>
                <th className="px-4 py-3">Cab Number</th>
                <th className="px-4 py-3">Registration Number</th>
                <th className="px-4 py-3">Capacity</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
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
                  <tr key={cab.id} className="align-middle">
                    <td className="px-4 py-3 font-medium text-ink">{cab.cabNumber}</td>
                    <td className="px-4 py-3 text-steel">{cab.registrationNumber}</td>
                    <td className="px-4 py-3 text-steel">{cab.capacity}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-1 text-xs font-semibold ${
                          cab.isActive ? "bg-cargo/10 text-cargo" : "bg-red-50 text-red-700"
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
          <div className="border-t border-line bg-red-50 px-4 py-3 text-sm text-red-700">
            Could not load cabs. Check your token and API connection.
          </div>
        ) : null}
      </div>

      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-steel">
          Page {cabsQuery.data?.pagination.page ?? 1} of {totalPages}
        </p>
        <div className="flex items-center gap-2">
          <button className="btn-secondary px-3 py-2" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1}>
            Prev
          </button>
          <button className="btn-secondary px-3 py-2" onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={page >= totalPages}>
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
