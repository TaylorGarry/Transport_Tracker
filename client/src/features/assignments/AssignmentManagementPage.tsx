import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Edit3, Plus, Search, ToggleLeft, ToggleRight, X, Link2 } from "lucide-react";
import { useEffect, useState } from "react";
import { ApiClientError } from "../../api/client";
import { cabsApi } from "../cabs/cabsApi";
import type { Cab, TaskManagerEmployee, EmployeeAssignment, TransportRoute } from "../../types/api";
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
    queryFn: () => employeesApi.listAllActiveTaskManagerEmployees(),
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

  const employees: TaskManagerEmployee[] = employeesQuery.data?.items ?? [];
  const routes = routesQuery.data?.items ?? [];
  const cabs = cabsQuery.data?.items ?? [];
  const assignments = assignmentsQuery.data?.items ?? [];
  const totalPages = assignmentsQuery.data?.pagination.pages ?? 1;

  const isOptionsLoading = employeesQuery.isLoading || routesQuery.isLoading || cabsQuery.isLoading;

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5 px-4 py-6 sm:space-y-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Header — gradient banner */}
      <div className="relative overflow-hidden rounded-2xl border border-blue-200/70 bg-gradient-to-br from-white via-blue-50/40 to-blue-50 px-5 py-6 shadow-sm sm:px-8 sm:py-7">
        <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-blue-200/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-10 h-40 w-40 rounded-full bg-sky-200/30 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-600/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-blue-700 ring-1 ring-inset ring-blue-600/20 sm:text-[11px]">
              <Link2 size={11} className="shrink-0" />
              Planning
            </span>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-blue-950 sm:text-3xl">
              Employee assignments
            </h1>
            <p className="mt-1.5 max-w-2xl text-xs font-medium leading-relaxed text-blue-800/90 sm:text-sm">
              Assign each employee to a default route and cab.
            </p>
          </div>
          <button
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-500/25 transition hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-500/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-60 sm:w-auto sm:px-5 sm:text-sm"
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
      </div>

      {/* Filter card */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-3 shadow-sm sm:p-4">
        <div className="grid gap-2.5 sm:gap-3 grid-cols-1 sm:grid-cols-2 md:grid-cols-[minmax(220px,1fr)_180px]">
          <div className="relative sm:col-span-2 md:col-span-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              size={16}
              aria-hidden="true"
            />
            <input
              type="search"
              className="field-search h-10 w-full text-xs font-medium sm:text-sm"
              placeholder="Search by employee, route, or cab"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search assignments"
            />
          </div>
          <select
            className="field h-10 w-full border-slate-200 bg-white text-xs font-medium text-rail focus:border-blue-500 sm:text-sm"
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
          <table className="w-full min-w-[1100px] text-left text-[11px] font-medium sm:text-xs">
            <thead className="border-b border-slate-200 bg-gradient-to-r from-blue-50 to-slate-50 text-[9px] font-bold uppercase tracking-wider text-blue-800 sm:text-[10px]">
              <tr>
                <th className="px-3 py-3 sm:px-4">Employee</th>
                <th className="px-3 py-3 sm:px-4">Route</th>
                <th className="px-3 py-3 sm:px-4">Cab</th>
                <th className="px-3 py-3 sm:px-4">Status</th>
                <th className="px-3 py-3 text-right sm:px-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {assignmentsQuery.isLoading ? (
                <tr>
                  <td className="px-4 py-10 text-center text-sm text-slate-500" colSpan={5}>
                    <span className="inline-flex items-center gap-2">
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600" />
                      Loading assignments...
                    </span>
                  </td>
                </tr>
              ) : assignments.length === 0 ? (
                <tr>
                  <td className="px-4 py-10 text-center text-sm text-slate-500" colSpan={5}>
                    No assignments found. Create the first assignment to begin planning.
                  </td>
                </tr>
              ) : (
                assignments.map((assignment) => (
                  <tr key={assignment.id} className="align-middle transition-colors hover:bg-blue-50/50">
                    <td className="px-3 py-3 sm:px-4">
                      <p className="font-semibold text-slate-900">{assignment.employee.name}</p>
                      <p className="text-[10px] font-medium text-slate-500 sm:text-[11px]">{assignment.employee.empId ?? assignment.employee.employeeId ?? "-"}</p>
                    </td>
                    <td className="px-3 py-3 sm:px-4">
                      <p className="font-medium text-slate-700">{assignment.route.routeName}</p>
                      <p className="text-[10px] font-medium text-slate-500 sm:text-[11px]">{assignment.route.routeCode}</p>
                    </td>
                    <td className="px-3 py-3 sm:px-4">
                      <p className="font-medium text-slate-700">{assignment.cab.cabNumber}</p>
                      <p className="text-[10px] font-medium text-slate-500 sm:text-[11px]">{assignment.cab.registrationNumber}</p>
                    </td>
                    <td className="px-3 py-3 sm:px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ring-inset sm:text-xs ${
                          assignment.isActive
                            ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                            : "bg-red-50 text-red-700 ring-red-200"
                        }`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${assignment.isActive ? "bg-emerald-500" : "bg-red-500"}`} />
                        {assignment.isActive ? "Assigned" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-3 py-3 sm:px-4">
                      <div className="flex justify-end gap-1.5">
                        <button
                          className="btn-secondary px-2 py-1.5"
                          onClick={() => {
                            setPageError(null);
                            setEditingAssignment(assignment);
                          }}
                          aria-label="Edit assignment"
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          className={assignment.isActive ? "btn-danger px-2 py-1.5" : "btn-secondary px-2 py-1.5"}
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
                          {assignment.isActive ? <ToggleRight size={15} /> : <ToggleLeft size={15} />}
                        </button>
                        <button
                          className="btn-secondary px-2 py-1.5 text-red-600 hover:border-red-200 hover:bg-red-50"
                          onClick={() => {
                            const confirmed = window.confirm("Delete this assignment?");
                            if (confirmed) {
                              deleteMutation.mutate(assignment.id);
                            }
                          }}
                          aria-label="Delete assignment"
                        >
                          <X size={15} />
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
          {assignmentsQuery.isLoading ? (
            <div className="flex items-center gap-2 rounded-lg border border-blue-100 bg-blue-50 p-4 text-sm font-medium text-slate-600">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600" />
              Loading assignments...
            </div>
          ) : assignments.length === 0 ? (
            <div className="rounded-lg border border-blue-100 bg-blue-50 p-4 text-sm font-medium text-slate-600">
              No assignments found. Create the first assignment to begin planning.
            </div>
          ) : (
            assignments.map((assignment) => (
              <div
                key={assignment.id}
                className="relative overflow-hidden rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all duration-300 hover:border-blue-300 hover:shadow-md"
              >
                <div className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-blue-500 to-blue-600" />

                <div className="pl-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="break-words text-sm font-bold text-slate-900">{assignment.employee.name}</p>
                      <p className="mt-0.5 text-[11px] font-medium text-slate-500">{assignment.employee.empId ?? assignment.employee.employeeId ?? "-"}</p>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ring-inset ${
                        assignment.isActive
                          ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                          : "bg-red-50 text-red-700 ring-red-200"
                      }`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${assignment.isActive ? "bg-emerald-500" : "bg-red-500"}`} />
                      {assignment.isActive ? "Assigned" : "Inactive"}
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-[11px]">
                    <div>
                      <p className="text-[9px] font-bold uppercase tracking-wide text-slate-400">Route</p>
                      <p className="font-semibold text-slate-700 break-words">{assignment.route.routeName}</p>
                      <p className="text-[10px] text-slate-400">{assignment.route.routeCode}</p>
                    </div>
                    <div>
                      <p className="text-[9px] font-bold uppercase tracking-wide text-slate-400">Cab</p>
                      <p className="font-semibold text-slate-700">{assignment.cab.cabNumber}</p>
                      <p className="text-[10px] text-slate-400">{assignment.cab.registrationNumber}</p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      className="btn-secondary px-3 py-2 text-xs font-bold"
                      onClick={() => {
                        setPageError(null);
                        setEditingAssignment(assignment);
                      }}
                    >
                      <Edit3 size={14} />
                      Edit
                    </button>
                    <button
                      className={assignment.isActive ? "btn-danger px-3 py-2 text-xs font-bold" : "btn-secondary px-3 py-2 text-xs font-bold"}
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
                    >
                      {assignment.isActive ? <ToggleRight size={14} /> : <ToggleLeft size={14} />}
                      {assignment.isActive ? "Deactivate" : "Activate"}
                    </button>
                    <button
                      className="btn-secondary px-3 py-2 text-xs font-bold text-red-600"
                      onClick={() => {
                        const confirmed = window.confirm("Delete this assignment?");
                        if (confirmed) {
                          deleteMutation.mutate(assignment.id);
                        }
                      }}
                    >
                      <X size={14} />
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {assignmentsQuery.error ? (
          <div className="border-t border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
            Could not load assignments. Check your token and API connection.
          </div>
        ) : null}
      </div>

      {/* Pagination card */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <p className="rounded-full bg-blue-100 px-3 py-1 text-center text-xs font-bold text-blue-700 ring-1 ring-inset ring-blue-200 sm:text-sm">
          Page {assignmentsQuery.data?.pagination.page ?? 1} of {totalPages}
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