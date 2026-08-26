import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Edit3, Plus, Search, ToggleLeft, ToggleRight } from "lucide-react";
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
    <section className="space-y-5">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-cargo">Scheduling</p>
          <h1 className="mt-1 text-2xl font-bold text-ink">Shift management</h1>
          <p className="mt-2 max-w-2xl text-sm text-steel">Create explicit daytime and overnight shifts for roster planning.</p>
        </div>
        <button
          className="btn-primary"
          onClick={() => {
            setPageError(null);
            setShowCreate(true);
          }}
        >
          <Plus size={17} />
          Add Shift
        </button>
      </div>

      <div className="rounded-md border border-line bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-[1fr_180px]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-steel" size={17} />
            <input className="field pl-10" placeholder="Search by name or code" value={search} onChange={(event) => setSearch(event.target.value)} />
          </div>
          <select className="field" value={status} onChange={(event) => setStatus(event.target.value as typeof status)}>
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>

      {pageError ? <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{pageError}</div> : null}

      <div className="overflow-hidden rounded-md border border-line bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="border-b border-line bg-mist text-xs uppercase tracking-wide text-steel">
              <tr>
                <th className="px-4 py-3">Shift</th>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Window</th>
                <th className="px-4 py-3">Overnight</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {shiftsQuery.isLoading ? (
                <tr>
                  <td className="px-4 py-8 text-center text-steel" colSpan={6}>
                    Loading shifts...
                  </td>
                </tr>
              ) : shifts.length === 0 ? (
                <tr>
                  <td className="px-4 py-8 text-center text-steel" colSpan={6}>
                    No shifts found. Create one to begin roster planning.
                  </td>
                </tr>
              ) : (
                shifts.map((shift) => (
                  <tr key={shift.id}>
                    <td className="px-4 py-3 font-semibold text-ink">{shift.shiftName}</td>
                    <td className="px-4 py-3 text-steel">{shift.shiftCode}</td>
                    <td className="px-4 py-3 text-steel">
                      {formatTime(shift.startTime)} - {formatTime(shift.endTime)}
                    </td>
                    <td className="px-4 py-3 text-steel">{shift.isOvernight ? "Yes" : "No"}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-1 text-xs font-semibold ${shift.isActive ? "bg-cargo/10 text-cargo" : "bg-red-50 text-red-700"}`}>
                        {shift.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <button className="btn-secondary px-2" onClick={() => setEditingShift(shift)} aria-label={`Edit ${shift.shiftName}`}>
                          <Edit3 size={16} />
                        </button>
                        <button
                          className={shift.isActive ? "btn-danger px-2" : "btn-secondary px-2"}
                          onClick={() => toggleMutation.mutate({ id: shift.id, isActive: !shift.isActive })}
                        >
                          {shift.isActive ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-steel">
          Page {shiftsQuery.data?.pagination.page ?? 1} of {totalPages}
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
