import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Edit3, Plus, Search, ToggleLeft, ToggleRight, Route } from "lucide-react";
import { useEffect, useState } from "react";
import { ApiClientError } from "../../api/client";
import type { TransportRoute } from "../../types/api";
import { RouteFormModal } from "./RouteFormModal";
import { routesApi, type RoutePayload } from "./routesApi";
import { PickupRouteTimeline } from "./PickupRouteTimeline";

const PAGE_SIZE = 10;

export const RouteManagementPage = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"active" | "inactive" | "">("");
  const [page, setPage] = useState(1);
  const [showCreate, setShowCreate] = useState(false);
  const [editingRoute, setEditingRoute] = useState<TransportRoute | null>(null);
  const [pageError, setPageError] = useState<string | null>(null);

  useEffect(() => {
    setPage(1);
  }, [search, status]);

  const routesQuery = useQuery({
    queryKey: ["routes", { search, status, page, limit: PAGE_SIZE }],
    queryFn: () => routesApi.list({ search, status, page, limit: PAGE_SIZE }),
  });

  const invalidateRoutes = () => queryClient.invalidateQueries({ queryKey: ["routes"] });

  const createMutation = useMutation({
    mutationFn: (payload: RoutePayload) => routesApi.create(payload),
    onSuccess: () => {
      setShowCreate(false);
      setPageError(null);
      void invalidateRoutes();
    },
    onError: (error) => {
      setPageError(error instanceof ApiClientError ? error.message : "Unable to save route.");
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<RoutePayload> }) => routesApi.update(id, payload),
    onSuccess: () => {
      setEditingRoute(null);
      setPageError(null);
      void invalidateRoutes();
    },
    onError: (error) => {
      setPageError(error instanceof ApiClientError ? error.message : "Unable to save route.");
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => routesApi.updateStatus(id, isActive),
    onSuccess: () => void invalidateRoutes(),
    onError: (error) => {
      setPageError(error instanceof ApiClientError ? error.message : "Unable to update route status.");
    },
  });

  const deleteMutation = useMutation({
  mutationFn: (id: string) => routesApi.delete(id),
  onSuccess: () => {
    setEditingRoute(null);
    setPageError(null);
    void invalidateRoutes();
  },
  onError: (error) => {
    setPageError(
      error instanceof ApiClientError ? error.message : "Unable to delete route."
    );
  },
});

  const routes = routesQuery.data?.items ?? [];
  const totalPages = routesQuery.data?.pagination.pages ?? 1;

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5 px-4 py-6 sm:space-y-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Header — gradient banner */}
      <div className="relative overflow-hidden rounded-2xl border border-blue-200/70 bg-gradient-to-br from-white via-blue-50/40 to-blue-50 px-5 py-6 shadow-sm sm:px-8 sm:py-7">
        <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-blue-200/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-10 h-40 w-40 rounded-full bg-sky-200/30 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-600/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-blue-700 ring-1 ring-inset ring-blue-600/20 sm:text-[11px]">
              Routing
            </span>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-blue-950 sm:text-3xl">
              Route management
            </h1>
            <p className="mt-1.5 max-w-2xl text-xs font-medium leading-relaxed text-blue-800/90 sm:text-sm">
              Maintain route definitions and pickup coverage.
            </p>
          </div>
          <button
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-500/25 transition hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-500/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:w-auto sm:px-5 sm:text-sm"
            onClick={() => { setPageError(null); setShowCreate(true); }}
          >
            <Plus size={17} />
            Add Route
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
              placeholder="Search by route name or code"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search routes"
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
          <table className="w-full min-w-[1000px] text-left text-[11px] font-medium sm:text-xs">
            <thead className="border-b border-slate-200 bg-gradient-to-r from-blue-50 to-slate-50 text-[9px] font-bold uppercase tracking-wider text-blue-800 sm:text-[10px]">
              <tr>
                <th className="px-3 py-3 sm:px-4">Route Code</th>
                <th className="px-3 py-3 sm:px-4">Route Name</th>
                <th className="px-3 py-3 sm:px-4">Drop Location</th>
                <th className="px-3 py-3 sm:px-4">Pickup Locations</th>
                <th className="px-3 py-3 sm:px-4">Status</th>
                <th className="px-3 py-3 text-right sm:px-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {routesQuery.isLoading ? (
                <tr>
                  <td className="px-4 py-10 text-center text-sm text-slate-500" colSpan={6}>
                    <span className="inline-flex items-center gap-2">
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600" />
                      Loading routes...
                    </span>
                  </td>
                </tr>
              ) : routes.length === 0 ? (
                <tr>
                  <td className="px-4 py-10 text-center text-sm text-slate-500" colSpan={6}>
                    No routes found. Add your first route to get started.
                  </td>
                </tr>
              ) : (
                routes.map((route) => (
                  <tr key={route.id} className="align-middle transition-colors hover:bg-blue-50/50">
                    <td className="px-3 py-3 font-semibold text-slate-900 sm:px-4">{route.routeCode}</td>
                    <td className="px-3 py-3 text-slate-500 sm:px-4">{route.routeName}</td>
                    <td className="px-3 py-3 text-slate-500 sm:px-4">{route.dropLocation}</td>
<td className="px-3 py-3 sm:px-4">
  <PickupRouteTimeline pickupLocations={route.pickupLocations} variant="compact" maxVisible={3} />
</td>
                    <td className="px-3 py-3 sm:px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ring-inset sm:text-xs ${
                          route.isActive
                            ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                            : "bg-red-50 text-red-700 ring-red-200"
                        }`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${route.isActive ? "bg-emerald-500" : "bg-red-500"}`} />
                        {route.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-3 py-3 sm:px-4">
                      <div className="flex justify-end gap-1.5">
                        <button
                          className="btn-secondary px-2 py-1.5"
                          onClick={() => {
                            setPageError(null);
                            setEditingRoute(route);
                          }}
                          aria-label={`Edit ${route.routeName}`}
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          className={route.isActive ? "btn-danger px-2 py-1.5" : "btn-secondary px-2 py-1.5"}
                          onClick={() => {
                            const confirmed = window.confirm(
                              route.isActive ? `Deactivate ${route.routeName}?` : `Activate ${route.routeName}?`,
                            );
                            if (confirmed) {
                              statusMutation.mutate({ id: route.id, isActive: !route.isActive });
                            }
                          }}
                          aria-label={route.isActive ? `Deactivate ${route.routeName}` : `Activate ${route.routeName}`}
                        >
                          {route.isActive ? <ToggleRight size={15} /> : <ToggleLeft size={15} />}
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
          {routesQuery.isLoading ? (
            <div className="flex items-center gap-2 rounded-lg border border-blue-100 bg-blue-50 p-4 text-sm font-medium text-slate-600">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600" />
              Loading routes...
            </div>
          ) : routes.length === 0 ? (
            <div className="rounded-lg border border-blue-100 bg-blue-50 p-4 text-sm font-medium text-slate-600">
              No routes found. Add your first route to get started.
            </div>
          ) : (
            routes.map((route) => (
              <div
                key={route.id}
                className="group relative overflow-hidden rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all duration-300 hover:border-blue-300 hover:shadow-md"
              >
                <div className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-blue-500 to-blue-600" />

                <div className="flex items-start justify-between gap-3 pl-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-sm shadow-blue-500/25">
                        <Route size={16} />
                      </span>
                      <p className="break-words text-base font-bold text-slate-900">{route.routeName}</p>
                    </div>
                    <p className="mt-1.5 text-xs font-semibold text-slate-500">{route.routeCode}</p>
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ring-inset ${
                      route.isActive
                        ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                        : "bg-red-50 text-red-700 ring-red-200"
                    }`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${route.isActive ? "bg-emerald-500" : "bg-red-500"}`} />
                    {route.isActive ? "Active" : "Inactive"}
                  </span>
                </div>

                <div className="mt-3 pl-2">
  <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-400">
    Pickup route
  </p>
  <PickupRouteTimeline pickupLocations={route.pickupLocations} variant="full" />
</div>

                <div className="mt-4 flex flex-wrap gap-2 pl-2">
                  <button
                    className="btn-secondary px-3 py-2 text-xs font-bold"
                    onClick={() => {
                      setPageError(null);
                      setEditingRoute(route);
                    }}
                  >
                    <Edit3 size={15} />
                    Edit
                  </button>
                  <button
                    className={route.isActive ? "btn-danger px-3 py-2 text-xs font-bold" : "btn-secondary px-3 py-2 text-xs font-bold"}
                    onClick={() => {
                      const confirmed = window.confirm(
                        route.isActive ? `Deactivate ${route.routeName}?` : `Activate ${route.routeName}?`,
                      );
                      if (confirmed) {
                        statusMutation.mutate({ id: route.id, isActive: !route.isActive });
                      }
                    }}
                  >
                    {route.isActive ? <ToggleRight size={15} /> : <ToggleLeft size={15} />}
                    {route.isActive ? "Deactivate" : "Activate"}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {routesQuery.error ? (
          <div className="border-t border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
            Could not load routes. Check your token and API connection.
          </div>
        ) : null}
      </div>

      {/* Pagination card */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <p className="rounded-full bg-blue-100 px-3 py-1 text-center text-xs font-bold text-blue-800 sm:text-sm">
          Page {routesQuery.data?.pagination.page ?? 1} of {totalPages}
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
        <RouteFormModal
          onClose={() => setShowCreate(false)}
          onSubmit={async (payload) => {
            await createMutation.mutateAsync(payload);
          }}
        />
      ) : null}

      {editingRoute ? (
  <RouteFormModal
    route={editingRoute}
    onClose={() => setEditingRoute(null)}
    onSubmit={async (payload) => {
      await updateMutation.mutateAsync({ id: editingRoute.id, payload });
    }}
    onDelete={async (id) => {
      await deleteMutation.mutateAsync(id);
    }}
  />
) : null}
    </section>
  );
};