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
//     <div
//       className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/60 p-4 backdrop-blur-sm sm:p-6"
//       role="dialog"
//       aria-modal="true"
//       aria-labelledby="employee-form-title"
//     >
//       <div className="my-4 w-full max-w-3xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/20 sm:my-8">
//         {/* Header — gradient banner */}
//         <div className="relative overflow-hidden bg-gradient-to-br from-blue-600 to-blue-700 px-5 py-5 text-white sm:px-6 sm:py-6">
//           <div className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
//           <div className="pointer-events-none absolute -bottom-16 -left-8 h-32 w-32 rounded-full bg-white/5 blur-2xl" />

//           <div className="relative flex items-start justify-between gap-3">
//             <div className="min-w-0">
//               <span className="inline-flex items-center rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-white ring-1 ring-inset ring-white/25 sm:text-[11px]">
//                 Employee directory
//               </span>
//               <h2
//                 id="employee-form-title"
//                 className="mt-2 text-xl font-bold tracking-tight sm:text-2xl"
//               >
//                 {isEditing ? "Edit employee" : "Add employee"}
//               </h2>
//               <p className="mt-1 max-w-lg text-xs font-medium leading-relaxed text-blue-100 sm:text-sm">
//                 Maintain employee identity and contact information.
//               </p>
//             </div>
//             <button
//               className="shrink-0 rounded-lg border border-white/20 bg-white/10 p-2 text-white transition hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
//               onClick={onClose}
//               aria-label="Close"
//             >
//               <X size={17} />
//             </button>
//           </div>
//         </div>

//         <form className="space-y-5 bg-slate-50 p-4 sm:space-y-6 sm:p-6" onSubmit={(event) => void submit(event)}>
//           {serverError ? (
//             <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
//               {serverError}
//             </div>
//           ) : null}

//           <div className="grid gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 md:grid-cols-2">
//             <div className="md:col-span-2">
//               <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-2">
//                 <span className="h-4 w-1 rounded-full bg-blue-600" />
//                 <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Identity</h3>
//               </div>
//             </div>

//             <div>
//               <label className="label font-semibold">Employee ID *</label>
//               <input
//                 className="field mt-1.5 text-sm font-medium sm:text-base"
//                 {...form.register("employeeId")}
//               />
//               {form.formState.errors.employeeId?.message ? (
//                 <p className="mt-1 text-xs font-semibold text-red-600">{form.formState.errors.employeeId.message}</p>
//               ) : null}
//             </div>
//             <div>
//               <label className="label font-semibold">Pseudo Name *</label>
//               <input
//                 className="field mt-1.5 text-sm font-medium sm:text-base"
//                 {...form.register("pseudoName")}
//               />
//               {form.formState.errors.pseudoName?.message ? (
//                 <p className="mt-1 text-xs font-semibold text-red-600">{form.formState.errors.pseudoName.message}</p>
//               ) : null}
//             </div>
//             <div>
//               <label className="label font-semibold">Name *</label>
//               <input
//                 className="field mt-1.5 text-sm font-medium sm:text-base"
//                 {...form.register("name")}
//               />
//               {form.formState.errors.name?.message ? (
//                 <p className="mt-1 text-xs font-semibold text-red-600">{form.formState.errors.name.message}</p>
//               ) : null}
//             </div>
//             <div>
//               <label className="label font-semibold">Email *</label>
//               <input
//                 className="field mt-1.5 text-sm font-medium sm:text-base"
//                 {...form.register("email")}
//               />
//               {form.formState.errors.email?.message ? (
//                 <p className="mt-1 text-xs font-semibold text-red-600">{form.formState.errors.email.message}</p>
//               ) : null}
//             </div>

//             <div className="md:col-span-2">
//               <div className="mb-3 mt-2 flex items-center gap-2 border-b border-slate-100 pb-2">
//                 <span className="h-4 w-1 rounded-full bg-emerald-600" />
//                 <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Contact & Role</h3>
//               </div>
//             </div>

//             <div>
//               <label className="label font-semibold">Phone</label>
//               <input
//                 className="field mt-1.5 text-sm font-medium sm:text-base"
//                 {...form.register("phone")}
//               />
//             </div>
//             <div>
//               <label className="label font-semibold">Department</label>
//               <input
//                 className="field mt-1.5 text-sm font-medium sm:text-base"
//                 {...form.register("department")}
//               />
//             </div>
//             <div className="md:col-span-2">
//               <label className="label font-semibold">Designation</label>
//               <input
//                 className="field mt-1.5 text-sm font-medium sm:text-base"
//                 {...form.register("designation")}
//               />
//             </div>

//             <div className="md:col-span-2">
//               <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50/50">
//                 <input
//                   type="checkbox"
//                   className="h-4 w-4 rounded accent-blue-600"
//                   {...form.register("isActive")}
//                 />
//                 Active employee
//               </label>
//             </div>
//           </div>

//           <div className="flex flex-col-reverse gap-2.5 border-t border-slate-200 pt-4 sm:flex-row sm:justify-end sm:gap-3 sm:pt-5">
//             <button
//               type="button"
//               className="btn-secondary w-full justify-center px-4 py-2.5 text-sm font-semibold sm:w-auto"
//               onClick={onClose}
//             >
//               Cancel
//             </button>
//             <button
//               className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-500/25 transition hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-500/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-70 sm:w-auto"
//               type="submit"
//               disabled={form.formState.isSubmitting}
//             >
//               {form.formState.isSubmitting ? "Saving..." : "Save employee"}
//             </button>
//           </div>
//         </form>
//       </div>
//     </div>
//   );
// };