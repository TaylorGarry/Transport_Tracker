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
//   // Add these fields for full update support
//   rosterStatus: z.string().optional(),
//   shiftStartDateTime: z.string().optional(),
//   shiftEndDateTime: z.string().optional(),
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
//       rosterStatus: "P",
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
//       rosterStatus: "P",
//     });
//     setServerError(null);
//   }, [assignment, form]);

//   const submit = form.handleSubmit(async (values) => {
//     setServerError(null);
//     try {
//       // Build the payload with all required fields
//       const payload: RosterAssignmentPayload = {
//         rosterId: assignment.rosterId,
//         rosterDate: values.rosterDate,
//         employeeId: values.employeeId,
//         driverId: values.driverId,
//         cabId: values.cabId,
//         routeId: values.routeId,
//         shiftId: values.shiftId,
//         pickupLocation: values.pickupLocation,
//         pickupDateTime: values.pickupDateTime,
//         dropLocation: values.dropLocation,
//         dropDateTime: values.dropDateTime,
//         transportInstructions: values.transportInstructions || undefined,
//         status: values.status,
//         rosterStatus: values.rosterStatus || "P",
//         shiftStartDateTime: values.shiftStartDateTime || undefined,
//         shiftEndDateTime: values.shiftEndDateTime || undefined,
//       };
//       await onSubmit(payload);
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
import { X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ApiClientError } from "../../api/client";
import type { Cab, Employee, RosterAssignment, Shift, TransportRoute } from "../../types/api";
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
  // Add these fields for full update support
  rosterStatus: z.string().optional(),
  shiftStartDateTime: z.string().optional(),
  shiftEndDateTime: z.string().optional(),
});

type RosterAssignmentEditValues = z.infer<typeof rosterAssignmentEditSchema>;

interface RosterAssignmentEditModalProps {
  assignment: RosterAssignment;
  employees: Employee[];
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
      // Build the payload with all required fields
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
    <div className="fixed inset-0 z-50 overflow-y-auto bg-ink/45 p-4">
      <div className="mx-auto max-w-5xl rounded-md bg-white shadow-panel">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <h2 className="text-lg font-bold text-ink">Edit roster assignment</h2>
            <p className="text-sm text-steel">Update one employee transport row.</p>
          </div>
          <button className="btn-secondary px-2" onClick={onClose} aria-label="Close">
            <X size={17} />
          </button>
        </div>
        <form className="space-y-5 p-5" onSubmit={(event) => void submit(event)}>
          {serverError ? <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{serverError}</div> : null}
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <div>
              <label className="label">Roster Date *</label>
              <input className="field mt-2" type="date" {...form.register("rosterDate")} />
            </div>
            <div>
              <label className="label">Employee *</label>
              <select className="field mt-2" {...form.register("employeeId")}>
                <option value="">Select employee</option>
                {employees.map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {employee.employeeId} - {employee.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Driver *</label>
              <select className="field mt-2" {...form.register("driverId")}>
                <option value="">Select driver</option>
                {drivers.map((driver) => (
                  <option key={driver.id} value={driver.id}>
                    {driver.vehicleNumber ? `${driver.vehicleNumber} - ` : ""}
                    {driver.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Cab *</label>
              <select className="field mt-2" {...form.register("cabId")}>
                <option value="">Select cab</option>
                {cabs.map((cab) => (
                  <option key={cab.id} value={cab.id}>
                    {cab.cabNumber}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Route *</label>
              <select className="field mt-2" {...form.register("routeId")}>
                <option value="">Select route</option>
                {routes.map((route) => (
                  <option key={route.id} value={route.id}>
                    {route.routeCode} - {route.routeName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Shift *</label>
              <select className="field mt-2" {...form.register("shiftId")}>
                <option value="">Select shift</option>
                {shifts.map((shift) => (
                  <option key={shift.id} value={shift.id}>
                    {shift.shiftCode} - {shift.shiftName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Pickup Location *</label>
              <input className="field mt-2" list="roster-assignment-edit-pickup-locations" {...form.register("pickupLocation")} />
              <datalist id="roster-assignment-edit-pickup-locations">
                {pickupLocations.map((location) => (
                  <option key={location} value={location} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="label">Pickup Date/Time *</label>
              <input className="field mt-2" type="datetime-local" {...form.register("pickupDateTime")} />
            </div>
            <div>
              <label className="label">Drop Location *</label>
              <input className="field mt-2" {...form.register("dropLocation")} />
            </div>
            <div>
              <label className="label">Drop Date/Time *</label>
              <input className="field mt-2" type="datetime-local" {...form.register("dropDateTime")} />
            </div>
            <div>
              <label className="label">Status *</label>
              <select className="field mt-2" {...form.register("status")}>
                <option value="ASSIGNED">Assigned</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>
            <div className="md:col-span-2 xl:col-span-3">
              <label className="label">Transport Instructions</label>
              <textarea className="field mt-2 min-h-24" {...form.register("transportInstructions")} />
            </div>
          </div>
          <div className="flex justify-end gap-3 border-t border-line pt-5">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button className="btn-primary" type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? "Saving..." : "Save assignment"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};