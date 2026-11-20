// import { zodResolver } from "@hookform/resolvers/zod";
// import { X } from "lucide-react";
// import { useEffect, useMemo, useState } from "react";
// import { useForm } from "react-hook-form";
// import { z } from "zod";
// import { ApiClientError } from "../../api/client";
// import type { Cab, Employee, RosterAssignment, Shift, TransportRoute } from "../../types/api";
// import type { RosterAssignmentPayload } from "./rostersApi";

// const rosterAssignmentEditSchema = z.object({
//   rosterDate: z.string().trim().min(1, "Roster date is required."),
//   employeeId: z.string().trim().min(1, "Employee is required."),
//   driverId: z.string().trim().min(1, "Driver is required."),
//   cabId: z.string().trim().min(1, "Cab is required."),
//   routeId: z.string().trim().min(1, "Route is required."),
//   shiftId: z.string().trim().min(1, "Shift is required."),
//   pickupLocation: z.string().trim().min(1, "Pickup location is required."),
//   pickupDateTime: z.string().trim().min(1, "Pickup date/time is required."),
//   dropLocation: z.string().trim().min(1, "Drop location is required."),
//   dropDateTime: z.string().trim().min(1, "Drop date/time is required."),
//   transportInstructions: z.string().trim().optional(),
//   status: z.enum(["ASSIGNED", "CANCELLED"]),
// });

// type RosterAssignmentEditValues = z.infer<typeof rosterAssignmentEditSchema>;

// interface RosterAssignmentEditModalProps {
//   assignment: RosterAssignment;
//   employees: Employee[];
//   drivers: Array<{ id: string; name: string; vehicleNumber?: string; email: string; isActive: boolean }>;
//   cabs: Cab[];
//   routes: TransportRoute[];
//   shifts: Shift[];
//   onClose: () => void;
//   onSubmit: (payload: RosterAssignmentPayload) => Promise<void>;
// }

// const dateValue = (value: string): string => value.slice(0, 10);

// const dateTimeLocalValue = (value: string): string => {
//   const date = new Date(value);
//   const offsetDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
//   return offsetDate.toISOString().slice(0, 16);
// };

// export const RosterAssignmentEditModal = ({
//   assignment,
//   employees,
//   drivers,
//   cabs,
//   routes,
//   shifts,
//   onClose,
//   onSubmit,
// }: RosterAssignmentEditModalProps) => {
//   const [serverError, setServerError] = useState<string | null>(null);
//   const form = useForm<RosterAssignmentEditValues>({
//     resolver: zodResolver(rosterAssignmentEditSchema),
//     defaultValues: {
//       rosterDate: dateValue(assignment.rosterDate),
//       employeeId: assignment.employeeId,
//       driverId: assignment.driverId,
//       cabId: assignment.cabId,
//       routeId: assignment.routeId,
//       shiftId: assignment.shiftId,
//       pickupLocation: assignment.pickupLocation,
//       pickupDateTime: dateTimeLocalValue(assignment.pickupDateTime),
//       dropLocation: assignment.dropLocation,
//       dropDateTime: dateTimeLocalValue(assignment.dropDateTime),
//       transportInstructions: assignment.transportInstructions ?? "",
//       status: assignment.status,
//     },
//   });
//   const selectedRouteId = form.watch("routeId");
//   const selectedRoute = useMemo(
//     () => routes.find((route) => route.id === selectedRouteId),
//     [routes, selectedRouteId],
//   );
//   const pickupLocations = selectedRoute?.pickupLocations ?? [];

//   useEffect(() => {
//     form.reset({
//       rosterDate: dateValue(assignment.rosterDate),
//       employeeId: assignment.employeeId,
//       driverId: assignment.driverId,
//       cabId: assignment.cabId,
//       routeId: assignment.routeId,
//       shiftId: assignment.shiftId,
//       pickupLocation: assignment.pickupLocation,
//       pickupDateTime: dateTimeLocalValue(assignment.pickupDateTime),
//       dropLocation: assignment.dropLocation,
//       dropDateTime: dateTimeLocalValue(assignment.dropDateTime),
//       transportInstructions: assignment.transportInstructions ?? "",
//       status: assignment.status,
//     });
//     setServerError(null);
//   }, [assignment, form]);

//   const submit = form.handleSubmit(async (values) => {
//     setServerError(null);
//     try {
//       await onSubmit(values);
//     } catch (error) {
//       setServerError(error instanceof ApiClientError ? error.message : "Unable to save assignment right now.");
//     }
//   });

//   return (
//     <div className="fixed inset-0 z-50 overflow-y-auto bg-ink/45 p-4">
//       <div className="mx-auto max-w-5xl rounded-md bg-white shadow-panel">
//         <div className="flex items-center justify-between border-b border-line px-5 py-4">
//           <div>
//             <h2 className="text-lg font-bold text-ink">Edit roster assignment</h2>
//             <p className="text-sm text-steel">Update one employee transport row.</p>
//           </div>
//           <button className="btn-secondary px-2" onClick={onClose} aria-label="Close">
//             <X size={17} />
//           </button>
//         </div>
//         <form className="space-y-5 p-5" onSubmit={(event) => void submit(event)}>
//           {serverError ? <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{serverError}</div> : null}
//           <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
//             <div>
//               <label className="label">Roster Date *</label>
//               <input className="field mt-2" type="date" {...form.register("rosterDate")} />
//             </div>
//             <div>
//               <label className="label">Employee *</label>
//               <select className="field mt-2" {...form.register("employeeId")}>
//                 <option value="">Select employee</option>
//                 {employees.map((employee) => (
//                   <option key={employee.id} value={employee.id}>
//                     {employee.employeeId} - {employee.name}
//                   </option>
//                 ))}
//               </select>
//             </div>
//             <div>
//               <label className="label">Driver *</label>
//               <select className="field mt-2" {...form.register("driverId")}>
//                 <option value="">Select driver</option>
//                 {drivers.map((driver) => (
//                   <option key={driver.id} value={driver.id}>
//                     {driver.vehicleNumber ? `${driver.vehicleNumber} - ` : ""}
//                     {driver.name}
//                   </option>
//                 ))}
//               </select>
//             </div>
//             <div>
//               <label className="label">Cab *</label>
//               <select className="field mt-2" {...form.register("cabId")}>
//                 <option value="">Select cab</option>
//                 {cabs.map((cab) => (
//                   <option key={cab.id} value={cab.id}>
//                     {cab.cabNumber}
//                   </option>
//                 ))}
//               </select>
//             </div>
//             <div>
//               <label className="label">Route *</label>
//               <select className="field mt-2" {...form.register("routeId")}>
//                 <option value="">Select route</option>
//                 {routes.map((route) => (
//                   <option key={route.id} value={route.id}>
//                     {route.routeCode} - {route.routeName}
//                   </option>
//                 ))}
//               </select>
//             </div>
//             <div>
//               <label className="label">Shift *</label>
//               <select className="field mt-2" {...form.register("shiftId")}>
//                 <option value="">Select shift</option>
//                 {shifts.map((shift) => (
//                   <option key={shift.id} value={shift.id}>
//                     {shift.shiftCode} - {shift.shiftName}
//                   </option>
//                 ))}
//               </select>
//             </div>
//             <div>
//               <label className="label">Pickup Location *</label>
//               <input className="field mt-2" list="roster-assignment-edit-pickup-locations" {...form.register("pickupLocation")} />
//               <datalist id="roster-assignment-edit-pickup-locations">
//                 {pickupLocations.map((location) => (
//                   <option key={location} value={location} />
//                 ))}
//               </datalist>
//             </div>
//             <div>
//               <label className="label">Pickup Date/Time *</label>
//               <input className="field mt-2" type="datetime-local" {...form.register("pickupDateTime")} />
//             </div>
//             <div>
//               <label className="label">Drop Location *</label>
//               <input className="field mt-2" {...form.register("dropLocation")} />
//             </div>
//             <div>
//               <label className="label">Drop Date/Time *</label>
//               <input className="field mt-2" type="datetime-local" {...form.register("dropDateTime")} />
//             </div>
//             <div>
//               <label className="label">Status *</label>
//               <select className="field mt-2" {...form.register("status")}>
//                 <option value="ASSIGNED">Assigned</option>
//                 <option value="CANCELLED">Cancelled</option>
//               </select>
//             </div>
//             <div className="md:col-span-2 xl:col-span-3">
//               <label className="label">Transport Instructions</label>
//               <textarea className="field mt-2 min-h-24" {...form.register("transportInstructions")} />
//             </div>
//           </div>
//           <div className="flex justify-end gap-3 border-t border-line pt-5">
//             <button type="button" className="btn-secondary" onClick={onClose}>
//               Cancel
//             </button>
//             <button className="btn-primary" type="submit" disabled={form.formState.isSubmitting}>
//               {form.formState.isSubmitting ? "Saving..." : "Save assignment"}
//             </button>
//           </div>
//         </form>
//       </div>
//     </div>
//   );
// };


import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarDays, MapPin, Settings2, User, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ApiClientError } from "../../api/client";
import type { Cab, TaskManagerEmployee, RosterAssignment, Shift, TransportRoute } from "../../types/api";
import type { RosterAssignmentPayload } from "./rostersApi";

const rosterAssignmentEditSchema = z.object({
  rosterDate: z.string().trim().min(1, "Roster date is required."),
  employeeId: z.string().trim().min(1, "Employee is required."),
  driverId: z.string().trim().min(1, "Driver is required."),
  cabId: z.string().trim().min(1, "Cab is required."),
  routeId: z.string().trim().min(1, "Route is required."),
  shiftId: z.string().trim().min(1, "Shift is required."),
  pickupLocation: z.string().trim().min(1, "Pickup location is required."),
  pickupDateTime: z.string().trim().min(1, "Pickup date/time is required."),
  dropLocation: z.string().trim().min(1, "Drop location is required."),
  dropDateTime: z.string().trim().min(1, "Drop date/time is required."),
  transportInstructions: z.string().trim().optional(),
  status: z.enum(["ASSIGNED", "CANCELLED"]),
  rosterStatus: z.string().optional(),
  shiftStartDateTime: z.string().optional(),
  shiftEndDateTime: z.string().optional(),
});

type RosterAssignmentEditValues = z.infer<typeof rosterAssignmentEditSchema>;

interface RosterAssignmentEditModalProps {
  assignment: RosterAssignment;
  employees: TaskManagerEmployee[];
  drivers: Array<{ id: string; name: string; vehicleNumber?: string; email: string; isActive: boolean }>;
  cabs: Cab[];
  routes: TransportRoute[];
  shifts: Shift[];
  onClose: () => void;
  onSubmit: (payload: RosterAssignmentPayload) => Promise<void>;
}

const dateValue = (value: string): string => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.slice(0, 10);

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
};

const dateTimeLocalValue = (value: string): string => {
  const date = new Date(value);
  const offsetDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return offsetDate.toISOString().slice(0, 16);
};

export const RosterAssignmentEditModal = ({
  assignment,
  employees,
  drivers,
  cabs,
  routes,
  shifts,
  onClose,
  onSubmit,
}: RosterAssignmentEditModalProps) => {
  const [serverError, setServerError] = useState<string | null>(null);
  const form = useForm<RosterAssignmentEditValues>({
    resolver: zodResolver(rosterAssignmentEditSchema),
    defaultValues: {
      rosterDate: dateValue(assignment.rosterDate),
      employeeId: assignment.employeeId,
      driverId: assignment.driverId,
      cabId: assignment.cabId,
      routeId: assignment.routeId,
      shiftId: assignment.shiftId,
      pickupLocation: assignment.pickupLocation,
      pickupDateTime: dateTimeLocalValue(assignment.pickupDateTime),
      dropLocation: assignment.dropLocation,
      dropDateTime: dateTimeLocalValue(assignment.dropDateTime),
      transportInstructions: assignment.transportInstructions ?? "",
      status: assignment.status,
      rosterStatus: "P",
    },
  });
  const selectedRouteId = form.watch("routeId");
  const selectedRoute = useMemo(
    () => routes.find((route) => route.id === selectedRouteId),
    [routes, selectedRouteId],
  );
  const pickupLocations = selectedRoute?.pickupLocations ?? [];

  useEffect(() => {
    form.reset({
      rosterDate: dateValue(assignment.rosterDate),
      employeeId: assignment.employeeId,
      driverId: assignment.driverId,
      cabId: assignment.cabId,
      routeId: assignment.routeId,
      shiftId: assignment.shiftId,
      pickupLocation: assignment.pickupLocation,
      pickupDateTime: dateTimeLocalValue(assignment.pickupDateTime),
      dropLocation: assignment.dropLocation,
      dropDateTime: dateTimeLocalValue(assignment.dropDateTime),
      transportInstructions: assignment.transportInstructions ?? "",
      status: assignment.status,
      rosterStatus: "P",
    });
    setServerError(null);
  }, [assignment, form]);

  const submit = form.handleSubmit(async (values) => {
    setServerError(null);
    try {
      const payload: RosterAssignmentPayload = {
        rosterId: assignment.rosterId,
        rosterDate: values.rosterDate,
        employeeId: values.employeeId,
        driverId: values.driverId,
        cabId: values.cabId,
        routeId: values.routeId,
        shiftId: values.shiftId,
        pickupLocation: values.pickupLocation,
        pickupDateTime: values.pickupDateTime,
        dropLocation: values.dropLocation,
        dropDateTime: values.dropDateTime,
        transportInstructions: values.transportInstructions || undefined,
        status: values.status,
        rosterStatus: values.rosterStatus || "P",
        shiftStartDateTime: values.shiftStartDateTime || undefined,
        shiftEndDateTime: values.shiftEndDateTime || undefined,
      };
      await onSubmit(payload);
    } catch (error) {
      setServerError(error instanceof ApiClientError ? error.message : "Unable to save assignment right now.");
    }
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/60 p-4 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="roster-edit-title"
    >
      <div className="my-4 w-full max-w-5xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/20 sm:my-8">
        {/* Header — gradient banner */}
        <div className="relative overflow-hidden bg-gradient-to-br from-blue-600 to-blue-700 px-5 py-5 text-white sm:px-6 sm:py-6">
          <div className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-16 -left-8 h-32 w-32 rounded-full bg-white/5 blur-2xl" />

          <div className="relative flex items-start justify-between gap-3">
            <div className="min-w-0">
              <span className="inline-flex items-center rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-white ring-1 ring-inset ring-white/25 sm:text-[11px]">
                Roster assignment
              </span>
              <h2
                id="roster-edit-title"
                className="mt-2 text-xl font-bold tracking-tight sm:text-2xl"
              >
                Edit roster assignment
              </h2>
              <p className="mt-1 max-w-lg text-xs font-medium leading-relaxed text-blue-100 sm:text-sm">
                Update one employee transport row.
              </p>
            </div>
            <button
              className="shrink-0 rounded-lg border border-white/20 bg-white/10 p-2 text-white transition hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              onClick={onClose}
              aria-label="Close"
            >
              <X size={17} />
            </button>
          </div>
        </div>

        <form className="space-y-5 bg-slate-50 p-4 sm:space-y-6 sm:p-6" onSubmit={(event) => void submit(event)}>
          {serverError ? (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
              {serverError}
            </div>
          ) : null}

          {/* Section: Assignment */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-blue-100 text-blue-600">
                <CalendarDays size={13} />
              </span>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Assignment</h3>
            </div>
            <div className="grid gap-3 sm:gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="label font-semibold">Roster Date *</label>
                <input className="field mt-1.5 text-sm font-medium sm:text-base" type="date" {...form.register("rosterDate")} />
                {form.formState.errors.rosterDate?.message ? (
                  <p className="mt-1 text-xs font-semibold text-red-600">{form.formState.errors.rosterDate.message}</p>
                ) : null}
              </div>
              <div>
                <label className="label font-semibold">Status *</label>
                <select className="field mt-1.5 text-sm font-medium sm:text-base" {...form.register("status")}>
                  <option value="ASSIGNED">Assigned</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
                {form.formState.errors.status?.message ? (
                  <p className="mt-1 text-xs font-semibold text-red-600">{form.formState.errors.status.message}</p>
                ) : null}
              </div>
            </div>
          </div>

          {/* Section: People & vehicle */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-emerald-100 text-emerald-600">
                <User size={13} />
              </span>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">People & vehicle</h3>
            </div>
            <div className="grid gap-3 sm:gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="label font-semibold">Employee *</label>
                <select className="field mt-1.5 text-sm font-medium sm:text-base" {...form.register("employeeId")}>
                  <option value="">Select employee</option>
                  {!employees.some((employee) => employee.id === assignment.employeeId) ? (
                    <option value={assignment.employeeId} disabled>
                      {assignment.employee?.name ?? "Historical employee"} (not active in TaskManager)
                    </option>
                  ) : null}
                  {employees.map((employee) => (
                    <option key={employee.id} value={employee.id}>
                      {employee.empId ?? employee.employeeId ?? employee.username ?? "Employee"} - {employee.name}
                    </option>
                  ))}
                </select>
                {form.formState.errors.employeeId?.message ? (
                  <p className="mt-1 text-xs font-semibold text-red-600">{form.formState.errors.employeeId.message}</p>
                ) : null}
              </div>
              <div>
                <label className="label font-semibold">Driver *</label>
                <select className="field mt-1.5 text-sm font-medium sm:text-base" {...form.register("driverId")}>
                  <option value="">Select driver</option>
                  {drivers.map((driver) => (
                    <option key={driver.id} value={driver.id}>
                      {driver.vehicleNumber ? `${driver.vehicleNumber} - ` : ""}
                      {driver.name}
                    </option>
                  ))}
                </select>
                {form.formState.errors.driverId?.message ? (
                  <p className="mt-1 text-xs font-semibold text-red-600">{form.formState.errors.driverId.message}</p>
                ) : null}
              </div>
              <div>
                <label className="label font-semibold">Cab *</label>
                <select className="field mt-1.5 text-sm font-medium sm:text-base" {...form.register("cabId")}>
                  <option value="">Select cab</option>
                  {cabs.map((cab) => (
                    <option key={cab.id} value={cab.id}>
                      {cab.cabNumber}
                    </option>
                  ))}
                </select>
                {form.formState.errors.cabId?.message ? (
                  <p className="mt-1 text-xs font-semibold text-red-600">{form.formState.errors.cabId.message}</p>
                ) : null}
              </div>
              <div>
                <label className="label font-semibold">Route *</label>
                <select className="field mt-1.5 text-sm font-medium sm:text-base" {...form.register("routeId")}>
                  <option value="">Select route</option>
                  {routes.map((route) => (
                    <option key={route.id} value={route.id}>
                      {route.routeCode} - {route.routeName}
                    </option>
                  ))}
                </select>
                {form.formState.errors.routeId?.message ? (
                  <p className="mt-1 text-xs font-semibold text-red-600">{form.formState.errors.routeId.message}</p>
                ) : null}
              </div>
              <div>
                <label className="label font-semibold">Shift *</label>
                <select className="field mt-1.5 text-sm font-medium sm:text-base" {...form.register("shiftId")}>
                  <option value="">Select shift</option>
                  {shifts.map((shift) => (
                    <option key={shift.id} value={shift.id}>
                      {shift.shiftCode} - {shift.shiftName}
                    </option>
                  ))}
                </select>
                {form.formState.errors.shiftId?.message ? (
                  <p className="mt-1 text-xs font-semibold text-red-600">{form.formState.errors.shiftId.message}</p>
                ) : null}
              </div>
            </div>
          </div>

          {/* Section: Locations & timing */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-amber-100 text-amber-600">
                <MapPin size={13} />
              </span>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Locations & timing</h3>
            </div>
            <div className="grid gap-3 sm:gap-4 sm:grid-cols-2">
              <div>
                <label className="label font-semibold">Pickup Location *</label>
                <input
                  className="field mt-1.5 text-sm font-medium sm:text-base"
                  list="roster-assignment-edit-pickup-locations"
                  {...form.register("pickupLocation")}
                />
                <datalist id="roster-assignment-edit-pickup-locations">
                  {pickupLocations.map((location) => (
                    <option key={location} value={location} />
                  ))}
                </datalist>
                {form.formState.errors.pickupLocation?.message ? (
                  <p className="mt-1 text-xs font-semibold text-red-600">{form.formState.errors.pickupLocation.message}</p>
                ) : null}
              </div>
              <div>
                <label className="label font-semibold">Pickup Date/Time *</label>
                <input className="field mt-1.5 text-sm font-medium sm:text-base" type="datetime-local" {...form.register("pickupDateTime")} />
                {form.formState.errors.pickupDateTime?.message ? (
                  <p className="mt-1 text-xs font-semibold text-red-600">{form.formState.errors.pickupDateTime.message}</p>
                ) : null}
              </div>
              <div>
                <label className="label font-semibold">Drop Location *</label>
                <input className="field mt-1.5 text-sm font-medium sm:text-base" {...form.register("dropLocation")} />
                {form.formState.errors.dropLocation?.message ? (
                  <p className="mt-1 text-xs font-semibold text-red-600">{form.formState.errors.dropLocation.message}</p>
                ) : null}
              </div>
              <div>
                <label className="label font-semibold">Drop Date/Time *</label>
                <input className="field mt-1.5 text-sm font-medium sm:text-base" type="datetime-local" {...form.register("dropDateTime")} />
                {form.formState.errors.dropDateTime?.message ? (
                  <p className="mt-1 text-xs font-semibold text-red-600">{form.formState.errors.dropDateTime.message}</p>
                ) : null}
              </div>
            </div>
          </div>

          {/* Section: Notes */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-100 text-slate-600">
                <Settings2 size={13} />
              </span>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Notes</h3>
            </div>
            <div>
              <label className="label font-semibold">Transport Instructions</label>
              <textarea
                className="field mt-1.5 min-h-24 resize-y text-sm font-medium sm:text-base"
                placeholder="Add any special instructions for the driver or employee..."
                {...form.register("transportInstructions")}
              />
            </div>
          </div>

          {/* Footer buttons */}
          <div className="flex flex-col-reverse gap-2.5 border-t border-slate-200 pt-4 sm:flex-row sm:justify-end sm:gap-3 sm:pt-5">
            <button
              type="button"
              className="btn-secondary w-full justify-center px-4 py-2.5 text-sm font-semibold sm:w-auto"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-500/25 transition hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-500/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-70 sm:w-auto"
              type="submit"
              disabled={form.formState.isSubmitting}
            >
              {form.formState.isSubmitting ? "Saving..." : "Save assignment"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};