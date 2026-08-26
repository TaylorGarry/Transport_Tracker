// import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
// import { CalendarDays, CheckCircle2, ChevronRight, Edit2, Plus, Search, Trash2 } from "lucide-react";
// import { useEffect, useMemo, useState } from "react";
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
// import { rosterAssignmentsApi, rostersApi, type BulkRosterAssignmentPayload, type RosterAssignmentPayload, type RosterAssignmentsQueryParams, type RosterPayload } from "./rostersApi";

// const PAGE_SIZE = 10;

// export const RosterManagementPage = () => {
//   const queryClient = useQueryClient();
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

//   return (
//     <section className="space-y-5">
//       <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
//         <div>
//           <p className="text-sm font-semibold uppercase tracking-wide text-cargo">Scheduling</p>
//           <h1 className="mt-1 text-2xl font-bold text-ink">Weekly roster</h1>
//           <p className="mt-2 max-w-2xl text-sm text-steel">Build a draft roster, assign employees, then publish it for driver and employee dashboards.</p>
//         </div>
//         <button
//           className="btn-primary"
//           onClick={() => {
//             setPageError(null);
//             setShowRosterCreate(true);
//           }}
//         >
//           <Plus size={17} />
//           Create Roster
//         </button>
//       </div>

//       <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
//         <div className="space-y-4 rounded-md border border-line bg-white p-4 shadow-sm">
//           <div className="flex items-center justify-between">
//             <div>
//               <p className="text-sm font-semibold text-ink">Weekly Roster</p>
//               <p className="text-xs text-steel">Select a draft roster to manage assignments.</p>
//             </div>
//             <CalendarDays className="text-cargo" size={18} />
//           </div>
//           <div className="space-y-2">
//             {rostersQuery.isLoading ? (
//               <div className="rounded-md border border-line bg-mist p-4 text-sm text-steel">Loading rosters...</div>
//             ) : rosterOptions.length === 0 ? (
//               <div className="rounded-md border border-line bg-mist p-4 text-sm text-steel">No draft rosters yet.</div>
//             ) : (
//               rosterOptions.map((roster) => {
//                 const active = roster.id === selectedRoster?.id;
//                 return (
//                   <button
//                     key={roster.id}
//                     className={`w-full rounded-md border p-3 text-left transition ${
//                       active ? "border-cargo bg-cargo/5" : "border-line bg-white hover:bg-mist"
//                     }`}
//                     onClick={() => setSelectedRosterId(roster.id)}
//                   >
//                     <div className="flex items-center justify-between gap-2">
//                       <div>
//                         <p className="text-sm font-semibold text-ink">{formatRange(roster.weekStartDate, roster.weekEndDate)}</p>
//                         <p className="text-xs text-steel">{roster.status}</p>
//                       </div>
//                       <ChevronRight size={16} className={active ? "text-cargo" : "text-steel"} />
//                     </div>
//                     <div className="mt-2 text-xs text-steel">
//                       Created {formatDateTime(roster.createdAt)}
//                     </div>
//                   </button>
//                 );
//               })
//             )}
//           </div>
//         </div>

//         <div className="space-y-4">
//           <div className="rounded-md border border-line bg-white p-4 shadow-sm">
//             <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
//               <div>
//                 <p className="text-sm font-semibold text-ink">
//                   Week: {selectedRoster ? formatRange(selectedRoster.weekStartDate, selectedRoster.weekEndDate) : "Select a roster"}
//                 </p>
//                 <p className="text-xs text-steel">Status: {selectedRoster?.status ?? "-"}</p>
//               </div>
//               <div className="flex flex-wrap gap-2">
//                 <button
//                   className="btn-secondary"
//                   onClick={() => setShowAssignmentCreate(true)}
//                   disabled={!selectedRoster}
//                 >
//                   <Plus size={16} />
//                   Create Assignment
//                 </button>
//                 <button
//                   className="btn-primary"
//                   onClick={() => selectedRoster && publishRosterMutation.mutate(selectedRoster.id)}
//                   disabled={!selectedRoster || selectedRoster.status !== "DRAFT"}
//                 >
//                   <CheckCircle2 size={16} />
//                   Publish
//                 </button>
//               </div>
//             </div>
//           </div>

//           <div className="rounded-md border border-line bg-white p-4 shadow-sm">
//             <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
//               <div className="relative xl:col-span-2">
//                 <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-steel" size={17} />
//                 <input className="field pl-10" placeholder="Search employee, driver, cab..." value={search} onChange={(event) => setSearch(event.target.value)} />
//               </div>
//               <select className="field" value={driverId} onChange={(event) => setDriverId(event.target.value)}>
//                 <option value="">All drivers</option>
//                 {driverOptions.map((driver) => (
//                   <option key={driver.id} value={driver.id}>
//                     {driver.name}
//                   </option>
//                 ))}
//               </select>
//               <select className="field" value={cabId} onChange={(event) => setCabId(event.target.value)}>
//                 <option value="">All cabs</option>
//                 {cabOptions.map((cab) => (
//                   <option key={cab.id} value={cab.id}>
//                     {cab.cabNumber}
//                   </option>
//                 ))}
//               </select>
//               <select className="field" value={routeId} onChange={(event) => setRouteId(event.target.value)}>
//                 <option value="">All routes</option>
//                 {routeOptions.map((route) => (
//                   <option key={route.id} value={route.id}>
//                     {route.routeCode}
//                   </option>
//                 ))}
//               </select>
//               <select className="field" value={shiftId} onChange={(event) => setShiftId(event.target.value)}>
//                 <option value="">All shifts</option>
//                 {shiftOptions.map((shift) => (
//                   <option key={shift.id} value={shift.id}>
//                     {shift.shiftCode}
//                   </option>
//                 ))}
//               </select>
//               <input className="field" type="date" value={rosterDate} onChange={(event) => setRosterDate(event.target.value)} />
//               <select className="field" value={status} onChange={(event) => setStatus(event.target.value as typeof status)}>
//                 <option value="">All statuses</option>
//                 <option value="ASSIGNED">Assigned</option>
//                 <option value="CANCELLED">Cancelled</option>
//               </select>
//             </div>
//           </div>

//           {pageError ? <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{pageError}</div> : null}

//           <div className="overflow-hidden rounded-md border border-line bg-white shadow-sm">
//             <div className="overflow-x-auto">
//               <table className="w-full min-w-[1200px] text-left text-sm">
//                 <thead className="border-b border-line bg-mist text-xs uppercase tracking-wide text-steel">
//                   <tr>
//                     <th className="px-4 py-3">Employee</th>
//                     <th className="px-4 py-3">Driver</th>
//                     <th className="px-4 py-3">Cab</th>
//                     <th className="px-4 py-3">Route</th>
//                     <th className="px-4 py-3">Shift</th>
// 	                    <th className="px-4 py-3">Pickup</th>
// 	                    <th className="px-4 py-3">Drop</th>
// 	                    <th className="px-4 py-3">Status</th>
// 	                    <th className="px-4 py-3">Actions</th>
// 	                  </tr>
// 	                </thead>
// 	                <tbody className="divide-y divide-line">
// 	                  {rosterAssignmentsQuery.isLoading ? (
// 	                    <tr>
// 	                      <td className="px-4 py-8 text-center text-steel" colSpan={9}>
// 	                        Loading assignments...
// 	                      </td>
// 	                    </tr>
// 	                  ) : assignments.length === 0 ? (
// 	                    <tr>
// 	                      <td className="px-4 py-8 text-center text-steel" colSpan={9}>
// 	                        No assignments for this roster yet.
// 	                      </td>
//                     </tr>
//                   ) : (
//                     assignments.map((assignment) => (
//                       <tr key={assignment.id}>
//                         <td className="px-4 py-3">
//                           <p className="font-semibold text-ink">{assignment.employee?.name ?? "-"}</p>
//                           <p className="text-xs text-steel">{assignment.employee?.employeeId ?? "-"}</p>
//                         </td>
//                         <td className="px-4 py-3 text-steel">{assignment.driver?.name ?? "-"}</td>
//                         <td className="px-4 py-3 text-steel">{assignment.cab?.cabNumber ?? "-"}</td>
//                         <td className="px-4 py-3 text-steel">{assignment.route?.routeCode ?? "-"}</td>
//                         <td className="px-4 py-3 text-steel">
//                           <div>{assignment.shift?.shiftCode ?? "-"}</div>
//                           <div className="text-xs">{assignment.shift ? `${formatTime(assignment.shift.startTime)} - ${formatTime(assignment.shift.endTime)}` : "-"}</div>
//                         </td>
//                         <td className="px-4 py-3 text-steel">
//                           <div>{assignment.pickupLocation}</div>
//                           <div className="text-xs">{formatDateTime(assignment.pickupDateTime)}</div>
//                         </td>
//                         <td className="px-4 py-3 text-steel">
//                           <div>{assignment.dropLocation}</div>
//                           <div className="text-xs">{formatDateTime(assignment.dropDateTime)}</div>
//                         </td>
// 	                        <td className="px-4 py-3">
// 	                          <span className={`rounded-full px-2 py-1 text-xs font-semibold ${assignment.status === "ASSIGNED" ? "bg-cargo/10 text-cargo" : "bg-red-50 text-red-700"}`}>
// 	                            {assignment.status}
// 	                          </span>
// 	                        </td>
// 	                        <td className="px-4 py-3">
// 	                          <div className="flex items-center gap-2">
// 	                            <button
// 	                              className="btn-secondary px-2"
// 	                              onClick={() => {
// 	                                setPageError(null);
// 	                                setEditingAssignment(assignment);
// 	                              }}
// 	                              aria-label="Edit assignment"
// 	                            >
// 	                              <Edit2 size={16} />
// 	                            </button>
// 	                            <button
// 	                              className="btn-danger px-2"
// 	                              onClick={() => {
// 	                                const confirmed = window.confirm("Delete this employee assignment?");
// 	                                if (confirmed) {
// 	                                  deleteAssignmentMutation.mutate(assignment.id);
// 	                                }
// 	                              }}
// 	                              disabled={deleteAssignmentMutation.isPending}
// 	                              aria-label="Delete assignment"
// 	                            >
// 	                              <Trash2 size={16} />
// 	                            </button>
// 	                          </div>
// 	                        </td>
// 	                      </tr>
// 	                    ))
//                   )}
//                 </tbody>
//               </table>
//             </div>
//           </div>

//           <div className="flex items-center justify-between gap-3">
//             <p className="text-sm text-steel">
//               Page {rosterAssignmentsQuery.data?.pagination.page ?? 1} of {totalPages}
//             </p>
//             <div className="flex items-center gap-2">
//               <button className="btn-secondary px-3 py-2" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1}>
//                 Prev
//               </button>
//               <button className="btn-secondary px-3 py-2" onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={page >= totalPages}>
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
import { CalendarDays, CheckCircle2, ChevronRight, Edit2, Plus, Search, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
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
import { rosterAssignmentsApi, rostersApi, type BulkRosterAssignmentPayload, type RosterAssignmentPayload, type RosterAssignmentsQueryParams, type RosterPayload } from "./rostersApi";

const PAGE_SIZE = 10;

export const RosterManagementPage = () => {
  const queryClient = useQueryClient();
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

  // Check if the selected roster is published
  const isPublished = selectedRoster?.status === "PUBLISHED";

  return (
    <section className="space-y-5">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-cargo">Scheduling</p>
          <h1 className="mt-1 text-2xl font-bold text-ink">Weekly roster</h1>
          <p className="mt-2 max-w-2xl text-sm text-steel">Build a draft roster, assign employees, then publish it for driver and employee dashboards.</p>
        </div>
        <button
          className="btn-primary"
          onClick={() => {
            setPageError(null);
            setShowRosterCreate(true);
          }}
        >
          <Plus size={17} />
          Create Roster
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className="space-y-4 rounded-md border border-line bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-ink">Weekly Roster</p>
              <p className="text-xs text-steel">Select a draft roster to manage assignments.</p>
            </div>
            <CalendarDays className="text-cargo" size={18} />
          </div>
          <div className="space-y-2">
            {rostersQuery.isLoading ? (
              <div className="rounded-md border border-line bg-mist p-4 text-sm text-steel">Loading rosters...</div>
            ) : rosterOptions.length === 0 ? (
              <div className="rounded-md border border-line bg-mist p-4 text-sm text-steel">No draft rosters yet.</div>
            ) : (
              rosterOptions.map((roster) => {
                const active = roster.id === selectedRoster?.id;
                return (
                  <button
                    key={roster.id}
                    className={`w-full rounded-md border p-3 text-left transition ${
                      active ? "border-cargo bg-cargo/5" : "border-line bg-white hover:bg-mist"
                    }`}
                    onClick={() => setSelectedRosterId(roster.id)}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-ink">{formatRange(roster.weekStartDate, roster.weekEndDate)}</p>
                        <p className="text-xs text-steel">{roster.status}</p>
                      </div>
                      <ChevronRight size={16} className={active ? "text-cargo" : "text-steel"} />
                    </div>
                    <div className="mt-2 text-xs text-steel">
                      Created {formatDateTime(roster.createdAt)}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-md border border-line bg-white p-4 shadow-sm">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-sm font-semibold text-ink">
                  Week: {selectedRoster ? formatRange(selectedRoster.weekStartDate, selectedRoster.weekEndDate) : "Select a roster"}
                </p>
                <p className="text-xs text-steel">Status: {selectedRoster?.status ?? "-"}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  className="btn-secondary"
                  onClick={() => setShowAssignmentCreate(true)}
                  disabled={!selectedRoster}
                >
                  <Plus size={16} />
                  Create Assignment
                </button>
                <button
                  className="btn-primary"
                  onClick={() => selectedRoster && publishRosterMutation.mutate(selectedRoster.id)}
                  disabled={!selectedRoster || selectedRoster.status !== "DRAFT"}
                >
                  <CheckCircle2 size={16} />
                  Publish
                </button>
              </div>
            </div>
          </div>

          <div className="rounded-md border border-line bg-white p-4 shadow-sm">
            <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
              <div className="relative xl:col-span-2">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-steel" size={17} />
                <input className="field pl-10" placeholder="Search employee, driver, cab..." value={search} onChange={(event) => setSearch(event.target.value)} />
              </div>
              <select className="field" value={driverId} onChange={(event) => setDriverId(event.target.value)}>
                <option value="">All drivers</option>
                {driverOptions.map((driver) => (
                  <option key={driver.id} value={driver.id}>
                    {driver.name}
                  </option>
                ))}
              </select>
              <select className="field" value={cabId} onChange={(event) => setCabId(event.target.value)}>
                <option value="">All cabs</option>
                {cabOptions.map((cab) => (
                  <option key={cab.id} value={cab.id}>
                    {cab.cabNumber}
                  </option>
                ))}
              </select>
              <select className="field" value={routeId} onChange={(event) => setRouteId(event.target.value)}>
                <option value="">All routes</option>
                {routeOptions.map((route) => (
                  <option key={route.id} value={route.id}>
                    {route.routeCode}
                  </option>
                ))}
              </select>
              <select className="field" value={shiftId} onChange={(event) => setShiftId(event.target.value)}>
                <option value="">All shifts</option>
                {shiftOptions.map((shift) => (
                  <option key={shift.id} value={shift.id}>
                    {shift.shiftCode}
                  </option>
                ))}
              </select>
              <input className="field" type="date" value={rosterDate} onChange={(event) => setRosterDate(event.target.value)} />
              <select className="field" value={status} onChange={(event) => setStatus(event.target.value as typeof status)}>
                <option value="">All statuses</option>
                <option value="ASSIGNED">Assigned</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>
          </div>

          {pageError ? <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{pageError}</div> : null}

          <div className="overflow-hidden rounded-md border border-line bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1200px] text-left text-sm">
                <thead className="border-b border-line bg-mist text-xs uppercase tracking-wide text-steel">
                  <tr>
                    <th className="px-4 py-3">Employee</th>
                    <th className="px-4 py-3">Driver</th>
                    <th className="px-4 py-3">Cab</th>
                    <th className="px-4 py-3">Route</th>
                    <th className="px-4 py-3">Shift</th>
                    <th className="px-4 py-3">Pickup</th>
                    <th className="px-4 py-3">Drop</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {rosterAssignmentsQuery.isLoading ? (
                    <tr>
                      <td className="px-4 py-8 text-center text-steel" colSpan={9}>
                        Loading assignments...
                      </td>
                    </tr>
                  ) : assignments.length === 0 ? (
                    <tr>
                      <td className="px-4 py-8 text-center text-steel" colSpan={9}>
                        No assignments for this roster yet.
                      </td>
                    </tr>
                  ) : (
                    assignments.map((assignment) => (
                      <tr key={assignment.id}>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-ink">{assignment.employee?.name ?? "-"}</p>
                          <p className="text-xs text-steel">{assignment.employee?.employeeId ?? "-"}</p>
                        </td>
                        <td className="px-4 py-3 text-steel">{assignment.driver?.name ?? "-"}</td>
                        <td className="px-4 py-3 text-steel">{assignment.cab?.cabNumber ?? "-"}</td>
                        <td className="px-4 py-3 text-steel">{assignment.route?.routeCode ?? "-"}</td>
                        <td className="px-4 py-3 text-steel">
                          <div>{assignment.shift?.shiftCode ?? "-"}</div>
                          <div className="text-xs">{assignment.shift ? `${formatTime(assignment.shift.startTime)} - ${formatTime(assignment.shift.endTime)}` : "-"}</div>
                        </td>
                        <td className="px-4 py-3 text-steel">
                          <div>{assignment.pickupLocation}</div>
                          <div className="text-xs">{formatDateTime(assignment.pickupDateTime)}</div>
                        </td>
                        <td className="px-4 py-3 text-steel">
                          <div>{assignment.dropLocation}</div>
                          <div className="text-xs">{formatDateTime(assignment.dropDateTime)}</div>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`rounded-full px-2 py-1 text-xs font-semibold ${assignment.status === "ASSIGNED" ? "bg-cargo/10 text-cargo" : "bg-red-50 text-red-700"}`}>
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

          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-steel">
              Page {rosterAssignmentsQuery.data?.pagination.page ?? 1} of {totalPages}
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