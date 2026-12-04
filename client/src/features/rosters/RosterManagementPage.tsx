import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, Edit2, Eye, FileSpreadsheet, Plus, Search, Trash2, Upload, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { ApiClientError } from "../../api/client";
import { cabsApi } from "../cabs/cabsApi";
import { driversApi } from "../drivers/driversApi";
import { employeesApi } from "../employees/employeesApi";
import { routesApi } from "../routes/routesApi";
import { shiftsApi } from "../shifts/shiftsApi";
import type {
  Cab,
  RosterAssignment,
  Shift,
  TaskManagerEmployee,
  TransportRoute,
  WeeklyRoster,
} from "../../types/api";
import { formatDate, formatDateTime, formatRange, formatTime } from "../../utils/format";
import { RosterAssignmentFormModal } from "./RosterAssignmentFormModal";
import { RosterAssignmentEditModal } from "./RosterAssignmentEditModal";
import { RosterFormModal } from "./RosterFormModal";
import { parseRosterStatusWorkbook } from "./rosterStatusImport";
import { rosterAssignmentsApi, rostersApi, type BulkRosterAssignmentPayload, type RosterAssignmentPayload, type RosterAssignmentsQueryParams, type RosterPayload, type RosterStatusImportPayload } from "./rostersApi";

const PAGE_SIZE = 10;
const ASSIGNMENT_FETCH_LIMIT = 100;

// Helper to group assignments by date, cab, driver, route, and shift ONLY
const groupAssignments = (assignments: RosterAssignment[]) => {
  const groups = new Map<string, RosterAssignment[]>();

  assignments.forEach((assignment) => {
    // Keep the displayed group on its roster/service date, even when pickup is next calendar day.
    const dateStr = assignment.rosterDate ? new Date(assignment.rosterDate).toISOString().split("T")[0] : "unknown-date";
    
    // Create a unique key for the group
    const key = [
      dateStr,
      assignment.cab?.id || "no-cab",
      assignment.driver?.id || "no-driver",
      assignment.route?.id || "no-route",
      assignment.shift?.id || "no-shift",
    ].join("|");

    if (!groups.has(key)) {
      groups.set(key, []);
    }
    groups.get(key)!.push(assignment);
  });

  return Array.from(groups.entries()).map(([key, items]) => ({
    key,
    items,
    rosterDate: items[0].rosterDate,
    // Representative data for the collapsed row
    pickupDateTime: items[0].pickupDateTime,
    cab: items[0].cab,
    driver: items[0].driver,
    route: items[0].route,
    shift: items[0].shift,
    dropLocation: items[0].dropLocation, // Taking the drop location from the first item
    startDropDateTime: items[0].startDropDateTime,
    endDropDateTime: items[0].endDropDateTime,
  }));
};

export const RosterManagementPage = () => {
  const queryClient = useQueryClient();
  const rosterUploadInputRef = useRef<HTMLInputElement | null>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"ASSIGNED" | "CANCELLED" | "">("");
  const [driverId, setDriverId] = useState("");
  const [cabId, setCabId] = useState("");
  const [routeId, setRouteId] = useState("");
  const [shiftId, setShiftId] = useState("");
  const [rosterDate, setRosterDate] = useState("");
  const [page, setPage] = useState(1);
  const [showRosterCreate, setShowRosterCreate] = useState(false);
  const [showAssignmentCreate, setShowAssignmentCreate] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState<RosterAssignment | null>(null);
  const [pageError, setPageError] = useState<string | null>(null);
  const [uploadSummary, setUploadSummary] = useState<string | null>(null);
  const [selectedRosterId, setSelectedRosterId] = useState<string>("");
  const [drawerGroup, setDrawerGroup] = useState<ReturnType<typeof groupAssignments>[0] | null>(null);

  useEffect(() => {
    setPage(1);
  }, [search, status, driverId, cabId, routeId, shiftId, rosterDate, selectedRosterId]);

  const rostersQuery = useQuery({
    queryKey: ["rosters", { page: 1, limit: 100 }],
    queryFn: () => rostersApi.list({ page: 1, limit: 100 }),
  });

  const rosterOptions = rostersQuery.data?.items ?? [];
  const selectedRoster = useMemo(
    () => rosterOptions.find((roster) => roster.id === selectedRosterId) ?? rosterOptions[0] ?? null,
    [rosterOptions, selectedRosterId],
  );

  useEffect(() => {
    if (!selectedRosterId && rosterOptions.length > 0) {
      setSelectedRosterId(rosterOptions[0].id);
    }
  }, [rosterOptions, selectedRosterId]);

  const rosterAssignmentsQuery = useQuery({
    queryKey: [
      "roster-assignments",
      {
        rosterId: selectedRoster?.id ?? "",
        search,
        status,
        driverId,
        cabId,
        routeId,
        shiftId,
        rosterDate,
        page: 1,
        limit: ASSIGNMENT_FETCH_LIMIT,
      },
    ],
    queryFn: () =>
      rosterAssignmentsApi.list({
        rosterId: selectedRoster?.id ?? "",
        search,
        status,
        driverId,
        cabId,
        routeId,
        shiftId,
        rosterDate,
        page: 1,
        limit: ASSIGNMENT_FETCH_LIMIT,
      } as RosterAssignmentsQueryParams),
    enabled: Boolean(selectedRoster?.id),
  });

  const employeesQuery = useQuery({
    queryKey: ["roster-options", "task-manager-employees"],
    queryFn: () => employeesApi.listAllActiveTaskManagerEmployees(),
  });
  const driversQuery = useQuery({
    queryKey: ["roster-options", "drivers"],
    queryFn: () => driversApi.list({ page: 1, limit: 100, status: "active" }),
  });
  const cabsQuery = useQuery({
    queryKey: ["roster-options", "cabs"],
    queryFn: () => cabsApi.list({ page: 1, limit: 100, status: "active" }),
  });
  const routesQuery = useQuery({
    queryKey: ["roster-options", "routes"],
    queryFn: () => routesApi.list({ page: 1, limit: 100, status: "active" }),
  });
  const shiftsQuery = useQuery({
    queryKey: ["roster-options", "shifts"],
    queryFn: () => shiftsApi.list({ page: 1, limit: 100, status: "active" }),
  });

  const invalidateRosters = () => queryClient.invalidateQueries({ queryKey: ["rosters"] });
  const invalidateAssignments = () => queryClient.invalidateQueries({ queryKey: ["roster-assignments"] });

  const createRosterMutation = useMutation({
    mutationFn: (payload: RosterPayload) => rostersApi.create(payload),
    onSuccess: (result) => {
      setShowRosterCreate(false);
      setPageError(null);
      setSelectedRosterId(result.roster.id);
      void invalidateRosters();
    },
    onError: (error) => {
      setPageError(error instanceof ApiClientError ? error.message : "Unable to create roster.");
    },
  });

  const publishRosterMutation = useMutation({
    mutationFn: (id: string) => rostersApi.publish(id),
    onSuccess: () => {
      setPageError(null);
      void invalidateRosters();
      void invalidateAssignments();
    },
    onError: (error) => {
      setPageError(error instanceof ApiClientError ? error.message : "Unable to publish roster.");
    },
  });

  const importRosterStatusesMutation = useMutation({
    mutationFn: ({ rosterId, payload }: { rosterId: string; payload: RosterStatusImportPayload }) => rostersApi.importStatuses(rosterId, payload),
    onSuccess: (result) => {
      setPageError(null);
      setUploadSummary(
        `Imported ${result.updatedAssignments} status update${result.updatedAssignments === 1 ? "" : "s"} from ${result.sourceFileName || "Excel file"}${result.issues.length ? `, with ${result.issues.length} skipped row${result.issues.length === 1 ? "" : "s"}.` : "."}`,
      );
      void invalidateAssignments();
    },
    onError: (error) => {
      setUploadSummary(null);
      setPageError(error instanceof ApiClientError ? error.message : "Unable to import roster statuses.");
    },
  });

  const deleteRosterMutation = useMutation({
    mutationFn: (id: string) => rostersApi.delete(id),
    onSuccess: () => {
      setPageError(null);
      setSelectedRosterId("");
      void invalidateRosters();
      void invalidateAssignments();
    },
    onError: (error) => {
      setPageError(error instanceof ApiClientError ? error.message : "Unable to delete roster.");
    },
  });

  const createAssignmentMutation = useMutation({
    mutationFn: (payload: BulkRosterAssignmentPayload) => rosterAssignmentsApi.createBulk(payload),
    onSuccess: () => {
      setShowAssignmentCreate(false);
      setPageError(null);
      void invalidateAssignments();
    },
    onError: (error) => {
      setPageError(error instanceof ApiClientError ? error.message : "Unable to save assignment.");
    },
  });

  const updateAssignmentMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: RosterAssignmentPayload }) => rosterAssignmentsApi.update(id, payload),
    onSuccess: () => {
      setEditingAssignment(null);
      setPageError(null);
      void invalidateAssignments();
    },
    onError: (error) => {
      setPageError(error instanceof ApiClientError ? error.message : "Unable to update assignment.");
    },
  });

  const deleteAssignmentMutation = useMutation({
    mutationFn: (id: string) => rosterAssignmentsApi.delete(id),
    onSuccess: () => {
      setPageError(null);
      void invalidateAssignments();
    },
    onError: (error) => {
      setPageError(error instanceof ApiClientError ? error.message : "Unable to delete assignment.");
    },
  });

  const employeeOptions: TaskManagerEmployee[] = employeesQuery.data?.items ?? [];
  const driverOptions = driversQuery.data?.items ?? [];
  const cabOptions = cabsQuery.data?.items ?? [];
  const routeOptions = routesQuery.data?.items ?? [];
  const shiftOptions = shiftsQuery.data?.items ?? [];
  const assignments = rosterAssignmentsQuery.data?.items ?? [];
  const totalAssignments = rosterAssignmentsQuery.data?.pagination.total ?? 0;

  // Group the assignments for the main table view
  const groupedAssignments = useMemo(() => groupAssignments(assignments), [assignments]);
  const totalPages = Math.max(1, Math.ceil(groupedAssignments.length / PAGE_SIZE));
  const visibleGroups = groupedAssignments.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const pageWindowStart = Math.max(1, Math.min(page - 2, totalPages - 4));
  const visiblePages = Array.from({ length: Math.min(5, totalPages) }, (_, index) => pageWindowStart + index);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const handleRosterUploadFile = async (file: File) => {
    if (!selectedRoster) {
      setPageError("Please select a roster week first.");
      return;
    }
    setPageError(null);
    setUploadSummary(null);

    const parsed = await parseRosterStatusWorkbook(file, selectedRoster.weekStartDate);
    if (parsed.rows.length === 0) {
      setPageError("No employee ID and date columns were found in the uploaded workbook.");
      return;
    }

    const payload: RosterStatusImportPayload = {
      sourceFileName: file.name,
      rows: parsed.rows.map((row) => ({
        employeeId: row.employeeId,
        rosterDate: row.rosterDate,
        rosterStatus: row.rosterStatus,
      })),
    };

    const result = await importRosterStatusesMutation.mutateAsync({ rosterId: selectedRoster.id, payload });
    const warnings = [
      parsed.warnings.length > 0 ? `Workbook warnings: ${parsed.warnings.length}.` : "",
      result.issues.length > 0 ? `Skipped rows: ${result.issues.length}.` : "",
    ]
      .filter(Boolean)
      .join(" ");
    setUploadSummary(
      [`Imported ${result.updatedAssignments} status update${result.updatedAssignments === 1 ? "" : "s"} from ${file.name}.`, warnings]
        .filter(Boolean)
        .join(" "),
    );
    if (rosterUploadInputRef.current) {
      rosterUploadInputRef.current.value = "";
    }
  };

  const isPublished = selectedRoster?.status === "PUBLISHED";

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5 px-4 py-6 sm:space-y-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Header — gradient banner */}
      <div className="relative overflow-hidden rounded-2xl border border-blue-200/70 bg-gradient-to-br from-white via-blue-50/40 to-blue-50 px-5 py-6 shadow-sm sm:px-8 sm:py-7">
        <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-blue-200/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-10 h-40 w-40 rounded-full bg-sky-200/30 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-600/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-blue-700 ring-1 ring-inset ring-blue-600/20 sm:text-[11px]">
              Scheduling
            </span>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-blue-950 sm:text-3xl">
              Weekly roster
            </h1>
            <p className="mt-1.5 max-w-2xl text-xs font-medium leading-relaxed text-blue-800/90 sm:text-sm">
              Build a draft roster, assign employees, then publish it for driver and employee dashboards.
            </p>
          </div>
          <button
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-500/25 transition hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-500/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:w-auto sm:px-5 sm:text-sm"
            onClick={() => { setPageError(null); setShowRosterCreate(true); }}
          >
            <Plus size={17} />
            Create Roster
          </button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-6">
        {/* Sidebar roster list */}
        <div className="space-y-4 self-start rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5 lg:sticky lg:top-20">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 sm:text-base">Weekly Roster</p>
              <p className="mt-0.5 text-xs font-medium text-slate-500">Select a draft roster to manage assignments.</p>
            </div>
            <div className="shrink-0 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 p-2 text-white shadow-sm shadow-blue-500/25">
              <CalendarDays size={18} />
            </div>
          </div>
          <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1 lg:max-h-[calc(100vh-16rem)]">
            {rostersQuery.isLoading ? (
              <div className="flex items-center gap-2 rounded-lg border border-blue-100 bg-blue-50 p-3 text-sm font-medium text-slate-600">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600" />
                Loading rosters...
              </div>
            ) : rosterOptions.length === 0 ? (
              <div className="rounded-lg border border-blue-100 bg-blue-50 p-3 text-sm font-medium text-slate-600">
                No draft rosters yet.
              </div>
            ) : (
              rosterOptions.map((roster) => {
                const active = roster.id === selectedRoster?.id;
                return (
                  <button
                    key={roster.id}
                    className={`w-full rounded-lg border p-3 text-left shadow-sm transition ${
                      active
                        ? "border-blue-400 bg-blue-50 ring-1 ring-blue-200"
                        : "border-slate-200 bg-white hover:border-blue-300 hover:bg-blue-50/40"
                    }`}
                    onClick={() => {
                      setSelectedRosterId(roster.id);
                      setPage(1);
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-900">{formatRange(roster.weekStartDate, roster.weekEndDate)}</p>
                        <p
                          className={`mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ring-1 ring-inset ${
                            roster.status === "PUBLISHED"
                              ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                              : "bg-amber-50 text-amber-700 ring-amber-200"
                          }`}
                        >
                          {roster.status}
                        </p>
                      </div>
                      <ChevronRight size={16} className={active ? "shrink-0 text-blue-700" : "shrink-0 text-slate-400"} />
                    </div>
                    <div className="mt-1.5 text-[11px] font-medium text-slate-500">
                      Created {formatDateTime(roster.createdAt)}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="min-w-0 space-y-4 sm:space-y-5">
          {/* Week header + action buttons */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 sm:text-base">
                  Week: {selectedRoster ? formatRange(selectedRoster.weekStartDate, selectedRoster.weekEndDate) : "Select a roster"}
                </p>
                <p className="mt-1 text-xs font-medium uppercase tracking-wide text-slate-500">
                  Status: <span className="font-bold text-slate-700">{selectedRoster?.status ?? "-"}</span>
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  className="btn-secondary w-full justify-center px-3 py-2 text-xs font-semibold sm:w-auto sm:text-sm"
                  onClick={() => setShowAssignmentCreate(true)}
                  disabled={!selectedRoster}
                >
                  <Plus size={15} />
                  Create Assignment
                </button>
                <button
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white shadow-md shadow-blue-500/25 transition hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-500/30 disabled:opacity-60 sm:w-auto sm:text-sm"
                  onClick={() => selectedRoster && publishRosterMutation.mutate(selectedRoster.id)}
                  disabled={!selectedRoster || publishRosterMutation.isPending}
                >
                  <CheckCircle2 size={15} />
                  Publish
                </button>
                <button
                  className="btn-danger w-full justify-center px-3 py-2 text-xs font-semibold sm:w-auto sm:text-sm"
                  onClick={() => {
                    if (!selectedRoster) return;
                    const confirmed = window.confirm(`Delete this roster week (${formatRange(selectedRoster.weekStartDate, selectedRoster.weekEndDate)})? This cannot be undone.`);
                    if (confirmed) {
                      deleteRosterMutation.mutate(selectedRoster.id);
                    }
                  }}
                  disabled={!selectedRoster || deleteRosterMutation.isPending}
                  title={!selectedRoster ? "Select a roster first" : ""}
                >
                  <Trash2 size={15} />
                  Delete
                </button>
                <button
                  className="btn-secondary w-full justify-center px-3 py-2 text-xs font-semibold sm:w-auto sm:text-sm"
                  onClick={() => rosterUploadInputRef.current?.click()}
                  disabled={!selectedRoster || importRosterStatusesMutation.isPending}
                  title={!selectedRoster ? "Select a roster first" : "Upload Excel roster status"}
                >
                  <Upload size={15} />
                  Upload Roster
                </button>
                <input
                  ref={rosterUploadInputRef}
                  type="file"
                  accept=".xlsx,.xls,.xlsm,.ods"
                  className="hidden"
                  onChange={async (event) => {
                    const file = event.target.files?.[0];
                    if (!file) return;
                    try {
                      await handleRosterUploadFile(file);
                    } catch (error) {
                      setPageError(error instanceof ApiClientError ? error.message : "Unable to import roster statuses.");
                    }
                  }}
                />
              </div>
            </div>
          </div>

          {uploadSummary ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
              <div className="flex items-start gap-2">
                <FileSpreadsheet size={16} className="mt-0.5 shrink-0" />
                <p className="break-words">{uploadSummary}</p>
              </div>
            </div>
          ) : null}

          {/* Filter card */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-3">
              <p className="text-sm font-bold text-slate-900 sm:text-base">Find assignments</p>
              <p className="mt-0.5 text-xs font-medium text-slate-500">Use filters to narrow the roster list.</p>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3 md:grid-cols-3 xl:grid-cols-6">
              <div className="relative sm:col-span-2 md:col-span-3 xl:col-span-2">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  size={16}
                  aria-hidden="true"
                />
                <input
                  type="search"
                  className="field-search h-10 w-full text-xs font-medium sm:text-sm"
                  placeholder="Search employee, driver, cab..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  aria-label="Search assignments"
                />
              </div>
              <select className="field h-10 w-full border-slate-200 bg-white text-xs font-medium text-rail focus:border-blue-500 sm:text-sm" value={driverId} onChange={(event) => setDriverId(event.target.value)}>
                <option value="">All drivers</option>
                {driverOptions.map((driver) => (
                  <option key={driver.id} value={driver.id}>{driver.name}</option>
                ))}
              </select>
              <select className="field h-10 w-full border-slate-200 bg-white text-xs font-medium text-rail focus:border-blue-500 sm:text-sm" value={cabId} onChange={(event) => setCabId(event.target.value)}>
                <option value="">All cabs</option>
                {cabOptions.map((cab) => (
                  <option key={cab.id} value={cab.id}>{cab.cabNumber}</option>
                ))}
              </select>
              <select className="field h-10 w-full border-slate-200 bg-white text-xs font-medium text-rail focus:border-blue-500 sm:text-sm" value={routeId} onChange={(event) => setRouteId(event.target.value)}>
                <option value="">All routes</option>
                {routeOptions.map((route) => (
                  <option key={route.id} value={route.id}>{route.routeCode}</option>
                ))}
              </select>
              <select className="field h-10 w-full border-slate-200 bg-white text-xs font-medium text-rail focus:border-blue-500 sm:text-sm" value={shiftId} onChange={(event) => setShiftId(event.target.value)}>
                <option value="">All shifts</option>
                {shiftOptions.map((shift) => (
                  <option key={shift.id} value={shift.id}>{shift.shiftCode}</option>
                ))}
              </select>
              <input
                className="field h-10 w-full border-slate-200 bg-white text-xs font-medium text-rail focus:border-blue-500 sm:text-sm"
                type="date"
                value={rosterDate}
                onChange={(event) => setRosterDate(event.target.value)}
              />
              <select className="field h-10 w-full border-slate-200 bg-white text-xs font-medium text-rail focus:border-blue-500 sm:text-sm" value={status} onChange={(event) => setStatus(event.target.value as typeof status)}>
                <option value="">All statuses</option>
                <option value="ASSIGNED">Assigned</option>
                <option value="CANCELLED">Cancelled</option>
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
                    <th className="px-3 py-3 sm:px-4">Date</th>
                    <th className="px-3 py-3 sm:px-4">Driver & Cab</th>
                    <th className="px-3 py-3 sm:px-4">Route & Shift</th>
                    <th className="px-3 py-3 sm:px-4">Drop Location</th>
                    <th className="px-3 py-3 sm:px-4">Timing</th>
                    <th className="px-3 py-3 sm:px-4">Employees</th>
                    <th className="px-3 py-3 text-right sm:px-4">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rosterAssignmentsQuery.isLoading ? (
                    <tr>
                      <td className="px-4 py-10 text-center text-sm text-slate-500" colSpan={7}>
                        <span className="inline-flex items-center gap-2">
                          <span className="h-4 w-4 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600" />
                          Loading assignments...
                        </span>
                      </td>
                    </tr>
                  ) : groupedAssignments.length === 0 ? (
                    <tr>
                      <td className="px-4 py-10 text-center text-sm text-slate-500" colSpan={7}>
                        No assignments for this roster yet.
                      </td>
                    </tr>
                  ) : (
                    visibleGroups.map((group) => (
                      <tr key={group.key} className="transition-colors hover:bg-blue-50/50">
                        <td className="px-3 py-3 sm:px-4">
                          <p className="font-semibold text-slate-900">{formatDate(group.rosterDate)}</p>
                        </td>
                        <td className="px-3 py-3 sm:px-4">
                          <p className="font-semibold text-slate-900">{group.driver?.name ?? "-"}</p>
                          <p className="text-[10px] font-medium text-slate-500 sm:text-[11px]">{group.cab?.cabNumber ?? "-"}</p>
                        </td>
                        <td className="px-3 py-3 sm:px-4">
                          <p className="font-semibold text-slate-900">{group.route?.routeCode ?? "-"}</p>
                          <p className="text-[10px] font-medium text-slate-500 sm:text-[11px]">{group.shift?.shiftCode ?? "-"}</p>
                          <p className="text-[10px] text-slate-400 sm:text-[11px]">
                            {group.shift ? `${formatTime(group.shift.startTime)} - ${formatTime(group.shift.endTime)}` : "-"}
                          </p>
                        </td>
                        <td className="px-3 py-3 text-slate-500 sm:px-4">
                          <div className="break-words font-semibold text-slate-700">{group.dropLocation || "-"}</div>
                        </td>
                        <td className="px-3 py-3 text-slate-500 sm:px-4">
                          <div><span className="font-semibold text-slate-700">Pickup:</span> {formatDateTime(group.pickupDateTime)}</div>
                          <div><span className="font-semibold text-slate-700">Drop:</span> {formatDateTime(group.startDropDateTime || "")}</div>
                          <div><span className="font-semibold text-slate-700">End:</span> {formatDateTime(group.endDropDateTime || "")}</div>
                        </td>
                        <td className="px-3 py-3 sm:px-4">
                          <span className="inline-flex items-center rounded-full bg-blue-100 px-2.5 py-1 text-[10px] font-bold text-blue-800 ring-1 ring-inset ring-blue-300 sm:text-xs">
                            {group.items.length} {group.items.length === 1 ? "Employee" : "Employees"}
                          </span>
                        </td>
                        <td className="px-3 py-3 sm:px-4">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              className="btn-secondary px-2 py-1.5"
                              onClick={() => setDrawerGroup(group)}
                              aria-label="View details"
                              title="View assigned employees"
                            >
                              <Eye size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Mobile cards (Grouped) */}
            <div className="space-y-3 p-4 md:hidden">
              {rosterAssignmentsQuery.isLoading ? (
                <div className="flex items-center gap-2 rounded-lg border border-blue-100 bg-blue-50 p-4 text-sm font-medium text-slate-600">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600" />
                  Loading assignments...
                </div>
              ) : groupedAssignments.length === 0 ? (
                <div className="rounded-lg border border-blue-100 bg-blue-50 p-4 text-sm font-medium text-slate-600">
                  No assignments for this roster yet.
                </div>
              ) : (
                visibleGroups.map((group) => (
                  <div
                    key={group.key}
                    className="relative overflow-hidden rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all duration-300 hover:border-blue-300 hover:shadow-md"
                  >
                    <div className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-blue-500 to-blue-600" />
                    <div className="pl-2">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="break-words text-sm font-bold text-slate-900">{formatDate(group.rosterDate)}</p>
                          <p className="mt-0.5 text-[11px] font-medium text-slate-500">{group.driver?.name} • {group.cab?.cabNumber}</p>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-blue-100 px-2.5 py-1 text-[10px] font-bold text-blue-800 ring-1 ring-inset ring-blue-300">
                          {group.items.length} Emp
                        </span>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-[11px]">
                        <div>
                          <p className="text-[9px] font-bold uppercase tracking-wide text-slate-400">Route</p>
                          <p className="font-semibold text-slate-700">{group.route?.routeCode ?? "-"}</p>
                        </div>
                        <div>
                          <p className="text-[9px] font-bold uppercase tracking-wide text-slate-400">Shift</p>
                          <p className="font-semibold text-slate-700">{group.shift?.shiftCode ?? "-"}</p>
                          <p className="text-[10px] text-slate-400">
                            {group.shift ? `${formatTime(group.shift.startTime)} - ${formatTime(group.shift.endTime)}` : "-"}
                          </p>
                        </div>
                        <div className="col-span-2">
                          <p className="text-[9px] font-bold uppercase tracking-wide text-slate-400">Drop Location</p>
                          <p className="font-semibold text-slate-700 break-words">{group.dropLocation || "-"}</p>
                        </div>
                        <div className="col-span-2">
                          <p className="text-[9px] font-bold uppercase tracking-wide text-slate-400">Timing</p>
                          <p className="font-semibold text-slate-700 break-words">Pickup: {formatDateTime(group.pickupDateTime)}</p>
                          <p className="font-semibold text-slate-700 break-words">Drop: {formatDateTime(group.startDropDateTime || "")}</p>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          className="btn-secondary w-full justify-center px-3 py-2 text-xs font-bold"
                          onClick={() => setDrawerGroup(group)}
                        >
                          <Eye size={14} />
                          View Employees
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {rosterAssignmentsQuery.error ? (
              <div className="border-t border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
                Could not load assignments. Check your token and API connection.
              </div>
            ) : null}
          </div>

          {/* Pagination card */}
          <div className="flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-3 shadow-sm sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <p className="text-xs font-medium text-slate-500 sm:text-sm">
              Showing {groupedAssignments.length ? (page - 1) * PAGE_SIZE + 1 : 0}-{Math.min(page * PAGE_SIZE, groupedAssignments.length)} of {groupedAssignments.length} bundles ({totalAssignments} assignments)
            </p>
            <div className="flex flex-wrap items-center gap-1">
              <button className="btn-secondary h-8 px-2" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1} aria-label="Previous page">
                <ChevronLeft size={15} />
              </button>
              {visiblePages.map((pageNumber) => (
                <button
                  key={pageNumber}
                  className={
                    pageNumber === page
                      ? "h-8 min-w-8 rounded-md bg-blue-600 px-2 text-xs font-bold text-white shadow-sm shadow-blue-500/30"
                      : "btn-secondary h-8 min-w-8 px-2 text-xs"
                  }
                  onClick={() => setPage(pageNumber)}
                  aria-current={pageNumber === page ? "page" : undefined}
                >
                  {pageNumber}
                </button>
              ))}
              <button className="btn-secondary h-8 px-2" onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={page >= totalPages} aria-label="Next page">
                <ChevronRight size={15} />
              </button>
              <span className="ml-1 text-[10px] text-slate-500 sm:text-xs">of {totalPages} pages</span>
            </div>
          </div>
        </div>
      </div>

      {/* Side Pane (Drawer) for Group Details */}
      {drawerGroup && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop */}
          <div 
            className="absolute inset-0 bg-slate-900/20 backdrop-blur-sm transition-opacity" 
            onClick={() => setDrawerGroup(null)}
            aria-hidden="true"
          />
          
          {/* Panel */}
          <div className="relative flex h-full w-full max-w-md flex-col bg-white shadow-2xl transition-transform duration-300 ease-in-out">
            {/* Header */}
            <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Group Details</h2>
                <p className="text-xs text-slate-500">
                  {formatDate(drawerGroup.rosterDate)} • {drawerGroup.route?.routeCode} • {drawerGroup.cab?.cabNumber}
                </p>
              </div>
              <button
                onClick={() => setDrawerGroup(null)}
                className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
                aria-label="Close panel"
              >
                <X size={20} />
              </button>
            </div>

            {/* List of Employees */}
            <div className="flex-1 overflow-y-auto p-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500">
                  <span>Assigned Employees</span>
                  <span>{drawerGroup.items.length} Total</span>
                </div>
                
                {drawerGroup.items.map((assignment) => (
                  <div key={assignment.id} className="rounded-lg border border-slate-200 bg-slate-50/50 p-3 shadow-sm transition hover:border-blue-300">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-bold text-slate-900">{assignment.employee?.name ?? "Unknown Employee"}</p>
                        <p className="text-[11px] font-medium text-slate-500">{assignment.employee?.employeeId ?? "-"}</p>
                      </div>
                      <span
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold ring-1 ring-inset ${
                          assignment.status === "ASSIGNED"
                            ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                            : "bg-red-50 text-red-700 ring-red-200"
                        }`}
                      >
                        {assignment.status}
                      </span>
                    </div>
                    
                    <div className="mt-2 grid grid-cols-2 gap-2 text-[11px] text-slate-600">
                      <div>
                        <span className="font-semibold block text-slate-400 text-[9px] uppercase">Pickup Location</span>
                        {assignment.pickupLocation}
                      </div>
                      <div>
                        <span className="font-semibold block text-slate-400 text-[9px] uppercase">Drop Location</span>
                        {assignment.dropLocation}
                      </div>
                      <div>
                        <span className="font-semibold block text-slate-400 text-[9px] uppercase">Pickup Time</span>
                        {formatDateTime(assignment.pickupDateTime)}
                      </div>
                      <div>
                        <span className="font-semibold block text-slate-400 text-[9px] uppercase">Drop Time</span>
                        {formatDateTime(assignment.dropDateTime)}
                      </div>
                      <div className="col-span-2">
                        <span className="font-semibold block text-slate-400 text-[9px] uppercase">Roster Status</span>
                        <span className="inline-flex items-center rounded bg-blue-100 px-2 py-0.5 text-blue-800 font-medium text-[10px] mt-0.5">
                          {assignment.rosterStatusImported ? assignment.rosterStatus ?? "-" : "Not Imported"}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-end gap-2">
                      <button
                        className="btn-secondary px-2 py-1 text-[10px] font-semibold"
                        onClick={() => {
                          setDrawerGroup(null);
                          setPageError(null);
                          setEditingAssignment(assignment);
                        }}
                        disabled={isPublished && assignment.status === "CANCELLED"}
                      >
                        <Edit2 size={12} /> Edit
                      </button>
                      <button
                        className="btn-danger px-2 py-1 text-[10px] font-semibold"
                        onClick={() => {
                          const confirmed = window.confirm(`Delete this employee assignment?${isPublished ? " (This will also affect the published roster)" : ""}`);
                          if (confirmed) {
                            deleteAssignmentMutation.mutate(assignment.id);
                          }
                        }}
                        disabled={deleteAssignmentMutation.isPending || (isPublished && assignment.status === "CANCELLED")}
                      >
                        <Trash2 size={12} /> Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            
            {/* Footer */}
            <div className="border-t border-slate-200 p-4 bg-slate-50">
              <button 
                className="btn-secondary w-full justify-center py-2 text-sm font-semibold"
                onClick={() => setDrawerGroup(null)}
              >
                Close Panel
              </button>
            </div>
          </div>
        </div>
      )}

      {showRosterCreate ? (
        <RosterFormModal
          onClose={() => setShowRosterCreate(false)}
          onSubmit={async (payload) => {
            await createRosterMutation.mutateAsync(payload);
          }}
        />
      ) : null}

      {showAssignmentCreate && selectedRoster ? (
        <RosterAssignmentFormModal
          roster={selectedRoster}
          employees={employeeOptions}
          drivers={driverOptions}
          cabs={cabOptions}
          routes={routeOptions}
          shifts={shiftOptions}
          onClose={() => setShowAssignmentCreate(false)}
          onSubmit={async (payload) => {
            await createAssignmentMutation.mutateAsync(payload);
          }}
        />
      ) : null}

      {editingAssignment ? (
        <RosterAssignmentEditModal
          assignment={editingAssignment}
          employees={employeeOptions}
          drivers={driverOptions}
          cabs={cabOptions}
          routes={routeOptions}
          shifts={shiftOptions}
          onClose={() => setEditingAssignment(null)}
          onSubmit={async (payload) => {
            await updateAssignmentMutation.mutateAsync({ id: editingAssignment.id, payload });
          }}
        />
      ) : null}
    </section>
  );
};
