// import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
// import { CalendarDays, CheckCircle2, ChevronRight, Edit2, FileSpreadsheet, Plus, Search, Trash2, Upload } from "lucide-react";
// import { useEffect, useMemo, useRef, useState } from "react";
// import { ApiClientError } from "../../api/client";
// import { cabsApi } from "../cabs/cabsApi";
// import { driversApi } from "../drivers/driversApi";
// import { employeesApi } from "../employees/employeesApi";
// import { routesApi } from "../routes/routesApi";
// import { shiftsApi } from "../shifts/shiftsApi";
// import type { Cab, Employee, RosterAssignment, Shift, TransportRoute, WeeklyRoster } from "../../types/api";
// import { formatDate, formatDateTime, formatRange, formatTime } from "../../utils/format";
// import { RosterAssignmentFormModal } from "./RosterAssignmentFormModal";
// import { RosterAssignmentEditModal } from "./RosterAssignmentEditModal";
// import { RosterFormModal } from "./RosterFormModal";
// import { parseRosterStatusWorkbook } from "./rosterStatusImport";
// import { rosterAssignmentsApi, rostersApi, type BulkRosterAssignmentPayload, type RosterAssignmentPayload, type RosterAssignmentsQueryParams, type RosterPayload, type RosterStatusImportPayload } from "./rostersApi";

// const PAGE_SIZE = 10;

// export const RosterManagementPage = () => {
//   const queryClient = useQueryClient();
//   const rosterUploadInputRef = useRef<HTMLInputElement | null>(null);
//   const [search, setSearch] = useState("");
//   const [status, setStatus] = useState<"ASSIGNED" | "CANCELLED" | "">("");
//   const [driverId, setDriverId] = useState("");
//   const [cabId, setCabId] = useState("");
//   const [routeId, setRouteId] = useState("");
//   const [shiftId, setShiftId] = useState("");
//   const [rosterDate, setRosterDate] = useState("");
//   const [page, setPage] = useState(1);
//   const [showRosterCreate, setShowRosterCreate] = useState(false);
//   const [showAssignmentCreate, setShowAssignmentCreate] = useState(false);
//   const [editingAssignment, setEditingAssignment] = useState<RosterAssignment | null>(null);
//   const [pageError, setPageError] = useState<string | null>(null);
//   const [uploadSummary, setUploadSummary] = useState<string | null>(null);
//   const [selectedRosterId, setSelectedRosterId] = useState<string>("");

//   useEffect(() => {
//     setPage(1);
//   }, [search, status, driverId, cabId, routeId, shiftId, rosterDate]);

//   const rostersQuery = useQuery({
//     queryKey: ["rosters", { page, limit: PAGE_SIZE }],
//     queryFn: () => rostersApi.list({ page, limit: PAGE_SIZE }),
//   });

//   const rosterOptions = rostersQuery.data?.items ?? [];
//   const selectedRoster = useMemo(
//     () => rosterOptions.find((roster) => roster.id === selectedRosterId) ?? rosterOptions[0] ?? null,
//     [rosterOptions, selectedRosterId],
//   );

//   useEffect(() => {
//     if (!selectedRosterId && rosterOptions.length > 0) {
//       setSelectedRosterId(rosterOptions[0].id);
//     }
//   }, [rosterOptions, selectedRosterId]);

//   const rosterAssignmentsQuery = useQuery({
//     queryKey: [
//       "roster-assignments",
//       {
//         rosterId: selectedRoster?.id ?? "",
//         search,
//         status,
//         driverId,
//         cabId,
//         routeId,
//         shiftId,
//         rosterDate,
//         page,
//         limit: PAGE_SIZE,
//       },
//     ],
//     queryFn: () =>
//       rosterAssignmentsApi.list({
//         rosterId: selectedRoster?.id ?? "",
//         search,
//         status,
//         driverId,
//         cabId,
//         routeId,
//         shiftId,
//         rosterDate,
//         page,
//         limit: PAGE_SIZE,
//       } as RosterAssignmentsQueryParams),
//     enabled: Boolean(selectedRoster?.id),
//   });

//   const employeesQuery = useQuery({
//     queryKey: ["roster-options", "employees"],
//     queryFn: () => employeesApi.list({ page: 1, limit: 100, status: "active" }),
//   });
//   const driversQuery = useQuery({
//     queryKey: ["roster-options", "drivers"],
//     queryFn: () => driversApi.list({ page: 1, limit: 100, status: "active" }),
//   });
//   const cabsQuery = useQuery({
//     queryKey: ["roster-options", "cabs"],
//     queryFn: () => cabsApi.list({ page: 1, limit: 100, status: "active" }),
//   });
//   const routesQuery = useQuery({
//     queryKey: ["roster-options", "routes"],
//     queryFn: () => routesApi.list({ page: 1, limit: 100, status: "active" }),
//   });
//   const shiftsQuery = useQuery({
//     queryKey: ["roster-options", "shifts"],
//     queryFn: () => shiftsApi.list({ page: 1, limit: 100, status: "active" }),
//   });

//   const invalidateRosters = () => queryClient.invalidateQueries({ queryKey: ["rosters"] });
//   const invalidateAssignments = () => queryClient.invalidateQueries({ queryKey: ["roster-assignments"] });

//   const createRosterMutation = useMutation({
//     mutationFn: (payload: RosterPayload) => rostersApi.create(payload),
//     onSuccess: (result) => {
//       setShowRosterCreate(false);
//       setPageError(null);
//       setSelectedRosterId(result.roster.id);
//       void invalidateRosters();
//     },
//     onError: (error) => {
//       setPageError(error instanceof ApiClientError ? error.message : "Unable to create roster.");
//     },
//   });

//   const publishRosterMutation = useMutation({
//     mutationFn: (id: string) => rostersApi.publish(id),
//     onSuccess: () => {
//       setPageError(null);
//       void invalidateRosters();
//       void invalidateAssignments();
//     },
//     onError: (error) => {
//       setPageError(error instanceof ApiClientError ? error.message : "Unable to publish roster.");
//     },
//   });

//   const importRosterStatusesMutation = useMutation({
//     mutationFn: ({ rosterId, payload }: { rosterId: string; payload: RosterStatusImportPayload }) => rostersApi.importStatuses(rosterId, payload),
//     onSuccess: (result) => {
//       setPageError(null);
//       setUploadSummary(
//         `Imported ${result.updatedAssignments} status update${result.updatedAssignments === 1 ? "" : "s"} from ${result.sourceFileName || "Excel file"}${result.issues.length ? `, with ${result.issues.length} skipped row${result.issues.length === 1 ? "" : "s"}.` : "."}`,
//       );
//       void invalidateAssignments();
//     },
//     onError: (error) => {
//       setUploadSummary(null);
//       setPageError(error instanceof ApiClientError ? error.message : "Unable to import roster statuses.");
//     },
//   });

//   const deleteRosterMutation = useMutation({
//     mutationFn: (id: string) => rostersApi.delete(id),
//     onSuccess: () => {
//       setPageError(null);
//       setSelectedRosterId("");
//       void invalidateRosters();
//       void invalidateAssignments();
//     },
//     onError: (error) => {
//       setPageError(error instanceof ApiClientError ? error.message : "Unable to delete roster.");
//     },
//   });

//   const createAssignmentMutation = useMutation({
//     mutationFn: (payload: BulkRosterAssignmentPayload) => rosterAssignmentsApi.createBulk(payload),
//     onSuccess: () => {
//       setShowAssignmentCreate(false);
//       setPageError(null);
//       void invalidateAssignments();
//     },
//     onError: (error) => {
//       setPageError(error instanceof ApiClientError ? error.message : "Unable to save assignment.");
//     },
//   });

//   const updateAssignmentMutation = useMutation({
//     mutationFn: ({ id, payload }: { id: string; payload: RosterAssignmentPayload }) => rosterAssignmentsApi.update(id, payload),
//     onSuccess: () => {
//       setEditingAssignment(null);
//       setPageError(null);
//       void invalidateAssignments();
//     },
//     onError: (error) => {
//       setPageError(error instanceof ApiClientError ? error.message : "Unable to update assignment.");
//     },
//   });

//   const deleteAssignmentMutation = useMutation({
//     mutationFn: (id: string) => rosterAssignmentsApi.delete(id),
//     onSuccess: () => {
//       setPageError(null);
//       void invalidateAssignments();
//     },
//     onError: (error) => {
//       setPageError(error instanceof ApiClientError ? error.message : "Unable to delete assignment.");
//     },
//   });

//   const employeeOptions = employeesQuery.data?.items ?? [];
//   const driverOptions = driversQuery.data?.items ?? [];
//   const cabOptions = cabsQuery.data?.items ?? [];
//   const routeOptions = routesQuery.data?.items ?? [];
//   const shiftOptions = shiftsQuery.data?.items ?? [];
//   const assignments = rosterAssignmentsQuery.data?.items ?? [];
//   const totalPages = rosterAssignmentsQuery.data?.pagination.pages ?? 1;

//   const handleRosterUploadFile = async (file: File) => {
//     if (!selectedRoster) {
//       setPageError("Please select a roster week first.");
//       return;
//     }
//     setPageError(null);
//     setUploadSummary(null);

//     const parsed = await parseRosterStatusWorkbook(file, selectedRoster.weekStartDate);
//     if (parsed.rows.length === 0) {
//       setPageError("No employee ID and date columns were found in the uploaded workbook.");
//       return;
//     }

//     const payload: RosterStatusImportPayload = {
//       sourceFileName: file.name,
//       rows: parsed.rows.map((row) => ({
//         employeeId: row.employeeId,
//         rosterDate: row.rosterDate,
//         rosterStatus: row.rosterStatus,
//       })),
//     };

//     const result = await importRosterStatusesMutation.mutateAsync({ rosterId: selectedRoster.id, payload });
//     const warnings = [
//       parsed.warnings.length > 0 ? `Workbook warnings: ${parsed.warnings.length}.` : "",
//       result.issues.length > 0 ? `Skipped rows: ${result.issues.length}.` : "",
//     ]
//       .filter(Boolean)
//       .join(" ");
//     setUploadSummary(
//       [`Imported ${result.updatedAssignments} status update${result.updatedAssignments === 1 ? "" : "s"} from ${file.name}.`, warnings]
//         .filter(Boolean)
//         .join(" "),
//     );
//     if (rosterUploadInputRef.current) {
//       rosterUploadInputRef.current.value = "";
//     }
//   };

//   const isPublished = selectedRoster?.status === "PUBLISHED";

//   return (
//     <section className="space-y-6">
//       <div className="relative overflow-hidden rounded-xl bg-cargo px-6 py-7 text-white shadow-panel">
//         <div className="absolute -right-12 -top-16 h-48 w-48 rounded-full bg-white/10" />
//         <div className="absolute -bottom-20 right-28 h-40 w-40 rounded-full border-[22px] border-white/10" />
//         <div className="relative flex flex-col justify-between gap-5 md:flex-row md:items-end">
//           <div>
//           <p className="text-sm font-bold uppercase tracking-[0.18em] text-white/75">Scheduling</p>
//           <h1 className="mt-2 text-3xl font-bold">Weekly roster</h1>
//           <p className="mt-2 max-w-2xl text-base font-bold leading-6 text-white/80">Build a draft roster, assign employees, then publish it for driver and employee dashboards.</p>
//           </div>
//           <button className="inline-flex items-center gap-2 rounded-md bg-white px-4 py-2.5 text-sm font-bold text-cargo shadow-sm transition hover:bg-mist" onClick={() => { setPageError(null); setShowRosterCreate(true); }}>
//             <Plus size={17} />
//             Create Roster
//           </button>
//         </div>
//       </div>

//       <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
//         <div className="space-y-5 self-start rounded-xl border border-cargo/15 bg-white p-4 shadow-sm lg:sticky lg:top-20">
//           <div className="flex items-center justify-between border-b border-line pb-4">
//             <div>
//               <p className="text-base font-bold text-ink">Weekly Roster</p>
//               <p className="text-sm font-bold text-steel">Select a draft roster to manage assignments.</p>
//             </div>
//             <div className="rounded-lg bg-cargo/10 p-2 text-cargo">
//               <CalendarDays size={18} />
//             </div>
//           </div>
//           <div className="space-y-2.5">
//             {rostersQuery.isLoading ? (
//               <div className="rounded-lg border border-line bg-mist p-4 text-sm font-bold text-steel">Loading rosters...</div>
//             ) : rosterOptions.length === 0 ? (
//               <div className="rounded-lg border border-line bg-mist p-4 text-sm font-bold text-steel">No draft rosters yet.</div>
//             ) : (
//               rosterOptions.map((roster) => {
//                 const active = roster.id === selectedRoster?.id;
//                 return (
//                   <button
//                     key={roster.id}
//                     className={`w-full rounded-lg border p-3.5 text-left shadow-sm transition ${
//                       active ? "border-cargo bg-cargo/5 shadow-cargo/10" : "border-line bg-white hover:border-cargo/30 hover:bg-mist"
//                     }`}
//                     onClick={() => setSelectedRosterId(roster.id)}
//                   >
//                     <div className="flex items-center justify-between gap-2">
//                       <div>
//                         <p className="text-sm font-bold text-ink">{formatRange(roster.weekStartDate, roster.weekEndDate)}</p>
//                         <p className="text-sm font-bold text-steel">{roster.status}</p>
//                       </div>
//                       <ChevronRight size={16} className={active ? "text-cargo" : "text-steel"} />
//                     </div>
//                     <div className="mt-2 text-sm font-bold text-steel">
//                       Created {formatDateTime(roster.createdAt)}
//                     </div>
//                   </button>
//                 );
//               })
//             )}
//           </div>
//         </div>

//         <div className="space-y-5">
//           <div className="rounded-xl border border-cargo/15 bg-white p-4 shadow-sm sm:p-5">
//             <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
//               <div>
//                 <p className="text-base font-bold text-ink">
//                   Week: {selectedRoster ? formatRange(selectedRoster.weekStartDate, selectedRoster.weekEndDate) : "Select a roster"}
//                 </p>
//                 <p className="mt-1 text-sm font-bold uppercase tracking-wide text-steel">Status: {selectedRoster?.status ?? "-"}</p>
//               </div>
//               <div className="flex flex-wrap gap-2">
//                 <button
//                   className="btn-secondary font-bold"
//                   onClick={() => setShowAssignmentCreate(true)}
//                   disabled={!selectedRoster}
//                 >
//                   <Plus size={16} />
//                   Create Assignment
//                 </button>
//                 <button
//                   className="btn-primary font-bold"
//                   onClick={() => selectedRoster && publishRosterMutation.mutate(selectedRoster.id)}
//                   disabled={!selectedRoster || publishRosterMutation.isPending}
//                 >
//                   <CheckCircle2 size={16} />
//                   Publish
//                 </button>
//                 <button
//                   className="btn-danger font-bold"
//                   onClick={() => {
//                     if (!selectedRoster) return;
//                     const confirmed = window.confirm(`Delete this roster week (${formatRange(selectedRoster.weekStartDate, selectedRoster.weekEndDate)})? This cannot be undone.`);
//                     if (confirmed) {
//                       deleteRosterMutation.mutate(selectedRoster.id);
//                     }
//                   }}
//                   disabled={!selectedRoster || deleteRosterMutation.isPending}
//                   title={!selectedRoster ? "Select a roster first" : ""}
//                 >
//                   <Trash2 size={16} />
//                   Delete
//                   </button>
//                 <button
//                   className="btn-secondary font-bold"
//                   onClick={() => rosterUploadInputRef.current?.click()}
//                   disabled={!selectedRoster || importRosterStatusesMutation.isPending}
//                   title={!selectedRoster ? "Select a roster first" : "Upload Excel roster status"}
//                 >
//                   <Upload size={16} />
//                   Upload Roster
//                 </button>
//                 <input
//                   ref={rosterUploadInputRef}
//                   type="file"
//                   accept=".xlsx,.xls,.xlsm,.ods"
//                   className="hidden"
//                   onChange={async (event) => {
//                     const file = event.target.files?.[0];
//                     if (!file) return;
//                     try {
//                       await handleRosterUploadFile(file);
//                     } catch (error) {
//                       setPageError(error instanceof ApiClientError ? error.message : "Unable to import roster statuses.");
//                     }
//                   }}
//                 />
//               </div>
//             </div>
//           </div>

//           {uploadSummary ? (
//             <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-800">
//               <div className="flex items-start gap-2">
//                 <FileSpreadsheet size={16} className="mt-0.5 shrink-0" />
//                 <p>{uploadSummary}</p>
//               </div>
//             </div>
//           ) : null}

//           <div className="rounded-xl border border-cargo/15 bg-white p-4 shadow-sm sm:p-5">
//             <div className="mb-4 flex items-center justify-between gap-3">
//               <div>
//                 <p className="text-base font-bold text-ink">Find assignments</p>
//                 <p className="mt-1 text-sm font-bold text-steel">Use filters to narrow the roster list.</p>
//               </div>
//             </div>
//             <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
//               <div className="relative xl:col-span-2">
//                 <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-cargo" size={17} />
//                 <input className="field border-cargo/20 bg-mist pl-10 focus:border-cargo text-base font-bold" placeholder="Search employee, driver, cab..." value={search} onChange={(event) => setSearch(event.target.value)} />
//               </div>
//               <select className="field font-bold text-base" value={driverId} onChange={(event) => setDriverId(event.target.value)}>
//                 <option value="">All drivers</option>
//                 {driverOptions.map((driver) => (
//                   <option key={driver.id} value={driver.id}>
//                     {driver.name}
//                   </option>
//                 ))}
//               </select>
//               <select className="field font-bold text-base" value={cabId} onChange={(event) => setCabId(event.target.value)}>
//                 <option value="">All cabs</option>
//                 {cabOptions.map((cab) => (
//                   <option key={cab.id} value={cab.id}>
//                     {cab.cabNumber}
//                   </option>
//                 ))}
//               </select>
//               <select className="field font-bold text-base" value={routeId} onChange={(event) => setRouteId(event.target.value)}>
//                 <option value="">All routes</option>
//                 {routeOptions.map((route) => (
//                   <option key={route.id} value={route.id}>
//                     {route.routeCode}
//                   </option>
//                 ))}
//               </select>
//               <select className="field font-bold text-base" value={shiftId} onChange={(event) => setShiftId(event.target.value)}>
//                 <option value="">All shifts</option>
//                 {shiftOptions.map((shift) => (
//                   <option key={shift.id} value={shift.id}>
//                     {shift.shiftCode}
//                   </option>
//                 ))}
//               </select>
//               <input className="field font-bold text-base" type="date" value={rosterDate} onChange={(event) => setRosterDate(event.target.value)} />
//               <select className="field font-bold text-base" value={status} onChange={(event) => setStatus(event.target.value as typeof status)}>
//                 <option value="">All statuses</option>
//                 <option value="ASSIGNED">Assigned</option>
//                 <option value="CANCELLED">Cancelled</option>
//               </select>
//             </div>
//           </div>

//           {pageError ? <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">{pageError}</div> : null}

//           <div className="overflow-hidden rounded-xl border border-cargo/15 bg-white shadow-sm">
//             <div className="overflow-x-auto">
//               <table className="w-full min-w-[1200px] text-left text-base font-bold">
//                 <thead className="border-b border-cargo/15 bg-cargo/10 text-sm uppercase tracking-wide text-cargo font-bold">
//                   <tr>
//                     <th className="px-4 py-3 font-bold">Employee</th>
//                     <th className="px-4 py-3 font-bold">Driver</th>
//                     <th className="px-4 py-3 font-bold">Cab</th>
//                     <th className="px-4 py-3 font-bold">Route</th>
//                     <th className="px-4 py-3 font-bold">Shift</th>
//                     <th className="px-4 py-3 font-bold">Pickup</th>
//                     <th className="px-4 py-3 font-bold">Drop</th>
//                     <th className="px-4 py-3 font-bold">Roster Status</th>
//                     <th className="px-4 py-3 font-bold">Status</th>
//                     <th className="px-4 py-3 font-bold">Actions</th>
//                   </tr>
//                 </thead>
//                 <tbody className="divide-y divide-line">
//                   {rosterAssignmentsQuery.isLoading ? (
//                     <tr>
//                       <td className="px-4 py-8 text-center text-steel" colSpan={10}>
//                         Loading assignments...
//                       </td>
//                     </tr>
//                   ) : assignments.length === 0 ? (
//                     <tr>
//                       <td className="px-4 py-8 text-center text-steel" colSpan={10}>
//                         No assignments for this roster yet.
//                       </td>
//                     </tr>
//                   ) : (
//                     assignments.map((assignment) => (
//                       <tr key={assignment.id} className="transition hover:bg-mist/60">
//                         <td className="px-4 py-3">
//                           <p className="font-bold text-ink text-base">{assignment.employee?.name ?? "-"}</p>
//                           <p className="text-sm font-bold text-steel">{assignment.employee?.employeeId ?? "-"}</p>
//                         </td>
//                         <td className="px-4 py-3 font-bold text-steel">{assignment.driver?.name ?? "-"}</td>
//                         <td className="px-4 py-3 font-bold text-steel">{assignment.cab?.cabNumber ?? "-"}</td>
//                         <td className="px-4 py-3 font-bold text-steel">{assignment.route?.routeCode ?? "-"}</td>
//                         <td className="px-4 py-3 font-bold text-steel">
//                           <div>{assignment.shift?.shiftCode ?? "-"}</div>
//                           <div className="text-sm">{assignment.shift ? `${formatTime(assignment.shift.startTime)} - ${formatTime(assignment.shift.endTime)}` : "-"}</div>
//                         </td>
//                         <td className="px-4 py-3 font-bold text-steel">
//                           <div>{assignment.pickupLocation}</div>
//                           <div className="text-sm">{formatDateTime(assignment.pickupDateTime)}</div>
//                         </td>
//                         <td className="px-4 py-3 font-bold text-steel">
//                           <div>{assignment.dropLocation}</div>
//                           <div className="text-sm">{formatDateTime(assignment.dropDateTime)}</div>
//                         </td>
//                         <td className="px-4 py-3">
//                           <span className="rounded-full bg-cargo/10 px-2 py-1 text-sm font-bold text-cargo">
//                             {assignment.rosterStatusImported ? assignment.rosterStatus ?? "-" : "-"}
//                           </span>
//                         </td>
//                         <td className="px-4 py-3">
//                           <span className={`rounded-full px-2 py-1 text-sm font-bold ${assignment.status === "ASSIGNED" ? "bg-cargo/10 text-cargo" : "bg-red-50 text-red-700"}`}>
//                             {assignment.status}
//                           </span>
//                         </td>
//                         <td className="px-4 py-3">
//                           <div className="flex items-center gap-2">
//                             <button
//                               className="btn-secondary px-2"
//                               onClick={() => {
//                                 setPageError(null);
//                                 setEditingAssignment(assignment);
//                               }}
//                               aria-label="Edit assignment"
//                               disabled={isPublished && assignment.status === "CANCELLED"}
//                               title={isPublished && assignment.status === "CANCELLED" ? "Cannot edit cancelled assignments in published roster" : ""}
//                             >
//                               <Edit2 size={16} />
//                             </button>
//                             <button
//                               className="btn-danger px-2"
//                               onClick={() => {
//                                 const confirmed = window.confirm(`Delete this employee assignment?${isPublished ? " (This will also affect the published roster)" : ""}`);
//                                 if (confirmed) {
//                                   deleteAssignmentMutation.mutate(assignment.id);
//                                 }
//                               }}
//                               disabled={deleteAssignmentMutation.isPending || (isPublished && assignment.status === "CANCELLED")}
//                               aria-label="Delete assignment"
//                               title={isPublished && assignment.status === "CANCELLED" ? "Cannot delete cancelled assignments from published roster" : ""}
//                             >
//                               <Trash2 size={16} />
//                             </button>
//                           </div>
//                         </td>
//                       </tr>
//                     ))
//                   )}
//                 </tbody>
//               </table>
//             </div>
//           </div>

//           <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-white px-4 py-3 shadow-sm">
//             <p className="text-sm font-bold text-steel">
//               Page {rosterAssignmentsQuery.data?.pagination.page ?? 1} of {totalPages}
//             </p>
//             <div className="flex items-center gap-2">
//               <button className="btn-secondary px-3 py-2 font-bold" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1}>
//                 Prev
//               </button>
//               <button className="btn-secondary px-3 py-2 font-bold" onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={page >= totalPages}>
//                 Next
//               </button>
//             </div>
//           </div>
//         </div>
//       </div>

//       {showRosterCreate ? (
//         <RosterFormModal
//           onClose={() => setShowRosterCreate(false)}
//           onSubmit={async (payload) => {
//             await createRosterMutation.mutateAsync(payload);
//           }}
//         />
//       ) : null}

//       {showAssignmentCreate && selectedRoster ? (
//         <RosterAssignmentFormModal
//           roster={selectedRoster}
//           employees={employeeOptions}
//           drivers={driverOptions}
//           cabs={cabOptions}
//           routes={routeOptions}
//           shifts={shiftOptions}
//           onClose={() => setShowAssignmentCreate(false)}
//           onSubmit={async (payload) => {
//             await createAssignmentMutation.mutateAsync(payload);
//           }}
//         />
//       ) : null}

//       {editingAssignment ? (
//         <RosterAssignmentEditModal
//           assignment={editingAssignment}
//           employees={employeeOptions}
//           drivers={driverOptions}
//           cabs={cabOptions}
//           routes={routeOptions}
//           shifts={shiftOptions}
//           onClose={() => setEditingAssignment(null)}
//           onSubmit={async (payload) => {
//             await updateAssignmentMutation.mutateAsync({ id: editingAssignment.id, payload });
//           }}
//         />
//       ) : null}
//     </section>
//   );
// };







import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, CheckCircle2, ChevronRight, Edit2, FileSpreadsheet, Plus, Search, Trash2, Upload } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { ApiClientError } from "../../api/client";
import { cabsApi } from "../cabs/cabsApi";
import { driversApi } from "../drivers/driversApi";
import { employeesApi } from "../employees/employeesApi";
import { routesApi } from "../routes/routesApi";
import { shiftsApi } from "../shifts/shiftsApi";
import type { Cab, Employee, RosterAssignment, Shift, TransportRoute, WeeklyRoster } from "../../types/api";
import { formatDate, formatDateTime, formatRange, formatTime } from "../../utils/format";
import { RosterAssignmentFormModal } from "./RosterAssignmentFormModal";
import { RosterAssignmentEditModal } from "./RosterAssignmentEditModal";
import { RosterFormModal } from "./RosterFormModal";
import { parseRosterStatusWorkbook } from "./rosterStatusImport";
import { rosterAssignmentsApi, rostersApi, type BulkRosterAssignmentPayload, type RosterAssignmentPayload, type RosterAssignmentsQueryParams, type RosterPayload, type RosterStatusImportPayload } from "./rostersApi";

const PAGE_SIZE = 10;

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

  useEffect(() => {
    setPage(1);
  }, [search, status, driverId, cabId, routeId, shiftId, rosterDate]);

  const rostersQuery = useQuery({
    queryKey: ["rosters", { page, limit: PAGE_SIZE }],
    queryFn: () => rostersApi.list({ page, limit: PAGE_SIZE }),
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
        page,
        limit: PAGE_SIZE,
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
        page,
        limit: PAGE_SIZE,
      } as RosterAssignmentsQueryParams),
    enabled: Boolean(selectedRoster?.id),
  });

  const employeesQuery = useQuery({
    queryKey: ["roster-options", "employees"],
    queryFn: () => employeesApi.list({ page: 1, limit: 100, status: "active" }),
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

  const employeeOptions = employeesQuery.data?.items ?? [];
  const driverOptions = driversQuery.data?.items ?? [];
  const cabOptions = cabsQuery.data?.items ?? [];
  const routeOptions = routesQuery.data?.items ?? [];
  const shiftOptions = shiftsQuery.data?.items ?? [];
  const assignments = rosterAssignmentsQuery.data?.items ?? [];
  const totalPages = rosterAssignmentsQuery.data?.pagination.pages ?? 1;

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
    <section className="space-y-6">
      {/* Header — light blue banner matching reference */}
      <div className="relative overflow-hidden rounded-xl border border-blue-200 bg-blue-50 px-6 py-7 text-blue-950 shadow-sm">
        <div className="relative flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">Scheduling</p>
            <h1 className="mt-2 text-3xl font-bold text-blue-950">Weekly roster</h1>
            <p className="mt-2 max-w-2xl text-sm font-bold leading-6 text-blue-800">Build a draft roster, assign employees, then publish it for driver and employee dashboards.</p>
          </div>
          <button className="inline-flex items-center gap-2 rounded-md bg-blue-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800" onClick={() => { setPageError(null); setShowRosterCreate(true); }}>
            <Plus size={17} />
            Create Roster
          </button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
        {/* Sidebar roster list */}
        <div className="space-y-5 self-start rounded-xl border border-blue-200 bg-white p-4 shadow-sm lg:sticky lg:top-20">
          <div className="flex items-center justify-between border-b border-blue-100 pb-4">
            <div>
              <p className="text-base font-bold text-ink">Weekly Roster</p>
              <p className="text-sm font-bold text-steel">Select a draft roster to manage assignments.</p>
            </div>
            <div className="rounded-lg bg-blue-100 p-2 text-blue-700">
              <CalendarDays size={18} />
            </div>
          </div>
          <div className="space-y-2.5">
            {rostersQuery.isLoading ? (
              <div className="rounded-lg border border-blue-100 bg-blue-50 p-4 text-sm font-bold text-steel">Loading rosters...</div>
            ) : rosterOptions.length === 0 ? (
              <div className="rounded-lg border border-blue-100 bg-blue-50 p-4 text-sm font-bold text-steel">No draft rosters yet.</div>
            ) : (
              rosterOptions.map((roster) => {
                const active = roster.id === selectedRoster?.id;
                return (
                  <button
                    key={roster.id}
                    className={`w-full rounded-lg border p-3.5 text-left shadow-sm transition ${
                      active ? "border-blue-400 bg-blue-50 shadow-blue-100" : "border-blue-100 bg-white hover:border-blue-300 hover:bg-blue-50"
                    }`}
                    onClick={() => setSelectedRosterId(roster.id)}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-ink">{formatRange(roster.weekStartDate, roster.weekEndDate)}</p>
                        <p className="text-sm font-bold text-steel">{roster.status}</p>
                      </div>
                      <ChevronRight size={16} className={active ? "text-blue-700" : "text-steel"} />
                    </div>
                    <div className="mt-2 text-sm font-bold text-steel">
                      Created {formatDateTime(roster.createdAt)}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="space-y-5">
          {/* Week header + action buttons */}
          <div className="rounded-xl border border-blue-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
              <div>
                <p className="text-base font-bold text-ink">
                  Week: {selectedRoster ? formatRange(selectedRoster.weekStartDate, selectedRoster.weekEndDate) : "Select a roster"}
                </p>
                <p className="mt-1 text-sm font-bold uppercase tracking-wide text-steel">Status: {selectedRoster?.status ?? "-"}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  className="btn-secondary font-bold"
                  onClick={() => setShowAssignmentCreate(true)}
                  disabled={!selectedRoster}
                >
                  <Plus size={16} />
                  Create Assignment
                </button>
                <button
                  className="inline-flex items-center gap-2 rounded-md bg-blue-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800 disabled:opacity-60"
                  onClick={() => selectedRoster && publishRosterMutation.mutate(selectedRoster.id)}
                  disabled={!selectedRoster || publishRosterMutation.isPending}
                >
                  <CheckCircle2 size={16} />
                  Publish
                </button>
                <button
                  className="btn-danger font-bold"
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
                  <Trash2 size={16} />
                  Delete
                  </button>
                <button
                  className="btn-secondary font-bold"
                  onClick={() => rosterUploadInputRef.current?.click()}
                  disabled={!selectedRoster || importRosterStatusesMutation.isPending}
                  title={!selectedRoster ? "Select a roster first" : "Upload Excel roster status"}
                >
                  <Upload size={16} />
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
            <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-800">
              <div className="flex items-start gap-2">
                <FileSpreadsheet size={16} className="mt-0.5 shrink-0" />
                <p>{uploadSummary}</p>
              </div>
            </div>
          ) : null}

          {/* Filter card */}
          <div className="rounded-xl border border-blue-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-base font-bold text-ink">Find assignments</p>
                <p className="mt-1 text-sm font-bold text-steel">Use filters to narrow the roster list.</p>
              </div>
            </div>
            <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
              <div className="relative xl:col-span-2">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-blue-700" size={17} />
                <input className="field border-blue-300 bg-blue-50 pl-10 focus:border-blue-500 text-base font-bold" placeholder="Search employee, driver, cab..." value={search} onChange={(event) => setSearch(event.target.value)} />
              </div>
              <select className="field border-blue-300 bg-blue-50 font-bold text-base focus:border-blue-500" value={driverId} onChange={(event) => setDriverId(event.target.value)}>
                <option value="">All drivers</option>
                {driverOptions.map((driver) => (
                  <option key={driver.id} value={driver.id}>
                    {driver.name}
                  </option>
                ))}
              </select>
              <select className="field border-blue-300 bg-blue-50 font-bold text-base focus:border-blue-500" value={cabId} onChange={(event) => setCabId(event.target.value)}>
                <option value="">All cabs</option>
                {cabOptions.map((cab) => (
                  <option key={cab.id} value={cab.id}>
                    {cab.cabNumber}
                  </option>
                ))}
              </select>
              <select className="field border-blue-300 bg-blue-50 font-bold text-base focus:border-blue-500" value={routeId} onChange={(event) => setRouteId(event.target.value)}>
                <option value="">All routes</option>
                {routeOptions.map((route) => (
                  <option key={route.id} value={route.id}>
                    {route.routeCode}
                  </option>
                ))}
              </select>
              <select className="field border-blue-300 bg-blue-50 font-bold text-base focus:border-blue-500" value={shiftId} onChange={(event) => setShiftId(event.target.value)}>
                <option value="">All shifts</option>
                {shiftOptions.map((shift) => (
                  <option key={shift.id} value={shift.id}>
                    {shift.shiftCode}
                  </option>
                ))}
              </select>
              <input className="field border-blue-300 bg-blue-50 font-bold text-base focus:border-blue-500" type="date" value={rosterDate} onChange={(event) => setRosterDate(event.target.value)} />
              <select className="field border-blue-300 bg-blue-50 font-bold text-base focus:border-blue-500" value={status} onChange={(event) => setStatus(event.target.value as typeof status)}>
                <option value="">All statuses</option>
                <option value="ASSIGNED">Assigned</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>
          </div>

          {pageError ? <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">{pageError}</div> : null}

          {/* Table card */}
          <div className="overflow-hidden rounded-xl border border-blue-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1200px] text-left text-base font-bold">
                <thead className="border-b border-blue-100 bg-blue-50 text-xs uppercase tracking-wide text-blue-800 font-bold">
                  <tr>
                    <th className="px-4 py-3 font-bold">Employee</th>
                    <th className="px-4 py-3 font-bold">Driver</th>
                    <th className="px-4 py-3 font-bold">Cab</th>
                    <th className="px-4 py-3 font-bold">Route</th>
                    <th className="px-4 py-3 font-bold">Shift</th>
                    <th className="px-4 py-3 font-bold">Pickup</th>
                    <th className="px-4 py-3 font-bold">Drop</th>
                    <th className="px-4 py-3 font-bold">Start Drop</th>
                    <th className="px-4 py-3 font-bold">End Drop</th>
                    <th className="px-4 py-3 font-bold">Roster Status</th>
                    <th className="px-4 py-3 font-bold">Status</th>
                    <th className="px-4 py-3 font-bold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-blue-100">
                  {rosterAssignmentsQuery.isLoading ? (
                    <tr>
                      <td className="px-4 py-8 text-center text-steel" colSpan={12}>
                        Loading assignments...
                      </td>
                    </tr>
                  ) : assignments.length === 0 ? (
                    <tr>
                      <td className="px-4 py-8 text-center text-steel" colSpan={12}>
                        No assignments for this roster yet.
                      </td>
                    </tr>
                  ) : (
                    assignments.map((assignment) => (
                      <tr key={assignment.id} className="transition hover:bg-blue-50/60">
                        <td className="px-4 py-3">
                          <p className="font-bold text-ink text-base">{assignment.employee?.name ?? "-"}</p>
                          <p className="text-sm font-bold text-steel">{assignment.employee?.employeeId ?? "-"}</p>
                        </td>
                        <td className="px-4 py-3 font-bold text-steel">{assignment.driver?.name ?? "-"}</td>
                        <td className="px-4 py-3 font-bold text-steel">{assignment.cab?.cabNumber ?? "-"}</td>
                        <td className="px-4 py-3 font-bold text-steel">{assignment.route?.routeCode ?? "-"}</td>
                        <td className="px-4 py-3 font-bold text-steel">
                          <div>{assignment.shift?.shiftCode ?? "-"}</div>
                          <div className="text-sm">{assignment.shift ? `${formatTime(assignment.shift.startTime)} - ${formatTime(assignment.shift.endTime)}` : "-"}</div>
                        </td>
                        <td className="px-4 py-3 font-bold text-steel">
                          <div>{assignment.pickupLocation}</div>
                          <div className="text-sm">{formatDateTime(assignment.pickupDateTime)}</div>
                        </td>
                        <td className="px-4 py-3 font-bold text-steel">
                          <div>{assignment.dropLocation}</div>
                          <div className="text-sm">{formatDateTime(assignment.dropDateTime)}</div>
                        </td>
                        <td className="px-4 py-3 font-bold text-steel">
                          {assignment.startDropDateTime ? formatDateTime(assignment.startDropDateTime) : "-"}
                        </td>
                        <td className="px-4 py-3 font-bold text-steel">
                          {assignment.endDropDateTime ? formatDateTime(assignment.endDropDateTime) : "-"}
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded-full bg-blue-100 px-2 py-1 text-sm font-bold text-blue-800">
                            {assignment.rosterStatusImported ? assignment.rosterStatus ?? "-" : "-"}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`rounded-full px-2 py-1 text-sm font-bold ${assignment.status === "ASSIGNED" ? "bg-blue-100 text-blue-800" : "bg-red-50 text-red-700"}`}>
                            {assignment.status}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <button
                              className="btn-secondary px-2"
                              onClick={() => {
                                setPageError(null);
                                setEditingAssignment(assignment);
                              }}
                              aria-label="Edit assignment"
                              disabled={isPublished && assignment.status === "CANCELLED"}
                              title={isPublished && assignment.status === "CANCELLED" ? "Cannot edit cancelled assignments in published roster" : ""}
                            >
                              <Edit2 size={16} />
                            </button>
                            <button
                              className="btn-danger px-2"
                              onClick={() => {
                                const confirmed = window.confirm(`Delete this employee assignment?${isPublished ? " (This will also affect the published roster)" : ""}`);
                                if (confirmed) {
                                  deleteAssignmentMutation.mutate(assignment.id);
                                }
                              }}
                              disabled={deleteAssignmentMutation.isPending || (isPublished && assignment.status === "CANCELLED")}
                              aria-label="Delete assignment"
                              title={isPublished && assignment.status === "CANCELLED" ? "Cannot delete cancelled assignments from published roster" : ""}
                            >
                              <Trash2 size={16} />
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

          {/* Pagination card */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-blue-200 bg-white px-4 py-3 shadow-sm">
            <p className="rounded-full bg-blue-100 px-3 py-1 text-sm font-bold text-blue-800">
              Page {rosterAssignmentsQuery.data?.pagination.page ?? 1} of {totalPages}
            </p>
            <div className="flex items-center gap-2">
              <button className="btn-secondary px-3 py-2 font-bold" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1}>
                Prev
              </button>
              <button className="btn-secondary px-3 py-2 font-bold" onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={page >= totalPages}>
                Next
              </button>
            </div>
          </div>
        </div>
      </div>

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
