// import { zodResolver } from "@hookform/resolvers/zod";
// import { X } from "lucide-react";
// import { useEffect, useState } from "react";
// import { useForm, type UseFormSetError } from "react-hook-form";
// import { z } from "zod";
// import { ApiClientError } from "../../api/client";
// import type { Employee } from "../../types/api";
// import type { EmployeePayload } from "./employeesApi";

// const employeeFormSchema = z.object({
//   employeeId: z.string().trim().min(1, "Employee ID is required."),
//   pseudoName: z.string().trim().min(1, "Pseudo name is required."),
//   name: z.string().trim().min(2, "Name is required.").max(120),
//   email: z.string().trim().email("Valid email is required."),
//   phone: z.string().trim().optional().or(z.literal("")),
//   department: z.string().trim().optional().or(z.literal("")),
//   designation: z.string().trim().optional().or(z.literal("")),
//   isActive: z.boolean(),
// });

// export type EmployeeFormValues = z.infer<typeof employeeFormSchema>;

// interface EmployeeFormModalProps {
//   employee?: Employee | null;
//   onClose: () => void;
//   onSubmit: (values: EmployeePayload) => Promise<void>;
// }

// const mapServerErrors = (
//   error: unknown,
//   setError: UseFormSetError<EmployeeFormValues>,
//   setServerError: (message: string | null) => void,
// ) => {
//   if (!(error instanceof ApiClientError)) {
//     setServerError("Unable to save employee right now.");
//     return;
//   }

//   const fieldErrors = (error.details as { body?: { fieldErrors?: Record<string, string[]> } } | undefined)?.body?.fieldErrors;
//   if (fieldErrors) {
//     Object.entries(fieldErrors).forEach(([field, messages]) => {
//       if (messages.length === 0) {
//         return;
//       }
//       if (field in employeeFormSchema.shape) {
//         setError(field as keyof EmployeeFormValues, { message: messages[0] });
//       }
//     });
//   }

//   if (error.code === "EMPLOYEE_ID_ALREADY_EXISTS") {
//     setError("employeeId", { message: error.message });
//   } else if (error.code === "PSEUDO_NAME_ALREADY_EXISTS") {
//     setError("pseudoName", { message: error.message });
//   } else {
//     setServerError(error.message);
//   }
// };

// export const EmployeeFormModal = ({ employee, onClose, onSubmit }: EmployeeFormModalProps) => {
//   const [serverError, setServerError] = useState<string | null>(null);
//   const isEditing = Boolean(employee);
//   const form = useForm<EmployeeFormValues>({
//     resolver: zodResolver(employeeFormSchema),
//     defaultValues: {
//       employeeId: "",
//       pseudoName: "",
//       name: "",
//       email: "",
//       phone: "",
//       department: "",
//       designation: "",
//       isActive: true,
//     },
//   });

//   useEffect(() => {
//     if (employee) {
//       form.reset({
//         employeeId: employee.employeeId,
//         pseudoName: employee.pseudoName,
//         name: employee.name,
//         email: employee.email,
//         phone: employee.phone ?? "",
//         department: employee.department ?? "",
//         designation: employee.designation ?? "",
//         isActive: employee.isActive,
//       });
//     } else {
//       form.reset({
//         employeeId: "",
//         pseudoName: "",
//         name: "",
//         email: "",
//         phone: "",
//         department: "",
//         designation: "",
//         isActive: true,
//       });
//     }
//     setServerError(null);
//   }, [employee, form]);

//   const submit = form.handleSubmit(async (values) => {
//     setServerError(null);

//     try {
//       await onSubmit({
//         employeeId: values.employeeId,
//         pseudoName: values.pseudoName,
//         name: values.name,
//         email: values.email,
//         phone: values.phone,
//         department: values.department,
//         designation: values.designation,
//         isActive: values.isActive,
//       });
//     } catch (error) {
//       mapServerErrors(error, form.setError, setServerError);
//     }
//   });

//   return (
//     <div className="fixed inset-0 z-50 overflow-y-auto bg-ink/55 p-4 sm:p-6">
//       <div className="mx-auto max-w-3xl overflow-hidden rounded-xl bg-white shadow-panel">
//         <div className="flex items-center justify-between bg-cargo px-5 py-5 text-white sm:px-6">
//           <div>
//             <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/70">Employee directory</p>
//             <h2 className="mt-1 text-xl font-bold">{isEditing ? "Edit employee" : "Add employee"}</h2>
//             <p className="mt-1 text-sm text-white/80">Maintain employee identity and contact information.</p>
//           </div>
//           <button className="rounded-md border border-white/40 bg-white/10 p-2 text-white transition hover:bg-white/20" onClick={onClose} aria-label="Close">
//             <X size={17} />
//           </button>
//         </div>

//         <form className="space-y-5 bg-mist p-5 sm:p-6" onSubmit={(event) => void submit(event)}>
//           {serverError ? (
//             <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{serverError}</div>
//           ) : null}

//           <div className="grid gap-4 rounded-xl border border-cargo/15 bg-white p-4 md:grid-cols-2">
//             <div>
//               <label className="label">Employee ID *</label>
//               <input className="field mt-2 border-cargo/20 bg-mist focus:border-cargo" {...form.register("employeeId")} />
//               <p className="mt-1 text-xs text-red-600">{form.formState.errors.employeeId?.message}</p>
//             </div>
//             <div>
//               <label className="label">Pseudo Name *</label>
//               <input className="field mt-2 border-cargo/20 bg-mist focus:border-cargo" {...form.register("pseudoName")} />
//               <p className="mt-1 text-xs text-red-600">{form.formState.errors.pseudoName?.message}</p>
//             </div>
//             <div>
//               <label className="label">Name *</label>
//               <input className="field mt-2 border-cargo/20 bg-mist focus:border-cargo" {...form.register("name")} />
//               <p className="mt-1 text-xs text-red-600">{form.formState.errors.name?.message}</p>
//             </div>
//             <div>
//               <label className="label">Email *</label>
//               <input className="field mt-2 border-cargo/20 bg-mist focus:border-cargo" {...form.register("email")} />
//               <p className="mt-1 text-xs text-red-600">{form.formState.errors.email?.message}</p>
//             </div>
//             <div>
//               <label className="label">Phone</label>
//               <input className="field mt-2 border-cargo/20 bg-mist focus:border-cargo" {...form.register("phone")} />
//             </div>
//             <div>
//               <label className="label">Department</label>
//               <input className="field mt-2 border-cargo/20 bg-mist focus:border-cargo" {...form.register("department")} />
//             </div>
//             <div>
//               <label className="label">Designation</label>
//               <input className="field mt-2 border-cargo/20 bg-mist focus:border-cargo" {...form.register("designation")} />
//             </div>
//             <label className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-rail">
//               <input type="checkbox" className="h-4 w-4 accent-cargo" {...form.register("isActive")} />
//               Active employee
//             </label>
//           </div>

//           <div className="flex justify-end gap-3 border-t border-cargo/15 pt-5">
//             <button type="button" className="btn-secondary" onClick={onClose}>
//               Cancel
//             </button>
//             <button className="btn-primary" type="submit" disabled={form.formState.isSubmitting}>
//               {form.formState.isSubmitting ? "Saving..." : "Save employee"}
//             </button>
//           </div>
//         </form>
//       </div>
//     </div>
//   );
// };



import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm, type UseFormSetError } from "react-hook-form";
import { z } from "zod";
import { ApiClientError } from "../../api/client";
import type { Employee } from "../../types/api";
import type { EmployeePayload } from "./employeesApi";

const employeeFormSchema = z.object({
  employeeId: z.string().trim().min(1, "Employee ID is required."),
  pseudoName: z.string().trim().min(1, "Pseudo name is required."),
  name: z.string().trim().min(2, "Name is required.").max(120),
  email: z.string().trim().email("Valid email is required."),
  phone: z.string().trim().optional().or(z.literal("")),
  department: z.string().trim().optional().or(z.literal("")),
  designation: z.string().trim().optional().or(z.literal("")),
  isActive: z.boolean(),
});

export type EmployeeFormValues = z.infer<typeof employeeFormSchema>;

interface EmployeeFormModalProps {
  employee?: Employee | null;
  onClose: () => void;
  onSubmit: (values: EmployeePayload) => Promise<void>;
}

const mapServerErrors = (
  error: unknown,
  setError: UseFormSetError<EmployeeFormValues>,
  setServerError: (message: string | null) => void,
) => {
  if (!(error instanceof ApiClientError)) {
    setServerError("Unable to save employee right now.");
    return;
  }

  const fieldErrors = (error.details as { body?: { fieldErrors?: Record<string, string[]> } } | undefined)?.body?.fieldErrors;
  if (fieldErrors) {
    Object.entries(fieldErrors).forEach(([field, messages]) => {
      if (messages.length === 0) {
        return;
      }
      if (field in employeeFormSchema.shape) {
        setError(field as keyof EmployeeFormValues, { message: messages[0] });
      }
    });
  }

  if (error.code === "EMPLOYEE_ID_ALREADY_EXISTS") {
    setError("employeeId", { message: error.message });
  } else if (error.code === "PSEUDO_NAME_ALREADY_EXISTS") {
    setError("pseudoName", { message: error.message });
  } else {
    setServerError(error.message);
  }
};

export const EmployeeFormModal = ({ employee, onClose, onSubmit }: EmployeeFormModalProps) => {
  const [serverError, setServerError] = useState<string | null>(null);
  const isEditing = Boolean(employee);
  const form = useForm<EmployeeFormValues>({
    resolver: zodResolver(employeeFormSchema),
    defaultValues: {
      employeeId: "",
      pseudoName: "",
      name: "",
      email: "",
      phone: "",
      department: "",
      designation: "",
      isActive: true,
    },
  });

  useEffect(() => {
    if (employee) {
      form.reset({
        employeeId: employee.employeeId,
        pseudoName: employee.pseudoName,
        name: employee.name,
        email: employee.email,
        phone: employee.phone ?? "",
        department: employee.department ?? "",
        designation: employee.designation ?? "",
        isActive: employee.isActive,
      });
    } else {
      form.reset({
        employeeId: "",
        pseudoName: "",
        name: "",
        email: "",
        phone: "",
        department: "",
        designation: "",
        isActive: true,
      });
    }
    setServerError(null);
  }, [employee, form]);

  const submit = form.handleSubmit(async (values) => {
    setServerError(null);

    try {
      await onSubmit({
        employeeId: values.employeeId,
        pseudoName: values.pseudoName,
        name: values.name,
        email: values.email,
        phone: values.phone,
        department: values.department,
        designation: values.designation,
        isActive: values.isActive,
      });
    } catch (error) {
      mapServerErrors(error, form.setError, setServerError);
    }
  });

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-blue-950/55 p-4 sm:p-6">
      <div className="mx-auto max-w-3xl overflow-hidden rounded-xl border border-blue-300 bg-white shadow-panel">
        <div className="flex items-center justify-between bg-blue-300 px-5 py-5 text-blue-950 sm:px-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-800">Employee directory</p>
            <h2 className="mt-1 text-xl font-bold">{isEditing ? "Edit employee" : "Add employee"}</h2>
            <p className="mt-1 text-sm font-bold text-blue-900">Maintain employee identity and contact information.</p>
          </div>
          <button className="rounded-md border border-blue-700/40 bg-blue-700/10 p-2 text-blue-950 transition hover:bg-blue-700/20" onClick={onClose} aria-label="Close">
            <X size={17} />
          </button>
        </div>

        <form className="space-y-5 bg-blue-50 p-5 sm:p-6" onSubmit={(event) => void submit(event)}>
          {serverError ? (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm font-bold text-red-700">{serverError}</div>
          ) : null}

          <div className="grid gap-4 rounded-xl border border-blue-300 bg-white p-4 md:grid-cols-2">
            <div>
              <label className="label font-bold">Employee ID *</label>
              <input className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" {...form.register("employeeId")} />
              <p className="mt-1 text-xs font-bold text-red-600">{form.formState.errors.employeeId?.message}</p>
            </div>
            <div>
              <label className="label font-bold">Pseudo Name *</label>
              <input className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" {...form.register("pseudoName")} />
              <p className="mt-1 text-xs font-bold text-red-600">{form.formState.errors.pseudoName?.message}</p>
            </div>
            <div>
              <label className="label font-bold">Name *</label>
              <input className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" {...form.register("name")} />
              <p className="mt-1 text-xs font-bold text-red-600">{form.formState.errors.name?.message}</p>
            </div>
            <div>
              <label className="label font-bold">Email *</label>
              <input className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" {...form.register("email")} />
              <p className="mt-1 text-xs font-bold text-red-600">{form.formState.errors.email?.message}</p>
            </div>
            <div>
              <label className="label font-bold">Phone</label>
              <input className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" {...form.register("phone")} />
            </div>
            <div>
              <label className="label font-bold">Department</label>
              <input className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" {...form.register("department")} />
            </div>
            <div>
              <label className="label font-bold">Designation</label>
              <input className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" {...form.register("designation")} />
            </div>
            <label className="mt-8 inline-flex items-center gap-2 text-base font-bold text-rail">
              <input type="checkbox" className="h-4 w-4 accent-blue-700" {...form.register("isActive")} />
              Active employee
            </label>
          </div>

          <div className="flex justify-end gap-3 border-t border-blue-300 pt-5">
            <button type="button" className="btn-secondary font-bold" onClick={onClose}>
              Cancel
            </button>
            <button
              className="inline-flex items-center justify-center gap-2 rounded-md bg-blue-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800 disabled:opacity-70"
              type="submit"
              disabled={form.formState.isSubmitting}
            >
              {form.formState.isSubmitting ? "Saving..." : "Save employee"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};