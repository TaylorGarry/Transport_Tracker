import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Edit3, Plus, Search, ToggleLeft, ToggleRight, Car } from "lucide-react";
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
});

  const updateMutation = useMutation({
  mutationFn: ({ id, payload }: { id: string; payload: Partial<CabPayload> }) =>
    cabsApi.update(id, payload),
  onSuccess: () => {
    setEditingCab(null);
    setPageError(null);
    void invalidateCabs();
  },
});

  const deleteMutation = useMutation({
  mutationFn: (id: string) => cabsApi.delete(id),
  onSuccess: () => {
    setEditingCab(null);
    setPageError(null);
    void invalidateCabs();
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
    <section className="mx-auto w-full max-w-7xl space-y-5 px-4 py-6 sm:space-y-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Header — gradient banner */}
      <div className="relative overflow-hidden rounded-2xl border border-blue-200/70 bg-gradient-to-br from-white via-blue-50/40 to-blue-50 px-5 py-6 shadow-sm sm:px-8 sm:py-7">
        <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-blue-200/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-10 h-40 w-40 rounded-full bg-sky-200/30 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-600/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-blue-700 ring-1 ring-inset ring-blue-600/20 sm:text-[11px]">
              Fleet
            </span>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-blue-950 sm:text-3xl">
              Cab management
            </h1>
            <p className="mt-1.5 max-w-2xl text-xs font-medium leading-relaxed text-blue-800/90 sm:text-sm">
              Track cab records, capacity, and activation status.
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
            Add Cab
          </button>
        </div>
      </div>

      {/* Filter card */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-3 shadow-sm sm:p-4">
        <div className="grid gap-2.5 sm:gap-3 grid-cols-1 sm:grid-cols-2 md:grid-cols-[minmax(220px,1fr)_200px]">
          <div className="relative sm:col-span-2 md:col-span-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              size={16}
              aria-hidden="true"
            />
            <input
              type="search"
              className="field-search h-10 w-full text-xs font-medium sm:text-sm"
              placeholder="Search by cab number or registration"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search cabs"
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
                <th className="px-3 py-3 sm:px-4">Cab Number</th>
                <th className="px-3 py-3 sm:px-4">Registration Number</th>
                <th className="px-3 py-3 sm:px-4">Capacity</th>
                <th className="px-3 py-3 sm:px-4">Status</th>
                <th className="px-3 py-3 text-right sm:px-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {cabsQuery.isLoading ? (
                <tr>
                  <td className="px-4 py-10 text-center text-sm text-slate-500" colSpan={5}>
                    <span className="inline-flex items-center gap-2">
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600" />
                      Loading cabs...
                    </span>
                  </td>
                </tr>
              ) : cabs.length === 0 ? (
                <tr>
                  <td className="px-4 py-10 text-center text-sm text-slate-500" colSpan={5}>
                    No cabs found. Add your first cab to get started.
                  </td>
                </tr>
              ) : (
                cabs.map((cab) => (
                  <tr key={cab.id} className="align-middle transition-colors hover:bg-blue-50/50">
                    <td className="px-3 py-3 font-semibold text-slate-900 sm:px-4">{cab.cabNumber}</td>
                    <td className="px-3 py-3 text-slate-500 sm:px-4">{cab.registrationNumber}</td>
                    <td className="px-3 py-3 text-slate-500 sm:px-4">{cab.capacity}</td>
                    <td className="px-3 py-3 sm:px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ring-inset sm:text-xs ${
                          cab.isActive
                            ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                            : "bg-red-50 text-red-700 ring-red-200"
                        }`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${cab.isActive ? "bg-emerald-500" : "bg-red-500"}`} />
                        {cab.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-3 py-3 sm:px-4">
                      <div className="flex justify-end gap-1.5">
                        <button
                          className="btn-secondary px-2 py-1.5"
                          onClick={() => {
                            setPageError(null);
                            setEditingCab(cab);
                          }}
                          aria-label={`Edit ${cab.cabNumber}`}
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          className={cab.isActive ? "btn-danger px-2 py-1.5" : "btn-secondary px-2 py-1.5"}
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
                          {cab.isActive ? <ToggleRight size={15} /> : <ToggleLeft size={15} />}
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
  {cabsQuery.isLoading ? (
    <div className="flex items-center gap-2 rounded-lg border border-blue-100 bg-blue-50 p-4 text-sm font-medium text-slate-600">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600" />
      Loading cabs...
    </div>
  ) : cabs.length === 0 ? (
    <div className="rounded-lg border border-blue-100 bg-blue-50 p-4 text-sm font-medium text-slate-600">
      No cabs found. Add your first cab to get started.
    </div>
  ) : (
    cabs.map((cab) => (
      <div
        key={cab.id}
        className="group relative overflow-hidden rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all duration-300 hover:border-blue-300 hover:shadow-md"
      >
        <div className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-blue-500 to-blue-600" />

        <div className="pl-2">
          {/* Top row: Icon + Cab Number (Full width, no badge here) */}
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-sm shadow-blue-500/25">
              <Car size={20} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="break-words text-lg font-bold text-slate-900">
                {cab.cabNumber}
              </p>
              <p className="mt-0.5 break-words text-xs font-semibold text-slate-500">
                {cab.registrationNumber}
              </p>
            </div>
          </div>

          {/* Bottom row: Capacity + Status Badge */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-50 p-2.5">
            <p className="text-sm font-medium text-slate-600">
              Capacity: <span className="font-bold text-slate-900">{cab.capacity}</span>
            </p>
            
            <span
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ring-inset ${
                cab.isActive
                  ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                  : "bg-red-50 text-red-700 ring-red-200"
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${cab.isActive ? "bg-emerald-500" : "bg-red-500"}`} />
              {cab.isActive ? "Active" : "Inactive"}
            </span>
          </div>

          {/* Action Buttons */}
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              className="btn-secondary flex-1 justify-center py-2.5 text-xs font-bold"
              onClick={() => {
                setPageError(null);
                setEditingCab(cab);
              }}
            >
              <Edit3 size={15} />
              Edit
            </button>
            <button
              className={`flex-1 justify-center py-2.5 text-xs font-bold ${cab.isActive ? "btn-danger" : "btn-secondary"}`}
              onClick={() => {
                const confirmed = window.confirm(
                  cab.isActive ? `Deactivate ${cab.cabNumber}?` : `Activate ${cab.cabNumber}?`,
                );
                if (confirmed) {
                  statusMutation.mutate({ id: cab.id, isActive: !cab.isActive });
                }
              }}
            >
              {cab.isActive ? <ToggleRight size={15} /> : <ToggleLeft size={15} />}
              {cab.isActive ? "Deactivate" : "Activate"}
            </button>
          </div>
        </div>
      </div>
    ))
  )}
</div>

        {cabsQuery.error ? (
          <div className="border-t border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
            Could not load cabs. Check your token and API connection.
          </div>
        ) : null}
      </div>

      {/* Pagination card */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <p className="rounded-full bg-blue-100 px-3 py-1 text-center text-xs font-bold text-blue-800 sm:text-sm">
          Page {cabsQuery.data?.pagination.page ?? 1} of {totalPages}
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
      await updateMutation.mutateAsync({
        id: editingCab.id,
        payload,
      });
    }}
    onDelete={async (id) => {
      await deleteMutation.mutateAsync(id);
    }}
  />
) : null}
    </section>
  );
};