import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Activity, ChevronLeft, ChevronRight, Fingerprint, LoaderCircle, RotateCcw, Search, ShieldAlert, Smartphone, X } from "lucide-react";
import { apiClient } from "../../api/client";

type DeviceRow = { _id: string; accountId: string; accountSource: "taskmanager" | "transport"; employeeId?: string; deviceName?: string; browser?: string; operatingSystem?: string; deviceType?: string; status: string; registeredAt: string; lastLoginAt?: string; lastVerifiedAt?: string; account?: { name?: string; employeeId?: string; email?: string } };
type Listing = { items: DeviceRow[]; pagination: { page: number; limit: number; total: number; pages: number } };
type Stats = { total: number; active: number; revoked: number; replaced: number };

const statusBadge = (status: string) => status === "active" ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200" : status === "revoked" ? "bg-red-50 text-red-700 ring-1 ring-red-200" : "bg-slate-100 text-slate-600 ring-1 ring-slate-200";
const date = (value?: string) => value ? new Date(value).toLocaleString() : "—";

export const DeviceManagementPage = () => {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [deviceType, setDeviceType] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<DeviceRow | null>(null);
  const [history, setHistory] = useState<Record<string, unknown>[] | null>(null);
  const client = useQueryClient();
  const queryString = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), limit: "15" });
    if (search.trim()) params.set("search", search.trim());
    if (status) params.set("status", status);
    if (deviceType) params.set("deviceType", deviceType);
    return params.toString();
  }, [search, status, deviceType, page]);
  const devices = useQuery({ queryKey: ["devices", queryString], queryFn: () => apiClient<Listing>(`/devices?${queryString}`) });
  const stats = useQuery({ queryKey: ["devices", "stats"], queryFn: () => apiClient<Stats>("/devices/dashboard/stats") });
  const refresh = () => { void client.invalidateQueries({ queryKey: ["devices"] }); };

  const replace = useMutation({ mutationFn: ({ id, reason }: { id: string; reason: string }) => apiClient<{ replacementCode: string; expiresAt: string }>(`/devices/${id}/replace`, { method: "POST", body: JSON.stringify({ reason }) }), onSuccess: (result) => { refresh(); window.alert(`Replacement approved. Give this six-digit code to the account holder:\n\n${result.replacementCode}\n\nExpires ${date(result.expiresAt)} after five attempts. The old device has lost access.`); } });
  const revoke = useMutation({ mutationFn: ({ id, reason }: { id: string; reason: string }) => apiClient<void>(`/devices/${id}/revoke`, { method: "POST", body: JSON.stringify({ reason }) }), onSuccess: refresh });

  const askAction = (row: DeviceRow, action: "replace" | "revoke") => {
    const verb = action === "replace" ? "Replace this device" : "Revoke this device";
    const accountName = row.account?.name ?? row.employeeId ?? row.accountId;
    const employeeId = row.account?.employeeId || row.employeeId || row.accountId;
    const currentDevice = row.status === "replaced" ? "No active device is currently registered." : `${row.deviceName || row.deviceType || "Registered browser"} · ${row.browser || "Unknown browser"} · ${row.operatingSystem || "Unknown OS"}`;
    if (!window.confirm(`${verb}\n\n${accountName} (${employeeId})\nCurrent device: ${currentDevice}\n\n${action === "replace" ? "The previous device will lose access. A new six-digit registration code will be created." : "The account will lose device access."}`)) return;
    const reason = window.prompt("Enter a mandatory reason (at least 5 characters):")?.trim();
    if (!reason || reason.length < 5) return;
    (action === "replace" ? replace.mutate : revoke.mutate)({ id: row._id, reason });
  };

  const openHistory = async (row: DeviceRow) => {
    setSelected(row); setHistory(null);
    try { const data = await apiClient<{ items: Record<string, unknown>[] }>(`/devices/${row._id}/history`); setHistory(data.items); }
    catch { setHistory([]); }
  };

  return <div className="mx-auto max-w-7xl space-y-6 px-3 py-4 sm:px-5 sm:py-6 lg:px-8">
    {/* Header */}
    <header className="space-y-1">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">Security administration</p>
      <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Device Management</h1>
      <p className="max-w-2xl text-sm text-slate-600">Review registered employee and driver browsers, approve replacements, and revoke access.</p>
    </header>

    {/* Stats */}
    <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {([["Total registered", stats.data?.total, Fingerprint], ["Active devices", stats.data?.active, Activity], ["Revoked", stats.data?.revoked, ShieldAlert], ["Replaced", stats.data?.replaced, RotateCcw]] as const).map(([label, value, Icon]) => (
        <article key={label} className="group relative overflow-hidden rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">{label}</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600 transition group-hover:bg-blue-100">
              <Icon size={17} />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">{stats.isLoading ? "…" : value ?? 0}</p>
        </article>
      ))}
    </section>

    {/* Table section */}
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      {/* Filters */}
      <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:flex-wrap sm:items-center">
        <label className="relative min-w-48 flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="field-search h-10 w-full text-xs font-medium sm:text-sm"
            placeholder="Search employee ID or name"
          />
        </label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <select className="field w-full sm:w-44" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="revoked">Revoked</option>
            <option value="replaced">Replaced</option>
          </select>
          <select className="field w-full sm:w-44" value={deviceType} onChange={(e) => { setDeviceType(e.target.value); setPage(1); }}>
            <option value="">All device types</option>
            {["mobile", "desktop", "laptop", "tablet", "unknown"].map((value) => (
              <option key={value} value={value}>{value}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Error banner */}
      {(replace.error || revoke.error) && (
        <p role="alert" className="border-b border-red-100 bg-red-50 px-4 py-2 text-sm text-red-700">
          {(replace.error || revoke.error) instanceof Error ? (replace.error || revoke.error)?.message : "Unable to complete the device action."}
        </p>
      )}

      {/* Content states */}
      {devices.isLoading ? (
        <div className="flex items-center justify-center gap-2 p-12 text-sm text-slate-500">
          <LoaderCircle className="animate-spin" size={18} />Loading registered devices…
        </div>
      ) : devices.isError ? (
        <div className="p-12 text-center text-sm text-red-600">Unable to load devices. Refresh and try again.</div>
      ) : devices.data?.items.length ? (
        <>
          {/* Desktop table */}
          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full min-w-[1050px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  {["Employee/Driver ID", "Name", "Device", "Type", "Browser / OS", "Registered", "Last login", "Status", "Actions"].map((head) => (
                    <th key={head} className="px-4 py-3 font-semibold">{head}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {devices.data.items.map((row) => (
                  <tr key={row._id} className="transition hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-slate-700">{row.account?.employeeId || row.employeeId || row.accountId}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-800">{row.account?.name ?? "—"}</p>
                      <p className="text-xs text-slate-500">{row.accountSource === "taskmanager" ? "Employee" : "Transport account"}</p>
                    </td>
                    <td className="px-4 py-3">{row.deviceName || "Browser device"}</td>
                    <td className="px-4 py-3 capitalize">{row.deviceType || "unknown"}</td>
                    <td className="px-4 py-3">
                      <p>{row.browser || "—"}</p>
                      <p className="text-xs text-slate-500">{row.operatingSystem || "—"}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{date(row.registeredAt)}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{date(row.lastLoginAt)}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold capitalize ${statusBadge(row.status)}`}>{row.status}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button onClick={() => void openHistory(row)} className="text-xs font-semibold text-blue-700 hover:underline">Details / History</button>
                        {row.status === "replaced" ? (
                          <button onClick={() => askAction(row, "replace")} className="text-xs font-semibold text-amber-700 hover:underline">Issue new code</button>
                        ) : (
                          <button title="Replace device" onClick={() => askAction(row, "replace")} className="rounded-md p-1.5 text-amber-700 transition hover:bg-amber-50">
                            <RotateCcw size={16} />
                          </button>
                        )}
                        {row.status === "active" && (
                          <button title="Revoke device" onClick={() => askAction(row, "revoke")} className="rounded-md p-1.5 text-red-600 transition hover:bg-red-50">
                            <ShieldAlert size={16} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="divide-y divide-slate-100 lg:hidden">
            {devices.data.items.map((row) => (
              <div key={row._id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-800">{row.account?.name ?? "—"}</p>
                    <p className="text-xs text-slate-500">{row.account?.employeeId || row.employeeId || row.accountId}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{row.accountSource === "taskmanager" ? "Employee" : "Transport account"}</p>
                  </div>
                  <span className={`inline-flex shrink-0 rounded-full px-2.5 py-1 text-xs font-bold capitalize ${statusBadge(row.status)}`}>{row.status}</span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                  <div><span className="text-slate-500">Device</span><p className="font-medium text-slate-700">{row.deviceName || "Browser device"}</p></div>
                  <div><span className="text-slate-500">Type</span><p className="font-medium capitalize text-slate-700">{row.deviceType || "unknown"}</p></div>
                  <div><span className="text-slate-500">Browser</span><p className="font-medium text-slate-700">{row.browser || "—"}</p></div>
                  <div><span className="text-slate-500">OS</span><p className="font-medium text-slate-700">{row.operatingSystem || "—"}</p></div>
                  <div><span className="text-slate-500">Registered</span><p className="font-medium text-slate-700">{date(row.registeredAt)}</p></div>
                  <div><span className="text-slate-500">Last login</span><p className="font-medium text-slate-700">{date(row.lastLoginAt)}</p></div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button onClick={() => void openHistory(row)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-50">Details / History</button>
                  {row.status === "replaced" ? (
                    <button onClick={() => askAction(row, "replace")} className="rounded-lg border border-amber-200 px-3 py-1.5 text-xs font-semibold text-amber-700 transition hover:bg-amber-50">Issue new code</button>
                  ) : (
                    <button onClick={() => askAction(row, "replace")} className="rounded-lg border border-amber-200 px-3 py-1.5 text-xs font-semibold text-amber-700 transition hover:bg-amber-50">Replace</button>
                  )}
                  {row.status === "active" && (
                    <button onClick={() => askAction(row, "revoke")} className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50">Revoke</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="p-12 text-center">
          <Smartphone size={24} className="mx-auto text-slate-400" />
          <p className="mt-2 text-sm font-semibold text-slate-700">No registered devices found</p>
          <p className="mt-1 text-xs text-slate-500">Devices will appear after accounts complete secure first login.</p>
        </div>
      )}

      {/* Pagination */}
      <footer className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-xs text-slate-500 sm:flex-row">
        <span>{devices.data?.pagination.total ?? 0} registrations</span>
        <div className="flex items-center gap-2">
          <button
            className="rounded-lg p-1.5 transition hover:bg-slate-100 disabled:opacity-40"
            disabled={page <= 1}
            onClick={() => setPage((v) => v - 1)}
            aria-label="Previous page"
          >
            <ChevronLeft size={17} />
          </button>
          <span className="tabular-nums">Page {page} of {Math.max(1, devices.data?.pagination.pages ?? 1)}</span>
          <button
            className="rounded-lg p-1.5 transition hover:bg-slate-100 disabled:opacity-40"
            disabled={page >= (devices.data?.pagination.pages ?? 1)}
            onClick={() => setPage((v) => v + 1)}
            aria-label="Next page"
          >
            <ChevronRight size={17} />
          </button>
        </div>
      </footer>
    </section>

    {/* Details modal */}
    {selected && (
      <div
        className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4"
        role="presentation"
        onClick={() => setSelected(null)}
      >
        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby="device-details-title"
          onClick={(event) => event.stopPropagation()}
          className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl bg-white p-5 shadow-2xl sm:rounded-2xl sm:p-6"
        >
          <header className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 id="device-details-title" className="text-lg font-bold text-slate-900">Device details</h2>
              <p className="truncate text-sm text-slate-500">
                {selected.account?.name} · {selected.account?.employeeId || selected.employeeId || selected.accountId}
              </p>
            </div>
            <button
              onClick={() => setSelected(null)}
              aria-label="Close details"
              className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100"
            >
              <X size={18} />
            </button>
          </header>

          <div className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            {([["Device", selected.deviceName], ["Type", selected.deviceType], ["Browser", selected.browser], ["Operating system", selected.operatingSystem], ["Registered", date(selected.registeredAt)], ["Last login", date(selected.lastLoginAt)], ["Last verified", date(selected.lastVerifiedAt)], ["Status", selected.status]] as const).map(([label, value]) => (
              <div key={label} className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs text-slate-500">{label}</p>
                <p className="mt-1 font-semibold capitalize text-slate-800">{value || "—"}</p>
              </div>
            ))}
          </div>

          <h3 className="mt-5 font-bold text-slate-800">Registration history</h3>
          {history === null ? (
            <p className="py-5 text-sm text-slate-500">Loading history…</p>
          ) : history.length === 0 ? (
            <p className="py-5 text-sm text-slate-500">No history records.</p>
          ) : (
            <div className="mt-2 divide-y divide-slate-100">
              {history.map((item, i) => (
                <div key={i} className="py-3 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold capitalize">{String(item.action).replaceAll("_", " ")}</span>
                    <span className="text-xs text-slate-500">{date(String(item.createdAt ?? ""))}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{String(item.reason ?? "")}</p>
                  {item.actorName ? <p className="text-xs text-slate-500">Approved by {String(item.actorName)}</p> : null}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    )}

    {/* Action pending overlay */}
    {(replace.isPending || revoke.isPending) && (
      <div className="fixed inset-0 z-[60] flex items-center justify-center bg-white/50 backdrop-blur-sm">
        <LoaderCircle className="animate-spin text-blue-700" />
      </div>
    )}
  </div>;
};