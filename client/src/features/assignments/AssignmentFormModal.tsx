import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ApiClientError } from "../../api/client";
import type { Cab, Employee, TransportRoute, EmployeeAssignment } from "../../types/api";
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
  employees: Employee[];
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
    <div className="fixed inset-0 z-50 overflow-y-auto bg-ink/45 p-4">
      <div className="mx-auto max-w-4xl rounded-md bg-white shadow-panel">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <h2 className="text-lg font-bold text-ink">{isEditing ? "Edit assignment" : "Add assignment"}</h2>
            <p className="text-sm text-steel">Map employees to their default route and cab.</p>
          </div>
          <button className="btn-secondary px-2" onClick={onClose} aria-label="Close">
            <X size={17} />
          </button>
        </div>
        <form className="space-y-5 p-5" onSubmit={(event) => void submit(event)}>
          {serverError ? <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{serverError}</div> : null}
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="label">Employee *</label>
              <select className="field mt-2" {...form.register("employeeId")}>
                <option value="">Select employee</option>
                {employees.map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {employee.employeeId} - {employee.name}
                    {employee.isActive ? "" : " (Inactive)"}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-red-600">{form.formState.errors.employeeId?.message}</p>
            </div>
            <div>
              <label className="label">Route *</label>
              <select className="field mt-2" {...form.register("routeId")}>
                <option value="">Select route</option>
                {routes.map((route) => (
                  <option key={route.id} value={route.id}>
                    {route.routeCode} - {route.routeName}
                    {route.isActive ? "" : " (Inactive)"}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-red-600">{form.formState.errors.routeId?.message}</p>
            </div>
            <div>
              <label className="label">Cab *</label>
              <select className="field mt-2" {...form.register("cabId")}>
                <option value="">Select cab</option>
                {cabs.map((cab) => (
                  <option key={cab.id} value={cab.id}>
                    {cab.cabNumber} - {cab.registrationNumber}
                    {cab.isActive ? "" : " (Inactive)"}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-red-600">{form.formState.errors.cabId?.message}</p>
            </div>
            <label className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-rail">
              <input type="checkbox" className="h-4 w-4 accent-cargo" {...form.register("isActive")} />
              Active assignment
            </label>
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
