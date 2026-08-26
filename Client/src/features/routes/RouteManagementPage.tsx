import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Edit3, Plus, Search, ToggleLeft, ToggleRight } from "lucide-react";
import { useEffect, useState } from "react";
import { ApiClientError } from "../../api/client";
import type { TransportRoute } from "../../types/api";
import { RouteFormModal } from "./RouteFormModal";
import { routesApi, type RoutePayload } from "./routesApi";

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

  const routes = routesQuery.data?.items ?? [];
  const totalPages = routesQuery.data?.pagination.pages ?? 1;

  return (
    <section className="space-y-5">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-cargo">Routing</p>
          <h1 className="mt-1 text-2xl font-bold text-ink">Route management</h1>
          <p className="mt-2 max-w-2xl text-sm text-steel">Maintain route definitions and pickup coverage.</p>
        </div>
        <button
          className="btn-primary"
          onClick={() => {
            setPageError(null);
            setShowCreate(true);
          }}
        >
          <Plus size={17} />
          Add Route
        </button>
      </div>

      <div className="rounded-md border border-line bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-[1fr_200px]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-steel" size={17} />
            <input
              className="field pl-10"
              placeholder="Search by route name or code"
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
          <table className="w-full min-w-[1000px] text-left text-sm">
            <thead className="border-b border-line bg-mist text-xs uppercase tracking-wide text-steel">
              <tr>
                <th className="px-4 py-3">Route Code</th>
                <th className="px-4 py-3">Route Name</th>
                <th className="px-4 py-3">Drop Location</th>
                <th className="px-4 py-3">Pickup Locations</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {routesQuery.isLoading ? (
                <tr>
                  <td className="px-4 py-8 text-center text-steel" colSpan={6}>
                    Loading routes...
                  </td>
                </tr>
              ) : routes.length === 0 ? (
                <tr>
                  <td className="px-4 py-8 text-center text-steel" colSpan={6}>
                    No routes found. Add your first route to get started.
                  </td>
                </tr>
              ) : (
                routes.map((route) => (
                  <tr key={route.id} className="align-middle">
                    <td className="px-4 py-3 font-medium text-ink">{route.routeCode}</td>
                    <td className="px-4 py-3 text-steel">{route.routeName}</td>
                    <td className="px-4 py-3 text-steel">{route.dropLocation}</td>
                    <td className="px-4 py-3 text-steel">
                      <span title={route.pickupLocations.join(", ")}>
                        {route.pickupLocations.length > 0 ? route.pickupLocations.slice(0, 3).join(", ") : "-"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-1 text-xs font-semibold ${
                          route.isActive ? "bg-cargo/10 text-cargo" : "bg-red-50 text-red-700"
                        }`}
                      >
                        {route.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <button
                          className="btn-secondary px-2"
                          onClick={() => {
                            setPageError(null);
                            setEditingRoute(route);
                          }}
                          aria-label={`Edit ${route.routeName}`}
                        >
                          <Edit3 size={16} />
                        </button>
                        <button
                          className={route.isActive ? "btn-danger px-2" : "btn-secondary px-2"}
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
                          {route.isActive ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {routesQuery.error ? (
          <div className="border-t border-line bg-red-50 px-4 py-3 text-sm text-red-700">
            Could not load routes. Check your token and API connection.
          </div>
        ) : null}
      </div>

      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-steel">
          Page {routesQuery.data?.pagination.page ?? 1} of {totalPages}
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
        />
      ) : null}
    </section>
  );
};
