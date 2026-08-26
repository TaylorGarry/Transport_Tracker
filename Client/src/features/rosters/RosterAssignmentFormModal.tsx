// // import { zodResolver } from "@hookform/resolvers/zod";
// // import { Plus, Trash2, X } from "lucide-react";
// // import { useEffect, useMemo, useState } from "react";
// // import { useFieldArray, useForm } from "react-hook-form";
// // import { z } from "zod";
// // import { ApiClientError } from "../../api/client";
// // import type { Cab, Employee, Shift, TransportRoute, WeeklyRoster } from "../../types/api";
// // import type { BulkRosterAssignmentPayload } from "./rostersApi";

// // const rosterAssignmentEmployeeSchema = z.object({
// //   employeeId: z.string().trim().min(1, "Employee is required."),
// //   pickupLocation: z.string().trim().min(1, "Pickup location is required."),
// // });

// // const rosterAssignmentSchema = z.object({
// //   rosterDates: z.array(z.string().trim().min(1, "Roster date is required.")).min(1, "Select at least one roster date."),
// //   employeeAssignments: z.array(rosterAssignmentEmployeeSchema).min(1, "Select at least one employee."),
// //   driverId: z.string().trim().min(1, "Driver is required."),
// //   cabId: z.string().trim().min(1, "Cab is required."),
// //   routeId: z.string().trim().min(1, "Route is required."),
// //   shiftId: z.string().trim().min(1, "Shift is required."),
// //   pickupTime: z.string().trim().min(1, "Pickup time is required."),
// //   dropLocation: z.string().trim().min(1, "Drop location is required."),
// //   dropTime: z.string().trim().min(1, "Drop time is required."),
// //   transportInstructions: z.string().trim().optional(),
// //   status: z.enum(["ASSIGNED", "CANCELLED"]),
// // }).superRefine((value, context) => {
// //   const selectedEmployees = value.employeeAssignments
// //     .map((assignment) => assignment.employeeId)
// //     .filter(Boolean);
// //   const duplicateEmployeeId = selectedEmployees.find((employeeId, index) => selectedEmployees.indexOf(employeeId) !== index);

// //   if (duplicateEmployeeId) {
// //     context.addIssue({
// //       code: "custom",
// //       path: ["employeeAssignments"],
// //       message: "Each selected employee must be unique.",
// //     });
// //   }
// // });

// // type RosterAssignmentFormValues = z.infer<typeof rosterAssignmentSchema>;

// // const toDateValue = (value: Date): string => value.toISOString().slice(0, 10);

// // const getRosterDateValues = (roster: WeeklyRoster): string[] => {
// //   const start = new Date(`${roster.weekStartDate.slice(0, 10)}T00:00:00.000Z`);
// //   const end = new Date(`${roster.weekEndDate.slice(0, 10)}T00:00:00.000Z`);
// //   const dates: string[] = [];
// //   for (const cursor = new Date(start); cursor.getTime() <= end.getTime(); cursor.setUTCDate(cursor.getUTCDate() + 1)) {
// //     dates.push(toDateValue(cursor));
// //   }
// //   return dates;
// // };

// // const formatDateChoice = (dateValue: string): string =>
// //   new Date(`${dateValue}T00:00:00.000Z`).toLocaleDateString("en-IN", {
// //     weekday: "short",
// //     day: "2-digit",
// //     month: "short",
// //   });

// // interface RosterAssignmentFormModalProps {
// //   roster: WeeklyRoster;
// //   employees: Employee[];
// //   drivers: Array<{ id: string; name: string; vehicleNumber?: string; email: string; isActive: boolean }>;
// //   cabs: Cab[];
// //   routes: TransportRoute[];
// //   shifts: Shift[];
// //   onClose: () => void;
// //   onSubmit: (payload: BulkRosterAssignmentPayload) => Promise<void>;
// // }

// // export const RosterAssignmentFormModal = ({
// //   roster,
// //   employees,
// //   drivers,
// //   cabs,
// //   routes,
// //   shifts,
// //   onClose,
// //   onSubmit,
// // }: RosterAssignmentFormModalProps) => {
// //   const [serverError, setServerError] = useState<string | null>(null);
// //   const rosterDateValues = useMemo(() => getRosterDateValues(roster), [roster]);
// //   const form = useForm<RosterAssignmentFormValues>({
// //     resolver: zodResolver(rosterAssignmentSchema),
// //     defaultValues: {
// //       rosterDates: rosterDateValues,
// //       employeeAssignments: [{ employeeId: "", pickupLocation: "" }],
// //       driverId: "",
// //       cabId: "",
// //       routeId: "",
// //       shiftId: "",
// //       pickupTime: "",
// //       dropLocation: "",
// //       dropTime: "",
// //       transportInstructions: "",
// //       status: "ASSIGNED",
// //     },
// //   });
// //   const { fields, append, remove } = useFieldArray({
// //     control: form.control,
// //     name: "employeeAssignments",
// //   });
// //   const selectedRouteId = form.watch("routeId");
// //   const selectedRoute = useMemo(
// //     () => routes.find((route) => route.id === selectedRouteId),
// //     [routes, selectedRouteId],
// //   );
// //   const pickupLocations = selectedRoute?.pickupLocations ?? [];

// //   useEffect(() => {
// //     form.reset({
// //       rosterDates: rosterDateValues,
// //       employeeAssignments: [{ employeeId: "", pickupLocation: "" }],
// //       driverId: "",
// //       cabId: "",
// //       routeId: "",
// //       shiftId: "",
// //       pickupTime: "",
// //       dropLocation: "",
// //       dropTime: "",
// //       transportInstructions: "",
// //       status: "ASSIGNED",
// //     });
// //     setServerError(null);
// //   }, [form, rosterDateValues]);

// //   const submit = form.handleSubmit(async (values) => {
// //     setServerError(null);
// //     const rosterDates = [...values.rosterDates].sort();
// //     const firstRosterDate = rosterDates[0];
// //     try {
// //       await onSubmit({
// //         rosterId: roster.id,
// //         rosterDates,
// //         employeeAssignments: values.employeeAssignments,
// //         driverId: values.driverId,
// //         cabId: values.cabId,
// //         routeId: values.routeId,
// //         shiftId: values.shiftId,
// //         pickupDateTime: `${firstRosterDate}T${values.pickupTime}`,
// //         dropLocation: values.dropLocation,
// //         dropDateTime: `${firstRosterDate}T${values.dropTime}`,
// //         transportInstructions: values.transportInstructions,
// //         status: values.status,
// //       });
// //     } catch (error) {
// //       setServerError(error instanceof ApiClientError ? error.message : "Unable to save assignment right now.");
// //     }
// //   });

// //   return (
// //     <div className="fixed inset-0 z-50 overflow-y-auto bg-ink/45 p-4">
// //       <div className="mx-auto max-w-5xl rounded-md bg-white shadow-panel">
// //         <div className="flex items-center justify-between border-b border-line px-5 py-4">
// //           <div>
// //             <h2 className="text-lg font-bold text-ink">Create roster assignment</h2>
// //             <p className="text-sm text-steel">Assign employees to the same cab route with their own pickup points.</p>
// //           </div>
// //           <button className="btn-secondary px-2" onClick={onClose} aria-label="Close">
// //             <X size={17} />
// //           </button>
// //         </div>
// //         <form className="space-y-5 p-5" onSubmit={(event) => void submit(event)}>
// //           {serverError ? <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{serverError}</div> : null}
// //           <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
// //             <div className="md:col-span-2 xl:col-span-3">
// //               <label className="label">Roster Dates *</label>
// //               <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
// //                 {rosterDateValues.map((dateValue) => (
// //                   <label key={dateValue} className="flex min-h-11 items-center gap-2 rounded-md border border-line bg-white px-3 py-2 text-sm font-medium text-rail">
// //                     <input className="h-4 w-4 accent-cargo" type="checkbox" value={dateValue} {...form.register("rosterDates")} />
// //                     <span>{formatDateChoice(dateValue)}</span>
// //                   </label>
// //                 ))}
// //               </div>
// //               <p className="mt-1 text-xs text-red-600">{form.formState.errors.rosterDates?.message}</p>
// //             </div>
// //             <div>
// //               <label className="label">Driver *</label>
// //               <select className="field mt-2" {...form.register("driverId")}>
// //                 <option value="">Select driver</option>
// //                 {drivers.map((driver) => (
// //                   <option key={driver.id} value={driver.id}>
// //                     {driver.vehicleNumber ? `${driver.vehicleNumber} - ` : ""}
// //                     {driver.name}
// //                   </option>
// //                 ))}
// //               </select>
// //             </div>
// //             <div>
// //               <label className="label">Cab *</label>
// //               <select className="field mt-2" {...form.register("cabId")}>
// //                 <option value="">Select cab</option>
// //                 {cabs.map((cab) => (
// //                   <option key={cab.id} value={cab.id}>
// //                     {cab.cabNumber}
// //                   </option>
// //                 ))}
// //               </select>
// //             </div>
// //             <div>
// //               <label className="label">Route *</label>
// //               <select className="field mt-2" {...form.register("routeId")}>
// //                 <option value="">Select route</option>
// //                 {routes.map((route) => (
// //                   <option key={route.id} value={route.id}>
// //                     {route.routeCode} - {route.routeName}
// //                   </option>
// //                 ))}
// //               </select>
// //             </div>
// //             <div className="md:col-span-2 xl:col-span-3">
// //               <div className="flex items-center justify-between gap-3">
// //                 <label className="label">Employees and Pickup Locations *</label>
// //                 <button
// //                   type="button"
// //                   className="btn-secondary px-3 py-2"
// //                   onClick={() => append({ employeeId: "", pickupLocation: "" })}
// //                 >
// //                   <Plus size={16} />
// //                   Add Employee
// //                 </button>
// //               </div>
// //               <div className="mt-3 space-y-3">
// //                 {fields.map((field, index) => (
// //                   <div key={field.id} className="grid gap-3 rounded-md border border-line bg-mist p-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
// //                     <div>
// //                       <label className="label">Employee</label>
// //                       <select className="field mt-2" {...form.register(`employeeAssignments.${index}.employeeId`)}>
// //                         <option value="">Select employee</option>
// //                         {employees.map((employee) => (
// //                           <option key={employee.id} value={employee.id}>
// //                             {employee.employeeId} - {employee.name}
// //                           </option>
// //                         ))}
// //                       </select>
// //                       <p className="mt-1 text-xs text-red-600">{form.formState.errors.employeeAssignments?.[index]?.employeeId?.message}</p>
// //                     </div>
// //                     <div>
// //                       <label className="label">Pickup Location</label>
// //                       <input className="field mt-2" list="roster-assignment-pickup-locations" {...form.register(`employeeAssignments.${index}.pickupLocation`)} />
// //                       <p className="mt-1 text-xs text-red-600">{form.formState.errors.employeeAssignments?.[index]?.pickupLocation?.message}</p>
// //                     </div>
// //                     <button
// //                       type="button"
// //                       className="btn-secondary self-end px-2"
// //                       onClick={() => remove(index)}
// //                       disabled={fields.length === 1}
// //                       aria-label="Remove employee"
// //                     >
// //                       <Trash2 size={16} />
// //                     </button>
// //                   </div>
// //                 ))}
// //               </div>
// //               <datalist id="roster-assignment-pickup-locations">
// //                 {pickupLocations.map((location) => (
// //                   <option key={location} value={location} />
// //                 ))}
// //               </datalist>
// //               <p className="mt-1 text-xs text-red-600">{form.formState.errors.employeeAssignments?.message}</p>
// //             </div>
// //             <div>
// //               <label className="label">Shift *</label>
// //               <select className="field mt-2" {...form.register("shiftId")}>
// //                 <option value="">Select shift</option>
// //                 {shifts.map((shift) => (
// //                   <option key={shift.id} value={shift.id}>
// //                     {shift.shiftCode} - {shift.shiftName}
// //                   </option>
// //                 ))}
// //               </select>
// //             </div>
// //             <div>
// //               <label className="label">Pickup Time *</label>
// //               <input className="field mt-2" type="time" {...form.register("pickupTime")} />
// //             </div>
// //             <div>
// //               <label className="label">Drop Location *</label>
// //               <input className="field mt-2" {...form.register("dropLocation")} />
// //             </div>
// //             <div>
// //               <label className="label">Drop Time *</label>
// //               <input className="field mt-2" type="time" {...form.register("dropTime")} />
// //             </div>
// //             <div className="md:col-span-2 xl:col-span-3">
// //               <label className="label">Transport Instructions</label>
// //               <textarea className="field mt-2 min-h-24" {...form.register("transportInstructions")} />
// //             </div>
// //             <div>
// //               <label className="label">Status *</label>
// //               <select className="field mt-2" {...form.register("status")}>
// //                 <option value="ASSIGNED">Assigned</option>
// //                 <option value="CANCELLED">Cancelled</option>
// //               </select>
// //             </div>
// //           </div>
// //           <div className="flex justify-end gap-3 border-t border-line pt-5">
// //             <button type="button" className="btn-secondary" onClick={onClose}>
// //               Cancel
// //             </button>
// //             <button className="btn-primary" type="submit" disabled={form.formState.isSubmitting}>
// //               {form.formState.isSubmitting ? "Saving..." : "Save assignment"}
// //             </button>
// //           </div>
// //         </form>
// //       </div>
// //     </div>
// //   );
// // };





// import { zodResolver } from "@hookform/resolvers/zod";
// import { Plus, Trash2, X } from "lucide-react";
// import { useEffect, useMemo, useState } from "react";
// import { useFieldArray, useForm } from "react-hook-form";
// import { z } from "zod";
// import { ApiClientError } from "../../api/client";
// import type { Cab, Employee, Shift, TransportRoute, WeeklyRoster } from "../../types/api";
// import type { BulkRosterAssignmentPayload } from "./rostersApi";

// const rosterAssignmentEmployeeSchema = z.object({
//   employeeId: z.string().trim().min(1, "Employee is required."),
//   pickupLocation: z.string().trim().min(1, "Pickup location is required."),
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

// const toDateValue = (value: Date): string => value.toISOString().slice(0, 10);

// const getRosterDateValues = (roster: WeeklyRoster): string[] => {
//   const start = new Date(`${roster.weekStartDate.slice(0, 10)}T00:00:00.000Z`);
//   const end = new Date(`${roster.weekEndDate.slice(0, 10)}T00:00:00.000Z`);
//   const dates: string[] = [];
//   for (const cursor = new Date(start); cursor.getTime() <= end.getTime(); cursor.setUTCDate(cursor.getUTCDate() + 1)) {
//     dates.push(toDateValue(cursor));
//   }
//   return dates;
// };

// const formatDateChoice = (dateValue: string): string =>
//   new Date(`${dateValue}T00:00:00.000Z`).toLocaleDateString("en-IN", {
//     weekday: "short",
//     day: "2-digit",
//     month: "short",
//   });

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
//   const rosterDateValues = useMemo(() => getRosterDateValues(roster), [roster]);
//   const form = useForm<RosterAssignmentFormValues>({
//     resolver: zodResolver(rosterAssignmentSchema),
//     defaultValues: {
//       rosterDates: rosterDateValues,
//       employeeAssignments: [{ employeeId: "", pickupLocation: "" }],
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

//   useEffect(() => {
//     form.reset({
//       rosterDates: rosterDateValues,
//       employeeAssignments: [{ employeeId: "", pickupLocation: "" }],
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
//   }, [form, rosterDateValues]);

//   const submit = form.handleSubmit(async (values) => {
//     setServerError(null);
//     const rosterDates = [...values.rosterDates].sort();
//     const firstRosterDate = rosterDates[0];
//     try {
//       await onSubmit({
//         rosterId: roster.id,
//         rosterDates,
//         employeeAssignments: values.employeeAssignments,
//         driverId: values.driverId,
//         cabId: values.cabId,
//         routeId: values.routeId,
//         shiftId: values.shiftId,
//         pickupDateTime: `${firstRosterDate}T${values.pickupTime}`,
//         dropLocation: values.dropLocation,
//         dropDateTime: `${firstRosterDate}T${values.dropTime}`,
//         transportInstructions: values.transportInstructions || undefined,
//         status: values.status,
//         rosterStatus: "P",
//       });
//     } catch (error) {
//       setServerError(error instanceof ApiClientError ? error.message : "Unable to save assignment right now.");
//     }
//   });

//   return (
//     <div className="fixed inset-0 z-50 overflow-y-auto bg-ink/45 p-4">
//       <div className="mx-auto max-w-5xl rounded-md bg-white shadow-panel">
//         <div className="flex items-center justify-between border-b border-line px-5 py-4">
//           <div>
//             <h2 className="text-lg font-bold text-ink">Create roster assignment</h2>
//             <p className="text-sm text-steel">Assign employees to the same cab route with their own pickup points.</p>
//           </div>
//           <button className="btn-secondary px-2" onClick={onClose} aria-label="Close">
//             <X size={17} />
//           </button>
//         </div>
//         <form className="space-y-5 p-5" onSubmit={(event) => void submit(event)}>
//           {serverError ? <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{serverError}</div> : null}
//           <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
//             <div className="md:col-span-2 xl:col-span-3">
//               <label className="label">Roster Dates *</label>
//               <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
//                 {rosterDateValues.map((dateValue) => (
//                   <label key={dateValue} className="flex min-h-11 items-center gap-2 rounded-md border border-line bg-white px-3 py-2 text-sm font-medium text-rail">
//                     <input className="h-4 w-4 accent-cargo" type="checkbox" value={dateValue} {...form.register("rosterDates")} />
//                     <span>{formatDateChoice(dateValue)}</span>
//                   </label>
//                 ))}
//               </div>
//               <p className="mt-1 text-xs text-red-600">{form.formState.errors.rosterDates?.message}</p>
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
//             <div className="md:col-span-2 xl:col-span-3">
//               <div className="flex items-center justify-between gap-3">
//                 <label className="label">Employees and Pickup Locations *</label>
//                 <button
//                   type="button"
//                   className="btn-secondary px-3 py-2"
//                   onClick={() => append({ employeeId: "", pickupLocation: "" })}
//                 >
//                   <Plus size={16} />
//                   Add Employee
//                 </button>
//               </div>
//               <div className="mt-3 space-y-3">
//                 {fields.map((field, index) => (
//                   <div key={field.id} className="grid gap-3 rounded-md border border-line bg-mist p-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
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
//                     <button
//                       type="button"
//                       className="btn-secondary self-end px-2"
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
//               <label className="label">Pickup Time *</label>
//               <input className="field mt-2" type="time" {...form.register("pickupTime")} />
//             </div>
//             <div>
//               <label className="label">Drop Location *</label>
//               <input className="field mt-2" {...form.register("dropLocation")} />
//             </div>
//             <div>
//               <label className="label">Drop Time *</label>
//               <input className="field mt-2" type="time" {...form.register("dropTime")} />
//             </div>
//             <div className="md:col-span-2 xl:col-span-3">
//               <label className="label">Transport Instructions</label>
//               <textarea className="field mt-2 min-h-24" {...form.register("transportInstructions")} />
//             </div>
//             <div>
//               <label className="label">Status *</label>
//               <select className="field mt-2" {...form.register("status")}>
//                 <option value="ASSIGNED">Assigned</option>
//                 <option value="CANCELLED">Cancelled</option>
//               </select>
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
import { Plus, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { z } from "zod";
import { ApiClientError } from "../../api/client";
import type { Cab, Employee, Shift, TransportRoute, WeeklyRoster } from "../../types/api";
import type { BulkRosterAssignmentPayload } from "./rostersApi";

const rosterAssignmentEmployeeSchema = z.object({
  employeeId: z.string().trim().min(1, "Employee is required."),
  pickupLocation: z.string().trim().min(1, "Pickup location is required."),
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

const toDateValue = (value: Date): string => {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getRosterDateValues = (roster: WeeklyRoster): string[] => {
  console.log('===== getRosterDateValues START =====');
  console.log('Roster weekStartDate:', roster.weekStartDate);
  console.log('Roster weekEndDate:', roster.weekEndDate);
  
  // Parse dates using local timezone
  const startDate = new Date(roster.weekStartDate);
  const endDate = new Date(roster.weekEndDate);
  
  console.log('Parsed startDate:', startDate);
  console.log('Parsed endDate:', endDate);
  
  // Set to beginning of day in local timezone
  const start = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
  const end = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());
  
  console.log('Normalized start:', start);
  console.log('Normalized end:', end);
  
  const dates: string[] = [];
  const cursor = new Date(start);
  
  while (cursor.getTime() <= end.getTime()) {
    const dateStr = toDateValue(cursor);
    dates.push(dateStr);
    console.log(`Added date: ${dateStr} (${cursor.toISOString()})`);
    cursor.setDate(cursor.getDate() + 1);
  }
  
  console.log('Final dates array:', dates);
  console.log('===== getRosterDateValues END =====');
  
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
  console.log(`===== getDateWithTime START =====`);
  console.log(`dateStr: ${dateStr}, timeStr: ${timeStr}`);
  
  // Convert to ISO format with time
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  const [hours, minutes] = timeStr.split(':').map(Number);
  date.setHours(hours, minutes, 0, 0);
  
  const isoString = date.toISOString();
  console.log(`Created date: ${date.toString()}`);
  console.log(`ISO string: ${isoString}`);
  console.log(`===== getDateWithTime END =====`);
  
  return isoString;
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
  const rosterDateValues = useMemo(() => getRosterDateValues(roster), [roster]);
  
  console.log('rosterDateValues from useMemo:', rosterDateValues);
  
  const form = useForm<RosterAssignmentFormValues>({
    resolver: zodResolver(rosterAssignmentSchema),
    defaultValues: {
      rosterDates: rosterDateValues,
      employeeAssignments: [{ employeeId: "", pickupLocation: "" }],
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

  useEffect(() => {
    console.log('===== useEffect RESET =====');
    console.log('Resetting form with rosterDateValues:', rosterDateValues);
    form.reset({
      rosterDates: rosterDateValues,
      employeeAssignments: [{ employeeId: "", pickupLocation: "" }],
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
    console.log('===== useEffect RESET END =====');
  }, [form, rosterDateValues]);

  const submit = form.handleSubmit(async (values) => {
    console.log('===== SUBMIT START =====');
    console.log('Form values:', values);
    
    setServerError(null);
    const rosterDates = [...values.rosterDates].sort();
    console.log('Sorted rosterDates:', rosterDates);
    
    try {
      // Get pickup and drop times
      const pickupTime = values.pickupTime;
      const dropTime = values.dropTime;
      
      console.log(`pickupTime: ${pickupTime}, dropTime: ${dropTime}`);
      
      // Use the first date for pickup and drop datetime
      const firstRosterDate = rosterDates[0];
      console.log('firstRosterDate:', firstRosterDate);
      
      // Create ISO datetime strings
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
      
      console.log('Final payload to send:', JSON.stringify(payload, null, 2));
      console.log('===== SUBMIT END =====');
      
      await onSubmit(payload);
    } catch (error) {
      console.error('Submit error:', error);
      setServerError(error instanceof ApiClientError ? error.message : "Unable to save assignment right now.");
    }
  });

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-ink/45 p-4">
      <div className="mx-auto max-w-5xl rounded-md bg-white shadow-panel">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <h2 className="text-lg font-bold text-ink">Create roster assignment</h2>
            <p className="text-sm text-steel">Assign employees to the same cab route with their own pickup points.</p>
          </div>
          <button className="btn-secondary px-2" onClick={onClose} aria-label="Close">
            <X size={17} />
          </button>
        </div>
        <form className="space-y-5 p-5" onSubmit={(event) => void submit(event)}>
          {serverError ? <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{serverError}</div> : null}
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <div className="md:col-span-2 xl:col-span-3">
              <label className="label">Roster Dates *</label>
              <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {rosterDateValues.map((dateValue) => (
                  <label key={dateValue} className="flex min-h-11 items-center gap-2 rounded-md border border-line bg-white px-3 py-2 text-sm font-medium text-rail">
                    <input className="h-4 w-4 accent-cargo" type="checkbox" value={dateValue} {...form.register("rosterDates")} />
                    <span>{formatDateChoice(dateValue)}</span>
                  </label>
                ))}
              </div>
              <p className="mt-1 text-xs text-red-600">{form.formState.errors.rosterDates?.message}</p>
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
            <div className="md:col-span-2 xl:col-span-3">
              <div className="flex items-center justify-between gap-3">
                <label className="label">Employees and Pickup Locations *</label>
                <button
                  type="button"
                  className="btn-secondary px-3 py-2"
                  onClick={() => append({ employeeId: "", pickupLocation: "" })}
                >
                  <Plus size={16} />
                  Add Employee
                </button>
              </div>
              <div className="mt-3 space-y-3">
                {fields.map((field, index) => (
                  <div key={field.id} className="grid gap-3 rounded-md border border-line bg-mist p-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
                    <div>
                      <label className="label">Employee</label>
                      <select className="field mt-2" {...form.register(`employeeAssignments.${index}.employeeId`)}>
                        <option value="">Select employee</option>
                        {employees.map((employee) => (
                          <option key={employee.id} value={employee.id}>
                            {employee.employeeId} - {employee.name}
                          </option>
                        ))}
                      </select>
                      <p className="mt-1 text-xs text-red-600">{form.formState.errors.employeeAssignments?.[index]?.employeeId?.message}</p>
                    </div>
                    <div>
                      <label className="label">Pickup Location</label>
                      <input className="field mt-2" list="roster-assignment-pickup-locations" {...form.register(`employeeAssignments.${index}.pickupLocation`)} />
                      <p className="mt-1 text-xs text-red-600">{form.formState.errors.employeeAssignments?.[index]?.pickupLocation?.message}</p>
                    </div>
                    <button
                      type="button"
                      className="btn-secondary self-end px-2"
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
              <p className="mt-1 text-xs text-red-600">{form.formState.errors.employeeAssignments?.message}</p>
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
              <label className="label">Pickup Time *</label>
              <input className="field mt-2" type="time" {...form.register("pickupTime")} />
            </div>
            <div>
              <label className="label">Drop Location *</label>
              <input className="field mt-2" {...form.register("dropLocation")} />
            </div>
            <div>
              <label className="label">Drop Time *</label>
              <input className="field mt-2" type="time" {...form.register("dropTime")} />
            </div>
            <div className="md:col-span-2 xl:col-span-3">
              <label className="label">Transport Instructions</label>
              <textarea className="field mt-2 min-h-24" {...form.register("transportInstructions")} />
            </div>
            <div>
              <label className="label">Status *</label>
              <select className="field mt-2" {...form.register("status")}>
                <option value="ASSIGNED">Assigned</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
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