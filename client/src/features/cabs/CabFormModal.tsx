// import { zodResolver } from "@hookform/resolvers/zod";
// import { X } from "lucide-react";
// import { useEffect, useState } from "react";
// import { useForm } from "react-hook-form";
// import { z } from "zod";
// import { ApiClientError } from "../../api/client";
// import type { Cab } from "../../types/api";
// import type { CabPayload } from "./cabsApi";

// const cabFormSchema = z.object({
//   cabNumber: z.string().trim().min(1, "Cab number is required."),
//   registrationNumber: z.string().trim().min(1, "Registration number is required."),
//   capacity: z.number().int().positive("Capacity must be at least 1."),
//   isActive: z.boolean(),
// });

// type CabFormValues = z.infer<typeof cabFormSchema>;

// interface CabFormModalProps {
//   cab?: Cab | null;
//   onClose: () => void;
//   onSubmit: (payload: CabPayload) => Promise<void>;
// }

// export const CabFormModal = ({ cab, onClose, onSubmit }: CabFormModalProps) => {
//   const [serverError, setServerError] = useState<string | null>(null);
//   const isEditing = Boolean(cab);
//   const form = useForm<CabFormValues>({
//     resolver: zodResolver(cabFormSchema),
//     defaultValues: {
//       cabNumber: "",
//       registrationNumber: "",
//       capacity: 1,
//       isActive: true,
//     },
//   });

//   useEffect(() => {
//     if (cab) {
//       form.reset({
//         cabNumber: cab.cabNumber,
//         registrationNumber: cab.registrationNumber,
//         capacity: cab.capacity,
//         isActive: cab.isActive,
//       });
//     } else {
//       form.reset({
//         cabNumber: "",
//         registrationNumber: "",
//         capacity: 1,
//         isActive: true,
//       });
//     }
//     setServerError(null);
//   }, [cab, form]);

//   const submit = form.handleSubmit(async (values) => {
//     setServerError(null);
//     try {
//       await onSubmit({
//         cabNumber: values.cabNumber,
//         registrationNumber: values.registrationNumber,
//         capacity: values.capacity,
//         isActive: values.isActive,
//       });
//     } catch (error) {
//       setServerError(error instanceof ApiClientError ? error.message : "Unable to save cab right now.");
//     }
//   });

//   return (
//     <div className="fixed inset-0 z-50 overflow-y-auto bg-ink/55 p-4 sm:p-6">
//       <div className="mx-auto max-w-3xl overflow-hidden rounded-xl bg-white shadow-panel">
//         <div className="flex items-center justify-between bg-cargo px-5 py-5 text-white sm:px-6">
//           <div>
//             <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/70">Fleet</p>
//             <h2 className="mt-1 text-xl font-bold">{isEditing ? "Edit cab" : "Add cab"}</h2>
//             <p className="mt-1 text-sm text-white/80">Manage cab records and capacity settings.</p>
//           </div>
//           <button className="rounded-md border border-white/40 bg-white/10 p-2 text-white transition hover:bg-white/20" onClick={onClose} aria-label="Close">
//             <X size={17} />
//           </button>
//         </div>
//         <form className="space-y-5 bg-mist p-5 sm:p-6" onSubmit={(event) => void submit(event)}>
//           {serverError ? <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{serverError}</div> : null}
//           <div className="grid gap-4 rounded-xl border border-cargo/15 bg-white p-4 md:grid-cols-2">
//             <div>
//               <label className="label">Cab Number *</label>
//               <input className="field mt-2 border-cargo/20 bg-mist focus:border-cargo" {...form.register("cabNumber")} />
//               <p className="mt-1 text-xs text-red-600">{form.formState.errors.cabNumber?.message}</p>
//             </div>
//             <div>
//               <label className="label">Registration Number *</label>
//               <input className="field mt-2 border-cargo/20 bg-mist focus:border-cargo" {...form.register("registrationNumber")} />
//               <p className="mt-1 text-xs text-red-600">{form.formState.errors.registrationNumber?.message}</p>
//             </div>
//             <div>
//               <label className="label">Capacity *</label>
//               <input className="field mt-2 border-cargo/20 bg-mist focus:border-cargo" type="number" min={1} {...form.register("capacity", { valueAsNumber: true })} />
//               <p className="mt-1 text-xs text-red-600">{form.formState.errors.capacity?.message}</p>
//             </div>
//             <label className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-rail">
//               <input type="checkbox" className="h-4 w-4 accent-cargo" {...form.register("isActive")} />
//               Active cab
//             </label>
//           </div>
//           <div className="flex justify-end gap-3 border-t border-cargo/15 pt-5">
//             <button type="button" className="btn-secondary" onClick={onClose}>
//               Cancel
//             </button>
//             <button className="btn-primary" type="submit" disabled={form.formState.isSubmitting}>
//               {form.formState.isSubmitting ? "Saving..." : "Save cab"}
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
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ApiClientError } from "../../api/client";
import type { Cab } from "../../types/api";
import type { CabPayload } from "./cabsApi";

const cabFormSchema = z.object({
  cabNumber: z.string().trim().min(1, "Cab number is required."),
  registrationNumber: z.string().trim().min(1, "Registration number is required."),
  capacity: z.number().int().positive("Capacity must be at least 1."),
  isActive: z.boolean(),
});

type CabFormValues = z.infer<typeof cabFormSchema>;

interface CabFormModalProps {
  cab?: Cab | null;
  onClose: () => void;
  onSubmit: (payload: CabPayload) => Promise<void>;
}

export const CabFormModal = ({ cab, onClose, onSubmit }: CabFormModalProps) => {
  const [serverError, setServerError] = useState<string | null>(null);
  const isEditing = Boolean(cab);
  const form = useForm<CabFormValues>({
    resolver: zodResolver(cabFormSchema),
    defaultValues: {
      cabNumber: "",
      registrationNumber: "",
      capacity: 1,
      isActive: true,
    },
  });

  useEffect(() => {
    if (cab) {
      form.reset({
        cabNumber: cab.cabNumber,
        registrationNumber: cab.registrationNumber,
        capacity: cab.capacity,
        isActive: cab.isActive,
      });
    } else {
      form.reset({
        cabNumber: "",
        registrationNumber: "",
        capacity: 1,
        isActive: true,
      });
    }
    setServerError(null);
  }, [cab, form]);

  const submit = form.handleSubmit(async (values) => {
    setServerError(null);
    try {
      await onSubmit({
        cabNumber: values.cabNumber,
        registrationNumber: values.registrationNumber,
        capacity: values.capacity,
        isActive: values.isActive,
      });
    } catch (error) {
      setServerError(error instanceof ApiClientError ? error.message : "Unable to save cab right now.");
    }
  });

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-blue-950/55 p-4 sm:p-6">
      <div className="mx-auto max-w-3xl overflow-hidden rounded-xl border border-blue-300 bg-white shadow-panel">
        <div className="flex items-center justify-between bg-blue-300 px-5 py-5 text-blue-950 sm:px-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-800">Fleet</p>
            <h2 className="mt-1 text-xl font-bold">{isEditing ? "Edit cab" : "Add cab"}</h2>
            <p className="mt-1 text-sm font-bold text-blue-900">Manage cab records and capacity settings.</p>
          </div>
          <button className="rounded-md border border-blue-700/40 bg-blue-700/10 p-2 text-blue-950 transition hover:bg-blue-700/20" onClick={onClose} aria-label="Close">
            <X size={17} />
          </button>
        </div>
        <form className="space-y-5 bg-blue-50 p-5 sm:p-6" onSubmit={(event) => void submit(event)}>
          {serverError ? <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm font-bold text-red-700">{serverError}</div> : null}
          <div className="grid gap-4 rounded-xl border border-blue-300 bg-white p-4 md:grid-cols-2">
            <div>
              <label className="label font-bold">Cab Number *</label>
              <input className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" {...form.register("cabNumber")} />
              <p className="mt-1 text-xs font-bold text-red-600">{form.formState.errors.cabNumber?.message}</p>
            </div>
            <div>
              <label className="label font-bold">Registration Number *</label>
              <input className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" {...form.register("registrationNumber")} />
              <p className="mt-1 text-xs font-bold text-red-600">{form.formState.errors.registrationNumber?.message}</p>
            </div>
            <div>
              <label className="label font-bold">Capacity *</label>
              <input className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" type="number" min={1} {...form.register("capacity", { valueAsNumber: true })} />
              <p className="mt-1 text-xs font-bold text-red-600">{form.formState.errors.capacity?.message}</p>
            </div>
            <label className="mt-8 inline-flex items-center gap-2 text-base font-bold text-rail">
              <input type="checkbox" className="h-4 w-4 accent-blue-700" {...form.register("isActive")} />
              Active cab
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
              {form.formState.isSubmitting ? "Saving..." : "Save cab"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};