// import { zodResolver } from "@hookform/resolvers/zod";
// import { X } from "lucide-react";
// import { useEffect, useState } from "react";
// import { useForm } from "react-hook-form";
// import { z } from "zod";
// import { ApiClientError } from "../../api/client";
// import type { Shift } from "../../types/api";
// import type { ShiftPayload } from "./shiftsApi";

// const shiftFormSchema = z.object({
//   shiftName: z.string().trim().min(1, "Shift name is required."),
//   shiftCode: z.string().trim().min(1, "Shift code is required."),
//   startTime: z.string().trim().min(1, "Start time is required."),
//   endTime: z.string().trim().min(1, "End time is required."),
//   isOvernight: z.boolean(),
//   isActive: z.boolean(),
// });

// type ShiftFormValues = z.infer<typeof shiftFormSchema>;

// interface ShiftFormModalProps {
//   shift?: Shift | null;
//   onClose: () => void;
//   onSubmit: (payload: ShiftPayload) => Promise<void>;
// }

// export const ShiftFormModal = ({ shift, onClose, onSubmit }: ShiftFormModalProps) => {
//   const [serverError, setServerError] = useState<string | null>(null);
//   const isEditing = Boolean(shift);
//   const form = useForm<ShiftFormValues>({
//     resolver: zodResolver(shiftFormSchema),
//     defaultValues: {
//       shiftName: "",
//       shiftCode: "",
//       startTime: "18:00",
//       endTime: "03:00",
//       isOvernight: true,
//       isActive: true,
//     },
//   });

//   useEffect(() => {
//     if (shift) {
//       form.reset({
//         shiftName: shift.shiftName,
//         shiftCode: shift.shiftCode,
//         startTime: shift.startTime,
//         endTime: shift.endTime,
//         isOvernight: shift.isOvernight,
//         isActive: shift.isActive,
//       });
//     } else {
//       form.reset({
//         shiftName: "",
//         shiftCode: "",
//         startTime: "18:00",
//         endTime: "03:00",
//         isOvernight: true,
//         isActive: true,
//       });
//     }
//     setServerError(null);
//   }, [form, shift]);

//   const submit = form.handleSubmit(async (values) => {
//     setServerError(null);
//     try {
//       await onSubmit(values);
//     } catch (error) {
//       setServerError(error instanceof ApiClientError ? error.message : "Unable to save shift right now.");
//     }
//   });

//   return (
//     <div className="fixed inset-0 z-50 overflow-y-auto bg-ink/55 p-4 sm:p-6">
//       <div className="mx-auto max-w-3xl overflow-hidden rounded-xl bg-white shadow-panel">
//         <div className="flex items-center justify-between bg-cargo px-5 py-5 text-white sm:px-6">
//           <div>
//             <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/70">Scheduling</p>
//             <h2 className="mt-1 text-xl font-bold">{isEditing ? "Edit shift" : "Add shift"}</h2>
//             <p className="mt-1 text-sm text-white/80">Create overnight and daytime shift windows explicitly.</p>
//           </div>
//           <button className="rounded-md border border-white/40 bg-white/10 p-2 text-white transition hover:bg-white/20" onClick={onClose} aria-label="Close">
//             <X size={17} />
//           </button>
//         </div>
//         <form className="space-y-5 bg-mist p-5 sm:p-6" onSubmit={(event) => void submit(event)}>
//           {serverError ? <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{serverError}</div> : null}
//           <div className="grid gap-4 rounded-xl border border-cargo/15 bg-white p-4 md:grid-cols-2">
//             <div>
//               <label className="label">Shift Name *</label>
//               <input className="field mt-2 border-cargo/20 bg-mist focus:border-cargo" {...form.register("shiftName")} />
//             </div>
//             <div>
//               <label className="label">Shift Code *</label>
//               <input className="field mt-2 border-cargo/20 bg-mist focus:border-cargo" {...form.register("shiftCode")} />
//             </div>
//             <div>
//               <label className="label">Start Time *</label>
//               <input className="field mt-2 border-cargo/20 bg-mist focus:border-cargo" type="time" {...form.register("startTime")} />
//             </div>
//             <div>
//               <label className="label">End Time *</label>
//               <input className="field mt-2 border-cargo/20 bg-mist focus:border-cargo" type="time" {...form.register("endTime")} />
//             </div>
//             <label className="inline-flex items-center gap-2 text-sm font-medium text-rail">
//               <input type="checkbox" className="h-4 w-4 accent-cargo" {...form.register("isOvernight")} />
//               Overnight shift
//             </label>
//             <label className="inline-flex items-center gap-2 text-sm font-medium text-rail">
//               <input type="checkbox" className="h-4 w-4 accent-cargo" {...form.register("isActive")} />
//               Active shift
//             </label>
//           </div>
//           <div className="flex justify-end gap-3 border-t border-cargo/15 pt-5">
//             <button type="button" className="btn-secondary" onClick={onClose}>
//               Cancel
//             </button>
//             <button className="btn-primary" type="submit" disabled={form.formState.isSubmitting}>
//               {form.formState.isSubmitting ? "Saving..." : "Save shift"}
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
import type { Shift } from "../../types/api";
import type { ShiftPayload } from "./shiftsApi";

const shiftFormSchema = z.object({
  shiftName: z.string().trim().min(1, "Shift name is required."),
  shiftCode: z.string().trim().min(1, "Shift code is required."),
  startTime: z.string().trim().min(1, "Start time is required."),
  endTime: z.string().trim().min(1, "End time is required."),
  isOvernight: z.boolean(),
  isActive: z.boolean(),
});

type ShiftFormValues = z.infer<typeof shiftFormSchema>;

interface ShiftFormModalProps {
  shift?: Shift | null;
  onClose: () => void;
  onSubmit: (payload: ShiftPayload) => Promise<void>;
}

export const ShiftFormModal = ({ shift, onClose, onSubmit }: ShiftFormModalProps) => {
  const [serverError, setServerError] = useState<string | null>(null);
  const isEditing = Boolean(shift);
  const form = useForm<ShiftFormValues>({
    resolver: zodResolver(shiftFormSchema),
    defaultValues: {
      shiftName: "",
      shiftCode: "",
      startTime: "18:00",
      endTime: "03:00",
      isOvernight: true,
      isActive: true,
    },
  });

  useEffect(() => {
    if (shift) {
      form.reset({
        shiftName: shift.shiftName,
        shiftCode: shift.shiftCode,
        startTime: shift.startTime,
        endTime: shift.endTime,
        isOvernight: shift.isOvernight,
        isActive: shift.isActive,
      });
    } else {
      form.reset({
        shiftName: "",
        shiftCode: "",
        startTime: "18:00",
        endTime: "03:00",
        isOvernight: true,
        isActive: true,
      });
    }
    setServerError(null);
  }, [form, shift]);

  const submit = form.handleSubmit(async (values) => {
    setServerError(null);
    try {
      await onSubmit(values);
    } catch (error) {
      setServerError(error instanceof ApiClientError ? error.message : "Unable to save shift right now.");
    }
  });

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-blue-950/55 p-4 sm:p-6">
      <div className="mx-auto max-w-3xl overflow-hidden rounded-xl border border-blue-300 bg-white shadow-panel">
        <div className="flex items-center justify-between bg-blue-300 px-5 py-5 text-blue-950 sm:px-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-800">Scheduling</p>
            <h2 className="mt-1 text-xl font-bold">{isEditing ? "Edit shift" : "Add shift"}</h2>
            <p className="mt-1 text-sm font-bold text-blue-900">Create overnight and daytime shift windows explicitly.</p>
          </div>
          <button className="rounded-md border border-blue-700/40 bg-blue-700/10 p-2 text-blue-950 transition hover:bg-blue-700/20" onClick={onClose} aria-label="Close">
            <X size={17} />
          </button>
        </div>
        <form className="space-y-5 bg-blue-50 p-5 sm:p-6" onSubmit={(event) => void submit(event)}>
          {serverError ? <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm font-bold text-red-700">{serverError}</div> : null}
          <div className="grid gap-4 rounded-xl border border-blue-300 bg-white p-4 md:grid-cols-2">
            <div>
              <label className="label font-bold">Shift Name *</label>
              <input className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" {...form.register("shiftName")} />
            </div>
            <div>
              <label className="label font-bold">Shift Code *</label>
              <input className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" {...form.register("shiftCode")} />
            </div>
            <div>
              <label className="label font-bold">Start Time *</label>
              <input className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" type="time" {...form.register("startTime")} />
            </div>
            <div>
              <label className="label font-bold">End Time *</label>
              <input className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" type="time" {...form.register("endTime")} />
            </div>
            <label className="inline-flex items-center gap-2 text-base font-bold text-rail">
              <input type="checkbox" className="h-4 w-4 accent-blue-700" {...form.register("isOvernight")} />
              Overnight shift
            </label>
            <label className="inline-flex items-center gap-2 text-base font-bold text-rail">
              <input type="checkbox" className="h-4 w-4 accent-blue-700" {...form.register("isActive")} />
              Active shift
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
              {form.formState.isSubmitting ? "Saving..." : "Save shift"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};