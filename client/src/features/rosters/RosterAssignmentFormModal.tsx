import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarDays, MapPin, Plus, Settings2, Trash2, User, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useFieldArray, useForm, type FieldErrors } from "react-hook-form";
import { z } from "zod";
import { ApiClientError } from "../../api/client";
import type { Cab, TaskManagerEmployee, Shift, TransportRoute, WeeklyRoster } from "../../types/api";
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
  employees: TaskManagerEmployee[];
  drivers: Array<{ id: string; name: string; cabId?: string; email: string; isActive: boolean }>;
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
      dropLocation: "",
      dropTime: "",
      transportInstructions: "",
      status: "ASSIGNED",
    },
  });
  const { fields, append, remove, replace } = useFieldArray({
  control: form.control,
  name: "employeeAssignments",
});
  const selectedRouteId = form.watch("routeId");
  const selectedRoute = useMemo(
    () => routes.find((route) => route.id === selectedRouteId),
    [routes, selectedRouteId],
  );
  const pickupLocations = selectedRoute?.pickupLocations ?? [];
  const selectedShiftId = form.watch("shiftId");
  const selectedShift = useMemo(
    () => shifts.find((shift) => shift.id === selectedShiftId),
    [shifts, selectedShiftId],
  );

  useEffect(() => {
  if (!selectedRoute) return;

  const normalize = (value?: string) =>
    (value ?? "").trim().replace(/\s+/g, " ").toLowerCase();

  const routeLocations = new Set(
    selectedRoute.pickupLocations.map(normalize)
  );

  const existingAssignments = form.getValues("employeeAssignments");
  const existingEmployeeIds = new Set(
    existingAssignments.map((assignment) => assignment.employeeId).filter(Boolean),
  );
  const matchingEmployees = employees.filter(
    (employee) =>
      employee.isActive === true &&
      normalize(employee.pickupLocation) !== "" &&
      routeLocations.has(normalize(employee.pickupLocation)),
  );
  const addedEmployeeIds = new Set<string>();
  const matchingAssignments = matchingEmployees.flatMap((employee) => {
    if (existingEmployeeIds.has(employee.id) || addedEmployeeIds.has(employee.id)) {
      return [];
    }
    addedEmployeeIds.add(employee.id);
    return [{
      employeeId: employee.id,
      pickupLocation: employee.pickupLocation ?? "",
      pickupTime: "",
      startDropTime: "",
      endDropTime: "",
    }];
  });
  const hasMatchingEmployees = matchingAssignments.length > 0;
  const preservedAssignments = hasMatchingEmployees
    ? existingAssignments.filter((assignment) =>
        assignment.employeeId ||
        assignment.pickupLocation ||
        assignment.pickupTime ||
        assignment.startDropTime ||
        assignment.endDropTime,
      )
    : existingAssignments;

  replace([...preservedAssignments, ...matchingAssignments]);

  form.setValue("dropLocation", selectedRoute.dropLocation ?? "", {
    shouldValidate: true,
  });
}, [selectedRouteId, selectedRoute, employees, replace, form]);

  useEffect(() => {
    if (selectedShift?.startTime) {
      form.setValue("dropTime", selectedShift.startTime, { shouldValidate: true });
    }
  }, [selectedShiftId, selectedShift, form]);

  useEffect(() => {
    form.reset({
      rosterDates: rosterDateValues,
      employeeAssignments: [{ employeeId: "", pickupLocation: "", pickupTime: "", startDropTime: "", endDropTime: "" }],
      driverId: "",
      cabId: "",
      routeId: "",
      shiftId: "",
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
      const pickupTime = values.employeeAssignments[0].pickupTime;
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
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/60 p-3 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="roster-assignment-form-title"
    >
      {validationToast ? (
        <div
          className="fixed right-4 top-4 z-[60] max-w-sm rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 shadow-lg"
          role="alert"
        >
          {validationToast}
        </div>
      ) : null}

      <div className="my-4 w-full max-w-6xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/20 sm:my-8">
        {/* Header — gradient banner */}
        <div className="relative overflow-hidden bg-gradient-to-br from-blue-600 to-blue-700 px-5 py-5 text-white sm:px-7 sm:py-6">
          <div className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-16 -left-8 h-32 w-32 rounded-full bg-white/5 blur-2xl" />

          <div className="relative flex items-start justify-between gap-4">
            <div className="min-w-0">
              <span className="inline-flex items-center rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-white ring-1 ring-inset ring-white/25 sm:text-[11px]">
                Roster planning
              </span>
              <h2
                id="roster-assignment-form-title"
                className="mt-2 text-xl font-bold tracking-tight sm:text-2xl"
              >
                Create roster assignment
              </h2>
              <p className="mt-1 max-w-lg text-xs font-medium leading-relaxed text-blue-100 sm:text-sm">
                Assign employees to the same cab route with their own pickup points.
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

          {/* Section: Roster dates */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-3 border-b border-slate-100 pb-2">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-blue-100 text-blue-600">
                  <CalendarDays size={13} />
                </span>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Roster dates *</h3>
              </div>
              <span className="rounded-full bg-blue-100 px-2.5 py-1 text-[10px] font-bold text-blue-700 ring-1 ring-inset ring-blue-200 sm:text-[11px]">
                Choose one or more
              </span>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {rosterDateValues.map((dateValue) => (
                <label
                  key={dateValue}
                  className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50/50 has-[:checked]:border-blue-400 has-[:checked]:bg-blue-50 has-[:checked]:text-blue-900"
                >
                  <input
                    className="h-4 w-4 rounded accent-blue-600"
                    type="checkbox"
                    value={dateValue}
                    {...form.register("rosterDates")}
                  />
                  <span>{formatDateChoice(dateValue)}</span>
                </label>
              ))}
            </div>
            {form.formState.errors.rosterDates?.message ? (
              <p className="mt-1.5 text-xs font-semibold text-red-600">{form.formState.errors.rosterDates.message}</p>
            ) : null}
          </div>

          {/* Section: Vehicle & route */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-emerald-100 text-emerald-600">
                <MapPin size={13} />
              </span>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Vehicle & route</h3>
            </div>
            <div className="grid gap-3 sm:gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="label font-semibold">Driver *</label>
                <select
                  className="field mt-1.5 text-sm font-medium sm:text-base"
                  {...form.register("driverId", {
                    onChange: (event) => {
                      const driver = drivers.find((item) => item.id === event.target.value);
                      form.setValue("cabId", driver?.cabId ?? "", { shouldValidate: true });
                    },
                  })}
                >
                  <option value="">Select driver</option>
                  {drivers.map((driver) => (
                    <option key={driver.id} value={driver.id}>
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
              <div>
                <label className="label font-semibold">Drop Location *</label>
                <input className="field mt-1.5 text-sm font-medium sm:text-base" {...form.register("dropLocation")} />
                {form.formState.errors.dropLocation?.message ? (
                  <p className="mt-1 text-xs font-semibold text-red-600">{form.formState.errors.dropLocation.message}</p>
                ) : null}
              </div>
              <div>
                <label className="label font-semibold">Drop Time *</label>
                <input
                  className="field mt-1.5 text-sm font-medium sm:text-base"
                  type="time"
                  {...form.register("dropTime")}
                />
                {form.formState.errors.dropTime?.message ? (
                  <p className="mt-1 text-xs font-semibold text-red-600">{form.formState.errors.dropTime.message}</p>
                ) : null}
              </div>
            </div>
          </div>

          {/* Section: Employees & pickup */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-3 flex flex-col justify-between gap-3 border-b border-slate-100 pb-3 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-amber-100 text-amber-600">
                  <User size={13} />
                </span>
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Employees & pickup</h3>
                  <p className="mt-0.5 text-[11px] font-medium text-slate-500">Add each employee's pickup point and time.</p>
                </div>
              </div>
              <button
                type="button"
                className="btn-secondary shrink-0 px-3 py-2 text-xs font-semibold sm:text-sm"
                onClick={() => append({ employeeId: "", pickupLocation: "", pickupTime: "", startDropTime: "", endDropTime: "" })}
              >
                <Plus size={15} />
                Add Employee
              </button>
            </div>

            <div className="space-y-3">
              {fields.map((field, index) => (
                <div
                  key={field.id}
                  className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50/60 p-3 pl-4 sm:p-4"
                >
                  <div className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-blue-500 to-blue-600" />

                  <div className="flex items-center justify-between gap-2 pb-2">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 sm:text-[11px]">
                      <User size={11} className="text-blue-600" />
                      Employee {index + 1}
                    </span>
                    <button
                      type="button"
                      className="btn-secondary px-2 py-1 text-red-600 hover:border-red-200 hover:bg-red-50"
                      onClick={() => remove(index)}
                      aria-label="Remove employee"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  <div className="grid gap-2.5 sm:gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]">
                    <div className="sm:col-span-2 lg:col-span-1 xl:col-span-1">
                      <label className="label text-[11px] font-semibold sm:text-xs">Employee *</label>
                      <select
                        className="field mt-1 text-sm font-medium sm:text-base"
                        {...form.register(`employeeAssignments.${index}.employeeId`)}
                      >
                        <option value="">Select employee</option>
                        {employees.map((employee) => (
  <option key={employee.id} value={employee.id}>
    {employee.empId || employee.username} - {employee.realName || employee.username}
  </option>
))}
                      </select>
                      {form.formState.errors.employeeAssignments?.[index]?.employeeId?.message ? (
                        <p className="mt-1 text-xs font-semibold text-red-600">
                          {form.formState.errors.employeeAssignments[index]?.employeeId?.message}
                        </p>
                      ) : null}
                    </div>
                    <div className="sm:col-span-2 lg:col-span-1 xl:col-span-1">
                      <label className="label text-[11px] font-semibold sm:text-xs">Pickup Location *</label>
                      <input
                        className="field mt-1 text-sm font-medium sm:text-base"
                        list="roster-assignment-pickup-locations"
                        {...form.register(`employeeAssignments.${index}.pickupLocation`)}
                      />
                      {form.formState.errors.employeeAssignments?.[index]?.pickupLocation?.message ? (
                        <p className="mt-1 text-xs font-semibold text-red-600">
                          {form.formState.errors.employeeAssignments[index]?.pickupLocation?.message}
                        </p>
                      ) : null}
                    </div>
                    <div>
                      <label className="label text-[11px] font-semibold sm:text-xs">Pickup Time *</label>
                      <input
                        className="field mt-1 text-sm font-medium sm:text-base"
                        type="time"
                        {...form.register(`employeeAssignments.${index}.pickupTime`)}
                      />
                      {form.formState.errors.employeeAssignments?.[index]?.pickupTime?.message ? (
                        <p className="mt-1 text-xs font-semibold text-red-600">
                          {form.formState.errors.employeeAssignments[index]?.pickupTime?.message}
                        </p>
                      ) : null}
                    </div>
                    <div>
                      <label className="label text-[11px] font-semibold sm:text-xs">Start Drop *</label>
                      <input
                        className="field mt-1 text-sm font-medium sm:text-base"
                        type="time"
                        {...form.register(`employeeAssignments.${index}.startDropTime`)}
                      />
                      {form.formState.errors.employeeAssignments?.[index]?.startDropTime?.message ? (
                        <p className="mt-1 text-xs font-semibold text-red-600">
                          {form.formState.errors.employeeAssignments[index]?.startDropTime?.message}
                        </p>
                      ) : null}
                    </div>
                    <div>
                      <label className="label text-[11px] font-semibold sm:text-xs">End Drop *</label>
                      <input
                        className="field mt-1 text-sm font-medium sm:text-base"
                        type="time"
                        {...form.register(`employeeAssignments.${index}.endDropTime`)}
                      />
                      {form.formState.errors.employeeAssignments?.[index]?.endDropTime?.message ? (
                        <p className="mt-1 text-xs font-semibold text-red-600">
                          {form.formState.errors.employeeAssignments[index]?.endDropTime?.message}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <datalist id="roster-assignment-pickup-locations">
              {pickupLocations.map((location) => (
                <option key={location} value={location} />
              ))}
            </datalist>

            {form.formState.errors.employeeAssignments?.message ? (
              <p className="mt-2 text-xs font-semibold text-red-600">
                {form.formState.errors.employeeAssignments.message}
              </p>
            ) : null}
          </div>

          {/* Section: Notes & status */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-100 text-slate-600">
                <Settings2 size={13} />
              </span>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Notes & status</h3>
            </div>
            <div className="grid gap-3 sm:gap-4 md:grid-cols-[1fr_200px]">
              <div>
                <label className="label font-semibold">Transport Instructions</label>
                <textarea
                  className="field mt-1.5 min-h-24 resize-y text-sm font-medium sm:text-base"
                  placeholder="Add any special instructions for the driver or employees..."
                  {...form.register("transportInstructions")}
                />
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
