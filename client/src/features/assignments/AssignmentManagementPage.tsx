import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Edit3, Plus, Search, ToggleLeft, ToggleRight, X } from "lucide-react";
import { useEffect, useState } from "react";
import { ApiClientError } from "../../api/client";
import { cabsApi } from "../cabs/cabsApi";
import type { Cab, Employee, EmployeeAssignment, TransportRoute } from "../../types/api";
import { employeesApi } from "../employees/employeesApi";
import { routesApi } from "../routes/routesApi";
import { AssignmentFormModal } from "./AssignmentFormModal";
import { assignmentsApi, type AssignmentPayload } from "./assignmentsApi";

const PAGE_SIZE = 10;

export const AssignmentManagementPage = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"active" | "inactive" | "">("");
  const [page, setPage] = useState(1);
  const [showCreate, setShowCreate] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState<EmployeeAssignment | null>(null);
  const [pageError, setPageError] = useState<string | null>(null);

  useEffect(() => {
    setPage(1);
  }, [search, status]);

  const assignmentsQuery = useQuery({
    queryKey: ["assignments", { search, status, page, limit: PAGE_SIZE }],
    queryFn: () => assignmentsApi.list({ search, status, page, limit: PAGE_SIZE }),
  });

  const employeesQuery = useQuery({
    queryKey: ["assignment-options", "employees"],
    queryFn: () => employeesApi.list({ page: 1, limit: 100 }),
  });

  const routesQuery = useQuery({
    queryKey: ["assignment-options", "routes"],
    queryFn: () => routesApi.list({ page: 1, limit: 100 }),
  });

  const cabsQuery = useQuery({
    queryKey: ["assignment-options", "cabs"],
    queryFn: () => cabsApi.list({ page: 1, limit: 100 }),
  });

  const invalidateAssignments = () => queryClient.invalidateQueries({ queryKey: ["assignments"] });

  const createMutation = useMutation({
    mutationFn: (payload: AssignmentPayload) => assignmentsApi.create(payload),
    onSuccess: () => {
      setShowCreate(false);
      setPageError(null);
      void invalidateAssignments();
    },
    onError: (error) => {
      setPageError(error instanceof ApiClientError ? error.message : "Unable to save assignment.");
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<AssignmentPayload> }) => assignmentsApi.update(id, payload),
    onSuccess: () => {
      setEditingAssignment(null);
      setPageError(null);
      void invalidateAssignments();
    },
    onError: (error) => {
      setPageError(error instanceof ApiClientError ? error.message : "Unable to save assignment.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => assignmentsApi.delete(id),
    onSuccess: () => void invalidateAssignments(),
    onError: (error) => {
      setPageError(error instanceof ApiClientError ? error.message : "Unable to delete assignment.");
    },
  });

  const employees = employeesQuery.data?.items ?? [];
  const routes = routesQuery.data?.items ?? [];
  const cabs = cabsQuery.data?.items ?? [];
  const assignments = assignmentsQuery.data?.items ?? [];
  const totalPages = assignmentsQuery.data?.pagination.pages ?? 1;

  const isOptionsLoading = employeesQuery.isLoading || routesQuery.isLoading || cabsQuery.isLoading;

  return (
    <section className="space-y-5">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-cargo">Planning</p>
          <h1 className="mt-1 text-2xl font-bold text-ink">Employee assignments</h1>
          <p className="mt-2 max-w-2xl text-sm text-steel">Assign each employee to a default route and cab.</p>
        </div>
        <button
          className="btn-primary"
          onClick={() => {
            setPageError(null);
            setShowCreate(true);
          }}
          disabled={isOptionsLoading}
        >
          <Plus size={17} />
          Add Assignment
        </button>
      </div>

      <div className="rounded-md border border-line bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-[1fr_180px]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-steel" size={17} />
            <input
              className="field pl-10"
              placeholder="Search by employee, route, or cab"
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
          <table className="w-full min-w-[1100px] text-left text-sm">
            <thead className="border-b border-line bg-mist text-xs uppercase tracking-wide text-steel">
              <tr>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Route</th>
                <th className="px-4 py-3">Cab</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {assignmentsQuery.isLoading ? (
                <tr>
                  <td className="px-4 py-8 text-center text-steel" colSpan={5}>
                    Loading assignments...
                  </td>
                </tr>
              ) : assignments.length === 0 ? (
                <tr>
                  <td className="px-4 py-8 text-center text-steel" colSpan={5}>
                    No assignments found. Create the first assignment to begin planning.
                  </td>
                </tr>
              ) : (
                assignments.map((assignment) => (
                  <tr key={assignment.id} className="align-middle">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-ink">{assignment.employee.name}</p>
                      <p className="text-xs text-steel">{assignment.employee.employeeId}</p>
                    </td>
                    <td className="px-4 py-3 text-steel">
                      <p className="font-medium text-ink">{assignment.route.routeName}</p>
                      <p className="text-xs text-steel">{assignment.route.routeCode}</p>
                    </td>
                    <td className="px-4 py-3 text-steel">
                      <p className="font-medium text-ink">{assignment.cab.cabNumber}</p>
                      <p className="text-xs text-steel">{assignment.cab.registrationNumber}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-1 text-xs font-semibold ${
                          assignment.isActive ? "bg-cargo/10 text-cargo" : "bg-red-50 text-red-700"
                        }`}
                      >
                        {assignment.isActive ? "Assigned" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <button
                          className="btn-secondary px-2"
                          onClick={() => {
                            setPageError(null);
                            setEditingAssignment(assignment);
                          }}
                          aria-label="Edit assignment"
                        >
                          <Edit3 size={16} />
                        </button>
                        <button
                          className={assignment.isActive ? "btn-danger px-2" : "btn-secondary px-2"}
                          onClick={() => {
                            const confirmed = window.confirm(
                              assignment.isActive ? "Deactivate this assignment?" : "Activate this assignment?",
                            );
                            if (confirmed) {
                              updateMutation.mutate({
                                id: assignment.id,
                                payload: { isActive: !assignment.isActive },
                              });
                            }
                          }}
                          aria-label={assignment.isActive ? "Deactivate assignment" : "Activate assignment"}
                        >
                          {assignment.isActive ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
                        </button>
                        <button
                          className="btn-secondary px-2"
                          onClick={() => {
                            const confirmed = window.confirm("Delete this assignment?");
                            if (confirmed) {
                              deleteMutation.mutate(assignment.id);
                            }
                          }}
                          aria-label="Delete assignment"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {assignmentsQuery.error ? (
          <div className="border-t border-line bg-red-50 px-4 py-3 text-sm text-red-700">
            Could not load assignments. Check your token and API connection.
          </div>
        ) : null}
      </div>

      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-steel">
          Page {assignmentsQuery.data?.pagination.page ?? 1} of {totalPages}
        </p>
        <div className="flex items-center gap-2">
          <button className="btn-secondary px-3 py-2" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1}>
            Prev
          </button>
          <button
            className="btn-secondary px-3 py-2"
            onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
            disabled={page >= totalPages}
          >
            Next
          </button>
        </div>
      </div>

      {showCreate ? (
        <AssignmentFormModal
          employees={employees}
          routes={routes}
          cabs={cabs}
          onClose={() => setShowCreate(false)}
          onSubmit={async (payload) => {
            await createMutation.mutateAsync(payload);
          }}
        />
      ) : null}

      {editingAssignment ? (
        <AssignmentFormModal
          assignment={editingAssignment}
          employees={employees}
          routes={routes}
          cabs={cabs}
          onClose={() => setEditingAssignment(null)}
          onSubmit={async (payload) => {
            await updateMutation.mutateAsync({ id: editingAssignment.id, payload });
          }}
        />
      ) : null}
    </section>
  );
};
