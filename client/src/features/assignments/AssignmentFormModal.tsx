import { zodResolver } from "@hookform/resolvers/zod";
import { Link2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ApiClientError } from "../../api/client";
import type { Cab, TaskManagerEmployee, TransportRoute, EmployeeAssignment } from "../../types/api";
import type { AssignmentPayload } from "./assignmentsApi";

const assignmentFormSchema = z.object({
  employeeId: z.string().trim().min(1, "Employee is required."),
  routeId: z.string().trim().min(1, "Route is required."),
  cabId: z.string().trim().min(1, "Cab is required."),
  isActive: z.boolean(),
});

type AssignmentFormValues = z.infer<typeof assignmentFormSchema>;

interface AssignmentFormModalProps {
  assignment?: EmployeeAssignment | null;
  employees: TaskManagerEmployee[];
  routes: TransportRoute[];
  cabs: Cab[];
  onClose: () => void;
  onSubmit: (payload: AssignmentPayload) => Promise<void>;
}

export const AssignmentFormModal = ({
  assignment,
  employees,
  routes,
  cabs,
  onClose,
  onSubmit,
}: AssignmentFormModalProps) => {
  const [serverError, setServerError] = useState<string | null>(null);
  const isEditing = Boolean(assignment);
  const form = useForm<AssignmentFormValues>({
    resolver: zodResolver(assignmentFormSchema),
    defaultValues: {
      employeeId: "",
      routeId: "",
      cabId: "",
      isActive: true,
    },
  });

  useEffect(() => {
    if (assignment) {
      form.reset({
        employeeId: assignment.employee.id,
        routeId: assignment.route.id,
        cabId: assignment.cab.id,
        isActive: assignment.isActive,
      });
    } else {
      form.reset({
        employeeId: "",
        routeId: "",
        cabId: "",
        isActive: true,
      });
    }
    setServerError(null);
  }, [assignment, form]);

  const submit = form.handleSubmit(async (values) => {
    setServerError(null);
    try {
      await onSubmit({
        employeeId: values.employeeId,
        routeId: values.routeId,
        cabId: values.cabId,
        isActive: values.isActive,
      });
    } catch (error) {
      setServerError(error instanceof ApiClientError ? error.message : "Unable to save assignment right now.");
    }
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/60 p-4 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="assignment-form-title"
    >
      <div className="my-4 w-full max-w-4xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/20 sm:my-8">
        {/* Header — gradient banner */}
        <div className="relative overflow-hidden bg-gradient-to-br from-blue-600 to-blue-700 px-5 py-5 text-white sm:px-6 sm:py-6">
          <div className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-16 -left-8 h-32 w-32 rounded-full bg-white/5 blur-2xl" />

          <div className="relative flex items-start justify-between gap-3">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-white ring-1 ring-inset ring-white/25 sm:text-[11px]">
                <Link2 size={11} className="shrink-0" />
                Assignment
              </span>
              <h2
                id="assignment-form-title"
                className="mt-2 text-xl font-bold tracking-tight sm:text-2xl"
              >
                {isEditing ? "Edit assignment" : "Add assignment"}
              </h2>
              <p className="mt-1 max-w-lg text-xs font-medium leading-relaxed text-blue-100 sm:text-sm">
                Map employees to their default route and cab.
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

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-blue-100 text-blue-600">
                <Link2 size={13} />
              </span>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Mapping</h3>
            </div>

            <div className="grid gap-3 sm:gap-4 sm:grid-cols-2">
              <div>
                <label className="label font-semibold">Employee *</label>
                <select className="field mt-1.5 text-sm font-medium sm:text-base" {...form.register("employeeId")}>
                  <option value="">Select employee</option>
                  {assignment && !employees.some((employee) => employee.id === assignment.employee.id) ? (
                    <option value={assignment.employee.id} disabled>
                      {assignment.employee.name} (not active in TaskManager)
                    </option>
                  ) : null}
                  {employees.map((employee) => (
                    <option key={employee.id} value={employee.id}>
                      {employee.empId ?? employee.employeeId ?? employee.username ?? "Employee"} - {employee.name}
                      {employee.isActive ? "" : " (Inactive)"}
                    </option>
                  ))}
                </select>
                {form.formState.errors.employeeId?.message ? (
                  <p className="mt-1 text-xs font-semibold text-red-600">{form.formState.errors.employeeId.message}</p>
                ) : null}
              </div>
              <div>
                <label className="label font-semibold">Route *</label>
                <select className="field mt-1.5 text-sm font-medium sm:text-base" {...form.register("routeId")}>
                  <option value="">Select route</option>
                  {routes.map((route) => (
                    <option key={route.id} value={route.id}>
                      {route.routeCode} - {route.routeName}
                      {route.isActive ? "" : " (Inactive)"}
                    </option>
                  ))}
                </select>
                {form.formState.errors.routeId?.message ? (
                  <p className="mt-1 text-xs font-semibold text-red-600">{form.formState.errors.routeId.message}</p>
                ) : null}
              </div>
              <div className="sm:col-span-2">
                <label className="label font-semibold">Cab *</label>
                <select className="field mt-1.5 text-sm font-medium sm:text-base" {...form.register("cabId")}>
                  <option value="">Select cab</option>
                  {cabs.map((cab) => (
                    <option key={cab.id} value={cab.id}>
                      {cab.cabNumber} - {cab.registrationNumber}
                      {cab.isActive ? "" : " (Inactive)"}
                    </option>
                  ))}
                </select>
                {form.formState.errors.cabId?.message ? (
                  <p className="mt-1 text-xs font-semibold text-red-600">{form.formState.errors.cabId.message}</p>
                ) : null}
              </div>
              <div className="sm:col-span-2">
                <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50/50">
                  <input type="checkbox" className="h-4 w-4 rounded accent-blue-600" {...form.register("isActive")} />
                  Active assignment
                </label>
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