// import { zodResolver } from "@hookform/resolvers/zod";
// import { Plus, Trash2, X } from "lucide-react";
// import { useEffect, useMemo, useState } from "react";
// import { useFieldArray, useForm, type FieldErrors } from "react-hook-form";
// import { z } from "zod";
// import { ApiClientError } from "../../api/client";
// import type { Cab, Employee, Shift, TransportRoute, WeeklyRoster } from "../../types/api";
// import type { BulkRosterAssignmentPayload } from "./rostersApi";

// const rosterAssignmentEmployeeSchema = z.object({
//   employeeId: z.string().trim().min(1, "Employee is required."),
//   pickupLocation: z.string().trim().min(1, "Pickup location is required."),
//   pickupTime: z.string().trim().min(1, "Pickup time is required."),
// });

// const rosterAssignmentSchema = z.object({
//   rosterDates: z.array(z.string().trim().min(1, "Roster date is required.")).min(1, "Select at least one roster date."),
//   employeeAssignments: z.array(rosterAssignmentEmployeeSchema).min(1, "Select at least one employee."),
//   driverId: z.string().trim().min(1, "Driver is required."),
//   cabId: z.string().trim().min(1, "Cab is required."),
//   routeId: z.string().trim().min(1, "Route is required."),
//   shiftId: z.string().trim().min(1, "Shift is required."),
//   pickupTime: z.string().trim().min(1, "Pickup time is required."),
//   dropLocation: z.string().trim().min(1, "Drop location is required."),
//   dropTime: z.string().trim().min(1, "Drop time is required."),
//   transportInstructions: z.string().trim().optional(),
//   status: z.enum(["ASSIGNED", "CANCELLED"]),
// }).superRefine((value, context) => {
//   const selectedEmployees = value.employeeAssignments
//     .map((assignment) => assignment.employeeId)
//     .filter(Boolean);
//   const duplicateEmployeeId = selectedEmployees.find((employeeId, index) => selectedEmployees.indexOf(employeeId) !== index);

//   if (duplicateEmployeeId) {
//     context.addIssue({
//       code: "custom",
//       path: ["employeeAssignments"],
//       message: "Each selected employee must be unique.",
//     });
//   }
// });

// type RosterAssignmentFormValues = z.infer<typeof rosterAssignmentSchema>;

// const getValidationToastMessage = (errors: FieldErrors<RosterAssignmentFormValues>): string => {
//   if (errors.rosterDates) return "Please select at least one Roster Date.";
//   if (errors.driverId) return "Please select a Driver.";
//   if (errors.cabId) return "Please select a Cab.";
//   if (errors.routeId) return "Please select a Route.";

//   const employeeErrors = errors.employeeAssignments;
//   if (Array.isArray(employeeErrors)) {
//     const employeeError = employeeErrors.find(Boolean);
//     if (employeeError?.employeeId) return "Please select an Employee.";
//     if (employeeError?.pickupLocation) return "Please fill the Pickup Location.";
//     if (employeeError?.pickupTime) return "Please fill the Employee Pickup Time.";
//   }
//   if (employeeErrors?.message) return employeeErrors.message;

//   if (errors.shiftId) return "Please select a Shift.";
//   if (errors.pickupTime) return "Please fill the Pickup Time.";
//   if (errors.dropLocation) return "Please fill the Drop Location.";
//   if (errors.dropTime) return "Please fill the Drop Time.";
//   return "Please fill all required fields.";
// };

// const toDateValue = (value: Date): string => {
//   const year = value.getFullYear();
//   const month = String(value.getMonth() + 1).padStart(2, '0');
//   const day = String(value.getDate()).padStart(2, '0');
//   return `${year}-${month}-${day}`;
// };

// const getRosterDateValues = (roster: WeeklyRoster): string[] => {
//   console.log('===== getRosterDateValues START =====');
//   console.log('Roster weekStartDate:', roster.weekStartDate);
//   console.log('Roster weekEndDate:', roster.weekEndDate);
  
//   // Parse dates using local timezone
//   const startDate = new Date(roster.weekStartDate);
//   const endDate = new Date(roster.weekEndDate);
  
//   console.log('Parsed startDate:', startDate);
//   console.log('Parsed endDate:', endDate);
  
//   // Set to beginning of day in local timezone
//   const start = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
//   const end = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());
  
//   console.log('Normalized start:', start);
//   console.log('Normalized end:', end);
  
//   const dates: string[] = [];
//   const cursor = new Date(start);
  
//   while (cursor.getTime() <= end.getTime()) {
//     const dateStr = toDateValue(cursor);
//     dates.push(dateStr);
//     console.log(`Added date: ${dateStr} (${cursor.toISOString()})`);
//     cursor.setDate(cursor.getDate() + 1);
//   }
  
//   console.log('Final dates array:', dates);
//   console.log('===== getRosterDateValues END =====');
  
//   return dates;
// };

// const formatDateChoice = (dateValue: string): string => {
//   const [year, month, day] = dateValue.split('-').map(Number);
//   const date = new Date(year, month - 1, day);
//   return date.toLocaleDateString("en-IN", {
//     weekday: "short",
//     day: "2-digit",
//     month: "short",
//   });
// };

// const getDateWithTime = (dateStr: string, timeStr: string): string => {
//   console.log(`===== getDateWithTime START =====`);
//   console.log(`dateStr: ${dateStr}, timeStr: ${timeStr}`);
  
//   // Convert to ISO format with time
//   const [year, month, day] = dateStr.split('-').map(Number);
//   const date = new Date(year, month - 1, day);
//   const [hours, minutes] = timeStr.split(':').map(Number);
//   date.setHours(hours, minutes, 0, 0);
  
//   const isoString = date.toISOString();
//   console.log(`Created date: ${date.toString()}`);
//   console.log(`ISO string: ${isoString}`);
//   console.log(`===== getDateWithTime END =====`);
  
//   return isoString;
// };

// interface RosterAssignmentFormModalProps {
//   roster: WeeklyRoster;
//   employees: Employee[];
//   drivers: Array<{ id: string; name: string; vehicleNumber?: string; email: string; isActive: boolean }>;
//   cabs: Cab[];
//   routes: TransportRoute[];
//   shifts: Shift[];
//   onClose: () => void;
//   onSubmit: (payload: BulkRosterAssignmentPayload) => Promise<void>;
// }

// export const RosterAssignmentFormModal = ({
//   roster,
//   employees,
//   drivers,
//   cabs,
//   routes,
//   shifts,
//   onClose,
//   onSubmit,
// }: RosterAssignmentFormModalProps) => {
//   const [serverError, setServerError] = useState<string | null>(null);
//   const [validationToast, setValidationToast] = useState<string | null>(null);
//   const rosterDateValues = useMemo(() => getRosterDateValues(roster), [roster]);
  
//   console.log('rosterDateValues from useMemo:', rosterDateValues);
  
//   const form = useForm<RosterAssignmentFormValues>({
//     resolver: zodResolver(rosterAssignmentSchema),
//     defaultValues: {
//       rosterDates: rosterDateValues,
//       employeeAssignments: [{ employeeId: "", pickupLocation: "", pickupTime: "" }],
//       driverId: "",
//       cabId: "",
//       routeId: "",
//       shiftId: "",
//       pickupTime: "",
//       dropLocation: "",
//       dropTime: "",
//       transportInstructions: "",
//       status: "ASSIGNED",
//     },
//   });
//   const { fields, append, remove } = useFieldArray({
//     control: form.control,
//     name: "employeeAssignments",
//   });
//   const selectedRouteId = form.watch("routeId");
//   const selectedRoute = useMemo(
//     () => routes.find((route) => route.id === selectedRouteId),
//     [routes, selectedRouteId],
//   );
//   const pickupLocations = selectedRoute?.pickupLocations ?? [];
//   const pickupTimeValue = form.watch("pickupTime");

//   useEffect(() => {
//     console.log('===== useEffect RESET =====');
//     console.log('Resetting form with rosterDateValues:', rosterDateValues);
//     form.reset({
//       rosterDates: rosterDateValues,
//       employeeAssignments: [{ employeeId: "", pickupLocation: "", pickupTime: "" }],
//       driverId: "",
//       cabId: "",
//       routeId: "",
//       shiftId: "",
//       pickupTime: "",
//       dropLocation: "",
//       dropTime: "",
//       transportInstructions: "",
//       status: "ASSIGNED",
//     });
//     setServerError(null);
//     console.log('===== useEffect RESET END =====');
//   }, [form, rosterDateValues]);

//   useEffect(() => {
//     if (!validationToast) return;
//     const timeoutId = window.setTimeout(() => setValidationToast(null), 4000);
//     return () => window.clearTimeout(timeoutId);
//   }, [validationToast]);

//   const submit = form.handleSubmit(async (values) => {
//     console.log('===== SUBMIT START =====');
//     console.log('Form values:', values);
    
//     setServerError(null);
//     const rosterDates = [...values.rosterDates].sort();
//     console.log('Sorted rosterDates:', rosterDates);
    
//     try {
//       // Get pickup and drop times
//       const pickupTime = values.pickupTime;
//       const dropTime = values.dropTime;
      
//       console.log(`pickupTime: ${pickupTime}, dropTime: ${dropTime}`);
      
//       // Use the first date for pickup and drop datetime
//       const firstRosterDate = rosterDates[0];
//       console.log('firstRosterDate:', firstRosterDate);
      
//       // Create ISO datetime strings
//       const pickupDateTime = getDateWithTime(firstRosterDate, pickupTime);
//       const dropDateTime = getDateWithTime(firstRosterDate, dropTime);
      
//       const payload: BulkRosterAssignmentPayload = {
//         rosterId: roster.id,
//         rosterDates,
//         employeeAssignments: values.employeeAssignments,
//         driverId: values.driverId,
//         cabId: values.cabId,
//         routeId: values.routeId,
//         shiftId: values.shiftId,
//         pickupDateTime,
//         dropLocation: values.dropLocation,
//         dropDateTime,
//         transportInstructions: values.transportInstructions || undefined,
//         status: values.status,
//         rosterStatus: "P",
//       };
      
//       console.log('Final payload to send:', JSON.stringify(payload, null, 2));
//       console.log('===== SUBMIT END =====');
      
//       await onSubmit(payload);
//     } catch (error) {
//       console.error('Submit error:', error);
//       setServerError(error instanceof ApiClientError ? error.message : "Unable to save assignment right now.");
//     }
//   }, (errors) => {
//     setValidationToast(getValidationToastMessage(errors));
//   });

//   return (
//     <div className="fixed inset-0 z-50 overflow-y-auto bg-ink/55 p-3 sm:p-6">
//       {validationToast ? (
//         <div className="fixed right-4 top-4 z-[60] max-w-sm rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 shadow-panel" role="alert">
//           {validationToast}
//         </div>
//       ) : null}
//       <div className="mx-auto max-w-6xl overflow-hidden rounded-xl border border-cargo/15 bg-white shadow-panel">
//         <div className="flex items-start justify-between gap-4 bg-cargo px-5 py-5 text-white sm:px-7">
//           <div>
//             <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/70">Roster planning</p>
//             <h2 className="mt-1 text-xl font-bold">Create roster assignment</h2>
//             <p className="mt-1 text-sm text-white/80">Assign employees to the same cab route with their own pickup points.</p>
//           </div>
//           <button className="shrink-0 rounded-md border border-white/40 bg-white/10 p-2 text-white transition hover:bg-white/20" onClick={onClose} aria-label="Close">
//             <X size={17} />
//           </button>
//         </div>
//         <form className="space-y-5 bg-mist/70 p-4 sm:space-y-6 sm:p-6" onSubmit={(event) => void submit(event)}>
//           {serverError ? <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{serverError}</div> : null}
//           <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
//             <div className="rounded-xl border border-cargo/15 bg-white p-4 shadow-sm md:col-span-2 xl:col-span-3">
//               <div className="flex items-center justify-between gap-3">
//                 <label className="label font-semibold">Roster Dates *</label>
//                 <span className="rounded-full bg-cargo/10 px-2.5 py-1 text-xs font-semibold text-cargo">Choose one or more</span>
//               </div>
//               <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
//                 {rosterDateValues.map((dateValue) => (
//                   <label key={dateValue} className="flex min-h-11 items-center gap-2 rounded-lg border border-line bg-mist/60 px-3 py-2 text-sm font-medium text-rail transition hover:border-cargo/40 hover:bg-cargo/5">
//                     <input className="h-4 w-4 accent-cargo" type="checkbox" value={dateValue} {...form.register("rosterDates")} />
//                     <span>{formatDateChoice(dateValue)}</span>
//                   </label>
//                 ))}
//               </div>
//               <p className="mt-1 text-xs text-red-600">{form.formState.errors.rosterDates?.message}</p>
//             </div>
//             <div className="rounded-xl border border-cargo/15 bg-white p-4 shadow-sm">
//               <label className="label">Driver *</label>
//               <select className="field mt-2 border-cargo/20 bg-mist focus:border-cargo" {...form.register("driverId")}>
//                 <option value="">Select driver</option>
//                 {drivers.map((driver) => (
//                   <option key={driver.id} value={driver.id}>
//                     {driver.vehicleNumber ? `${driver.vehicleNumber} - ` : ""}
//                     {driver.name}
//                   </option>
//                 ))}
//               </select>
//             </div>
//             <div className="rounded-xl border border-cargo/15 bg-white p-4 shadow-sm">
//               <label className="label">Cab *</label>
//               <select className="field mt-2 border-cargo/20 bg-mist focus:border-cargo" {...form.register("cabId")}>
//                 <option value="">Select cab</option>
//                 {cabs.map((cab) => (
//                   <option key={cab.id} value={cab.id}>
//                     {cab.cabNumber}
//                   </option>
//                 ))}
//               </select>
//             </div>
//             <div className="rounded-xl border border-cargo/15 bg-white p-4 shadow-sm">
//               <label className="label">Route *</label>
//               <select className="field mt-2 border-cargo/20 bg-mist focus:border-cargo" {...form.register("routeId")}>
//                 <option value="">Select route</option>
//                 {routes.map((route) => (
//                   <option key={route.id} value={route.id}>
//                     {route.routeCode} - {route.routeName}
//                   </option>
//                 ))}
//               </select>
//             </div>
//             <div className="rounded-xl border border-cargo/15 bg-white p-4 shadow-sm md:col-span-2 xl:col-span-3 sm:p-5">
//               <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
//                 <div>
//                   <label className="label font-semibold">Employees and Pickup Locations *</label>
//                   <p className="mt-1 text-xs text-steel">Add each employee’s pickup point and time.</p>
//                 </div>
//                 <button
//                   type="button"
//                   className="btn-secondary shrink-0 px-3 py-2"
//                   onClick={() => append({ employeeId: "", pickupLocation: "", pickupTime: pickupTimeValue || "" })}
//                 >
//                   <Plus size={16} />
//                   Add Employee
//                 </button>
//               </div>
//               <div className="mt-4 space-y-3">
//                 {fields.map((field, index) => (
//                   <div key={field.id} className="grid gap-3 rounded-lg border border-line bg-mist/80 p-3 sm:p-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,180px)_auto]">
//                     <div>
//                       <label className="label">Employee</label>
//                       <select className="field mt-2" {...form.register(`employeeAssignments.${index}.employeeId`)}>
//                         <option value="">Select employee</option>
//                         {employees.map((employee) => (
//                           <option key={employee.id} value={employee.id}>
//                             {employee.employeeId} - {employee.name}
//                           </option>
//                         ))}
//                       </select>
//                       <p className="mt-1 text-xs text-red-600">{form.formState.errors.employeeAssignments?.[index]?.employeeId?.message}</p>
//                     </div>
//                     <div>
//                       <label className="label">Pickup Location</label>
//                       <input className="field mt-2" list="roster-assignment-pickup-locations" {...form.register(`employeeAssignments.${index}.pickupLocation`)} />
//                       <p className="mt-1 text-xs text-red-600">{form.formState.errors.employeeAssignments?.[index]?.pickupLocation?.message}</p>
//                     </div>
//                     <div>
//                       <label className="label">Pickup Time</label>
//                       <input className="field mt-2" type="time" {...form.register(`employeeAssignments.${index}.pickupTime`)} />
//                       <p className="mt-1 text-xs text-red-600">{form.formState.errors.employeeAssignments?.[index]?.pickupTime?.message}</p>
//                     </div>
//                     <button
//                       type="button"
//                       className="btn-secondary self-end px-2.5"
//                       onClick={() => remove(index)}
//                       disabled={fields.length === 1}
//                       aria-label="Remove employee"
//                     >
//                       <Trash2 size={16} />
//                     </button>
//                   </div>
//                 ))}
//               </div>
//               <datalist id="roster-assignment-pickup-locations">
//                 {pickupLocations.map((location) => (
//                   <option key={location} value={location} />
//                 ))}
//               </datalist>
//               <p className="mt-1 text-xs text-red-600">{form.formState.errors.employeeAssignments?.message}</p>
//             </div>
//             <div className="rounded-xl border border-line bg-white p-4 shadow-sm">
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
//             <div className="rounded-xl border border-line bg-white p-4 shadow-sm">
//               <label className="label">Pickup Time *</label>
//               <input className="field mt-2" type="time" {...form.register("pickupTime")} />
//             </div>
//             <div className="rounded-xl border border-line bg-white p-4 shadow-sm">
//               <label className="label">Drop Location *</label>
//               <input className="field mt-2" {...form.register("dropLocation")} />
//             </div>
//             <div className="rounded-xl border border-line bg-white p-4 shadow-sm">
//               <label className="label">Drop Time *</label>
//               <input className="field mt-2" type="time" {...form.register("dropTime")} />
//             </div>
//             <div className="rounded-xl border border-line bg-white p-4 shadow-sm md:col-span-2 xl:col-span-3">
//               <label className="label font-semibold">Transport Instructions</label>
//               <textarea className="field mt-2 min-h-24" {...form.register("transportInstructions")} />
//             </div>
//             <div className="rounded-xl border border-line bg-white p-4 shadow-sm">
//               <label className="label">Status *</label>
//               <select className="field mt-2" {...form.register("status")}>
//                 <option value="ASSIGNED">Assigned</option>
//                 <option value="CANCELLED">Cancelled</option>
//               </select>
//             </div>
//           </div>
//           <div className="flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:justify-end">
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
import { Plus, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useFieldArray, useForm, type FieldErrors } from "react-hook-form";
import { z } from "zod";
import { ApiClientError } from "../../api/client";
import type { Cab, Employee, Shift, TransportRoute, WeeklyRoster } from "../../types/api";
import type { BulkRosterAssignmentPayload } from "./rostersApi";

const rosterAssignmentEmployeeSchema = z.object({
  employeeId: z.string().trim().min(1, "Employee is required."),
  pickupLocation: z.string().trim().min(1, "Pickup location is required."),
  pickupTime: z.string().trim().min(1, "Pickup time is required."),
  startDropTime: z.string().trim().min(1, "Start drop time is required."),
  endDropTime: z.string().trim().min(1, "End drop time is required."),
});

const rosterAssignmentSchema = z.object({
  rosterDates: z.array(z.string().trim().min(1, "Roster date is required.")).min(1, "Select at least one roster date."),
  employeeAssignments: z.array(rosterAssignmentEmployeeSchema).min(1, "Select at least one employee."),
  driverId: z.string().trim().min(1, "Driver is required."),
  cabId: z.string().trim().min(1, "Cab is required."),
  routeId: z.string().trim().min(1, "Route is required."),
  shiftId: z.string().trim().min(1, "Shift is required."),
  pickupTime: z.string().trim().min(1, "Pickup time is required."),
  dropLocation: z.string().trim().min(1, "Drop location is required."),
  dropTime: z.string().trim().min(1, "Drop time is required."),
  transportInstructions: z.string().trim().optional(),
  status: z.enum(["ASSIGNED", "CANCELLED"]),
}).superRefine((value, context) => {
  const selectedEmployees = value.employeeAssignments
    .map((assignment) => assignment.employeeId)
    .filter(Boolean);
  const duplicateEmployeeId = selectedEmployees.find((employeeId, index) => selectedEmployees.indexOf(employeeId) !== index);

  if (duplicateEmployeeId) {
    context.addIssue({
      code: "custom",
      path: ["employeeAssignments"],
      message: "Each selected employee must be unique.",
    });
  }
});

type RosterAssignmentFormValues = z.infer<typeof rosterAssignmentSchema>;

const getValidationToastMessage = (errors: FieldErrors<RosterAssignmentFormValues>): string => {
  if (errors.rosterDates) return "Please select at least one Roster Date.";
  if (errors.driverId) return "Please select a Driver.";
  if (errors.cabId) return "Please select a Cab.";
  if (errors.routeId) return "Please select a Route.";

  const employeeErrors = errors.employeeAssignments;
  if (Array.isArray(employeeErrors)) {
    const employeeError = employeeErrors.find(Boolean);
    if (employeeError?.employeeId) return "Please select an Employee.";
    if (employeeError?.pickupLocation) return "Please fill the Pickup Location.";
    if (employeeError?.pickupTime) return "Please fill the Employee Pickup Time.";
    if (employeeError?.startDropTime) return "Please fill the Employee Start Drop Time.";
    if (employeeError?.endDropTime) return "Please fill the Employee End Drop Time.";
  }
  if (employeeErrors?.message) return employeeErrors.message;

  if (errors.shiftId) return "Please select a Shift.";
  if (errors.pickupTime) return "Please fill the Pickup Time.";
  if (errors.dropLocation) return "Please fill the Drop Location.";
  if (errors.dropTime) return "Please fill the Drop Time.";
  return "Please fill all required fields.";
};

const toDateValue = (value: Date): string => {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getRosterDateValues = (roster: WeeklyRoster): string[] => {
  const startDate = new Date(roster.weekStartDate);
  const endDate = new Date(roster.weekEndDate);
  const start = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
  const end = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());
  const dates: string[] = [];
  const cursor = new Date(start);
  while (cursor.getTime() <= end.getTime()) {
    dates.push(toDateValue(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return dates;
};

const formatDateChoice = (dateValue: string): string => {
  const [year, month, day] = dateValue.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "2-digit",
    month: "short",
  });
};

const getDateWithTime = (dateStr: string, timeStr: string): string => {
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  const [hours, minutes] = timeStr.split(':').map(Number);
  date.setHours(hours, minutes, 0, 0);
  return date.toISOString();
};

interface RosterAssignmentFormModalProps {
  roster: WeeklyRoster;
  employees: Employee[];
  drivers: Array<{ id: string; name: string; vehicleNumber?: string; email: string; isActive: boolean }>;
  cabs: Cab[];
  routes: TransportRoute[];
  shifts: Shift[];
  onClose: () => void;
  onSubmit: (payload: BulkRosterAssignmentPayload) => Promise<void>;
}

export const RosterAssignmentFormModal = ({
  roster,
  employees,
  drivers,
  cabs,
  routes,
  shifts,
  onClose,
  onSubmit,
}: RosterAssignmentFormModalProps) => {
  const [serverError, setServerError] = useState<string | null>(null);
  const [validationToast, setValidationToast] = useState<string | null>(null);
  const rosterDateValues = useMemo(() => getRosterDateValues(roster), [roster]);

  const form = useForm<RosterAssignmentFormValues>({
    resolver: zodResolver(rosterAssignmentSchema),
    defaultValues: {
      rosterDates: rosterDateValues,
      employeeAssignments: [{ employeeId: "", pickupLocation: "", pickupTime: "", startDropTime: "", endDropTime: "" }],
      driverId: "",
      cabId: "",
      routeId: "",
      shiftId: "",
      pickupTime: "",
      dropLocation: "",
      dropTime: "",
      transportInstructions: "",
      status: "ASSIGNED",
    },
  });
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "employeeAssignments",
  });
  const selectedRouteId = form.watch("routeId");
  const selectedRoute = useMemo(
    () => routes.find((route) => route.id === selectedRouteId),
    [routes, selectedRouteId],
  );
  const pickupLocations = selectedRoute?.pickupLocations ?? [];
  const pickupTimeValue = form.watch("pickupTime");

  useEffect(() => {
    form.reset({
      rosterDates: rosterDateValues,
      employeeAssignments: [{ employeeId: "", pickupLocation: "", pickupTime: "", startDropTime: "", endDropTime: "" }],
      driverId: "",
      cabId: "",
      routeId: "",
      shiftId: "",
      pickupTime: "",
      dropLocation: "",
      dropTime: "",
      transportInstructions: "",
      status: "ASSIGNED",
    });
    setServerError(null);
  }, [form, rosterDateValues]);

  useEffect(() => {
    if (!validationToast) return;
    const timeoutId = window.setTimeout(() => setValidationToast(null), 4000);
    return () => window.clearTimeout(timeoutId);
  }, [validationToast]);

  const submit = form.handleSubmit(async (values) => {
    setServerError(null);
    const rosterDates = [...values.rosterDates].sort();
    try {
      const pickupTime = values.pickupTime;
      const dropTime = values.dropTime;
      const firstRosterDate = rosterDates[0];
      const pickupDateTime = getDateWithTime(firstRosterDate, pickupTime);
      const dropDateTime = getDateWithTime(firstRosterDate, dropTime);

      const payload: BulkRosterAssignmentPayload = {
        rosterId: roster.id,
        rosterDates,
        employeeAssignments: values.employeeAssignments,
        driverId: values.driverId,
        cabId: values.cabId,
        routeId: values.routeId,
        shiftId: values.shiftId,
        pickupDateTime,
        dropLocation: values.dropLocation,
        dropDateTime,
        transportInstructions: values.transportInstructions || undefined,
        status: values.status,
        rosterStatus: "P",
      };

      await onSubmit(payload);
    } catch (error) {
      setServerError(error instanceof ApiClientError ? error.message : "Unable to save assignment right now.");
    }
  }, (errors) => {
    setValidationToast(getValidationToastMessage(errors));
  });

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-blue-950/55 p-3 sm:p-6">
      {validationToast ? (
        <div className="fixed right-4 top-4 z-[60] max-w-sm rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700 shadow-panel" role="alert">
          {validationToast}
        </div>
      ) : null}
      <div className="mx-auto max-w-6xl overflow-hidden rounded-xl border border-blue-300 bg-white shadow-panel">
        <div className="flex items-start justify-between gap-4 bg-blue-300 px-5 py-5 text-blue-950 sm:px-7">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-800">Roster planning</p>
            <h2 className="mt-1 text-xl font-bold">Create roster assignment</h2>
            <p className="mt-1 text-sm font-bold text-blue-900">Assign employees to the same cab route with their own pickup points.</p>
          </div>
          <button className="shrink-0 rounded-md border border-blue-700/40 bg-blue-700/10 p-2 text-blue-950 transition hover:bg-blue-700/20" onClick={onClose} aria-label="Close">
            <X size={17} />
          </button>
        </div>
        <form className="space-y-5 bg-blue-50/70 p-4 sm:space-y-6 sm:p-6" onSubmit={(event) => void submit(event)}>
          {serverError ? <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm font-bold text-red-700">{serverError}</div> : null}
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            <div className="rounded-xl border border-blue-300 bg-white p-4 shadow-sm md:col-span-2 xl:col-span-3">
              <div className="flex items-center justify-between gap-3">
                <label className="label font-bold">Roster Dates *</label>
                <span className="rounded-full bg-blue-200 px-2.5 py-1 text-xs font-bold text-blue-900">Choose one or more</span>
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {rosterDateValues.map((dateValue) => (
                  <label key={dateValue} className="flex min-h-11 items-center gap-2 rounded-lg border border-line bg-blue-50/60 px-3 py-2 text-sm font-bold text-rail transition hover:border-blue-400 hover:bg-blue-50">
                    <input className="h-4 w-4 accent-blue-700" type="checkbox" value={dateValue} {...form.register("rosterDates")} />
                    <span>{formatDateChoice(dateValue)}</span>
                  </label>
                ))}
              </div>
              <p className="mt-1 text-xs font-bold text-red-600">{form.formState.errors.rosterDates?.message}</p>
            </div>
            <div className="rounded-xl border border-blue-300 bg-white p-4 shadow-sm">
              <label className="label font-bold">Driver *</label>
              <select className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" {...form.register("driverId")}>
                <option value="">Select driver</option>
                {drivers.map((driver) => (
                  <option key={driver.id} value={driver.id}>
                    {driver.vehicleNumber ? `${driver.vehicleNumber} - ` : ""}
                    {driver.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="rounded-xl border border-blue-300 bg-white p-4 shadow-sm">
              <label className="label font-bold">Cab *</label>
              <select className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" {...form.register("cabId")}>
                <option value="">Select cab</option>
                {cabs.map((cab) => (
                  <option key={cab.id} value={cab.id}>
                    {cab.cabNumber}
                  </option>
                ))}
              </select>
            </div>
            <div className="rounded-xl border border-blue-300 bg-white p-4 shadow-sm">
              <label className="label font-bold">Route *</label>
              <select className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" {...form.register("routeId")}>
                <option value="">Select route</option>
                {routes.map((route) => (
                  <option key={route.id} value={route.id}>
                    {route.routeCode} - {route.routeName}
                  </option>
                ))}
              </select>
            </div>
            <div className="rounded-xl border border-blue-300 bg-white p-4 shadow-sm md:col-span-2 xl:col-span-3 sm:p-5">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <label className="label font-bold">Employees and Pickup Locations *</label>
                  <p className="mt-1 text-xs font-bold text-steel">Add each employee's pickup point and time.</p>
                </div>
                <button
                  type="button"
                  className="btn-secondary shrink-0 px-3 py-2 font-bold"
                  onClick={() => append({ employeeId: "", pickupLocation: "", pickupTime: pickupTimeValue || "", startDropTime: "", endDropTime: "" })}
                >
                  <Plus size={16} />
                  Add Employee
                </button>
              </div>
              <div className="mt-4 space-y-3">
                {fields.map((field, index) => (
                  <div key={field.id} className="grid gap-3 rounded-lg border border-blue-200 bg-blue-50/80 p-3 sm:p-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,180px)_minmax(0,180px)_minmax(0,180px)_auto]">
                    <div>
                      <label className="label font-bold">Employee</label>
                      <select className="field mt-2 border-blue-400 bg-white focus:border-blue-600 text-base font-bold" {...form.register(`employeeAssignments.${index}.employeeId`)}>
                        <option value="">Select employee</option>
                        {employees.map((employee) => (
                          <option key={employee.id} value={employee.id}>
                            {employee.employeeId} - {employee.name}
                          </option>
                        ))}
                      </select>
                      <p className="mt-1 text-xs font-bold text-red-600">{form.formState.errors.employeeAssignments?.[index]?.employeeId?.message}</p>
                    </div>
                    <div>
                      <label className="label font-bold">Pickup Location</label>
                      <input className="field mt-2 border-blue-400 bg-white focus:border-blue-600 text-base font-bold" list="roster-assignment-pickup-locations" {...form.register(`employeeAssignments.${index}.pickupLocation`)} />
                      <p className="mt-1 text-xs font-bold text-red-600">{form.formState.errors.employeeAssignments?.[index]?.pickupLocation?.message}</p>
                    </div>
                    <div>
                      <label className="label font-bold">Pickup Time</label>
                      <input className="field mt-2 border-blue-400 bg-white focus:border-blue-600 text-base font-bold" type="time" {...form.register(`employeeAssignments.${index}.pickupTime`)} />
                      <p className="mt-1 text-xs font-bold text-red-600">{form.formState.errors.employeeAssignments?.[index]?.pickupTime?.message}</p>
                    </div>
                    <div>
                      <label className="label font-bold">Start Drop Time</label>
                      <input className="field mt-2 border-blue-400 bg-white focus:border-blue-600 text-base font-bold" type="time" {...form.register(`employeeAssignments.${index}.startDropTime`)} />
                      <p className="mt-1 text-xs font-bold text-red-600">{form.formState.errors.employeeAssignments?.[index]?.startDropTime?.message}</p>
                    </div>
                    <div>
                      <label className="label font-bold">End Drop Time</label>
                      <input className="field mt-2 border-blue-400 bg-white focus:border-blue-600 text-base font-bold" type="time" {...form.register(`employeeAssignments.${index}.endDropTime`)} />
                      <p className="mt-1 text-xs font-bold text-red-600">{form.formState.errors.employeeAssignments?.[index]?.endDropTime?.message}</p>
                    </div>
                    <button
                      type="button"
                      className="btn-secondary self-end px-2.5"
                      onClick={() => remove(index)}
                      disabled={fields.length === 1}
                      aria-label="Remove employee"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
              <datalist id="roster-assignment-pickup-locations">
                {pickupLocations.map((location) => (
                  <option key={location} value={location} />
                ))}
              </datalist>
              <p className="mt-1 text-xs font-bold text-red-600">{form.formState.errors.employeeAssignments?.message}</p>
            </div>
            <div className="rounded-xl border border-blue-300 bg-white p-4 shadow-sm">
              <label className="label font-bold">Shift *</label>
              <select className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" {...form.register("shiftId")}>
                <option value="">Select shift</option>
                {shifts.map((shift) => (
                  <option key={shift.id} value={shift.id}>
                    {shift.shiftCode} - {shift.shiftName}
                  </option>
                ))}
              </select>
            </div>
            <div className="rounded-xl border border-blue-300 bg-white p-4 shadow-sm">
              <label className="label font-bold">Pickup Time *</label>
              <input className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" type="time" {...form.register("pickupTime")} />
            </div>
            <div className="rounded-xl border border-blue-300 bg-white p-4 shadow-sm">
              <label className="label font-bold">Drop Location *</label>
              <input className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" {...form.register("dropLocation")} />
            </div>
            <div className="rounded-xl border border-blue-300 bg-white p-4 shadow-sm">
              <label className="label font-bold">Drop Time *</label>
              <input className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" type="time" {...form.register("dropTime")} />
            </div>
            <div className="rounded-xl border border-blue-300 bg-white p-4 shadow-sm md:col-span-2 xl:col-span-3">
              <label className="label font-bold">Transport Instructions</label>
              <textarea className="field mt-2 min-h-24 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" {...form.register("transportInstructions")} />
            </div>
            <div className="rounded-xl border border-blue-300 bg-white p-4 shadow-sm">
              <label className="label font-bold">Status *</label>
              <select className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" {...form.register("status")}>
                <option value="ASSIGNED">Assigned</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>
          </div>
          <div className="flex flex-col-reverse gap-3 border-t border-blue-300 pt-5 sm:flex-row sm:justify-end">
            <button type="button" className="btn-secondary font-bold" onClick={onClose}>
              Cancel
            </button>
            <button
              className="inline-flex items-center justify-center gap-2 rounded-md bg-blue-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800 disabled:opacity-70"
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
