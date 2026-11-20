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
import { Clock, X } from "lucide-react";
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
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/60 p-4 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shift-form-title"
    >
      <div className="my-4 w-full max-w-3xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/20 sm:my-8">
        {/* Header — gradient banner */}
        <div className="relative overflow-hidden bg-gradient-to-br from-blue-600 to-blue-700 px-5 py-5 text-white sm:px-6 sm:py-6">
          <div className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-16 -left-8 h-32 w-32 rounded-full bg-white/5 blur-2xl" />

          <div className="relative flex items-start justify-between gap-3">
            <div className="min-w-0">
              <span className="inline-flex items-center rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-white ring-1 ring-inset ring-white/25 sm:text-[11px]">
                Scheduling
              </span>
              <h2
                id="shift-form-title"
                className="mt-2 text-xl font-bold tracking-tight sm:text-2xl"
              >
                {isEditing ? "Edit shift" : "Add shift"}
              </h2>
              <p className="mt-1 max-w-lg text-xs font-medium leading-relaxed text-blue-100 sm:text-sm">
                Create overnight and daytime shift windows explicitly.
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

          <div className="grid gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 md:grid-cols-2">
            {/* Section: Shift identity */}
            <div className="md:col-span-2">
              <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-2">
                <span className="h-4 w-1 rounded-full bg-blue-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Shift identity</h3>
              </div>
            </div>

            <div>
              <label className="label font-semibold">Shift Name *</label>
              <input className="field mt-1.5 text-sm font-medium sm:text-base" {...form.register("shiftName")} />
              {form.formState.errors.shiftName?.message ? (
                <p className="mt-1 text-xs font-semibold text-red-600">{form.formState.errors.shiftName.message}</p>
              ) : null}
            </div>
            <div>
              <label className="label font-semibold">Shift Code *</label>
              <input className="field mt-1.5 text-sm font-medium sm:text-base" {...form.register("shiftCode")} />
              {form.formState.errors.shiftCode?.message ? (
                <p className="mt-1 text-xs font-semibold text-red-600">{form.formState.errors.shiftCode.message}</p>
              ) : null}
            </div>

            {/* Section: Timing */}
            <div className="md:col-span-2">
              <div className="mb-3 mt-2 flex items-center gap-2 border-b border-slate-100 pb-2">
                <span className="h-4 w-1 rounded-full bg-amber-500" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Timing</h3>
              </div>
            </div>

            <div>
  <label className="label font-semibold">Start Time *</label>
  <div className="relative mt-1.5">
    <Clock
      size={15}
      className="pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 text-slate-400"
      aria-hidden="true"
    />
    <input
      className="field-time text-sm font-medium sm:text-base"
      type="time"
      {...form.register("startTime")}
    />
  </div>
  {form.formState.errors.startTime?.message ? (
    <p className="mt-1 text-xs font-semibold text-red-600">{form.formState.errors.startTime.message}</p>
  ) : null}
</div>
<div>
  <label className="label font-semibold">End Time *</label>
  <div className="relative mt-1.5">
    <Clock
      size={15}
      className="pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 text-slate-400"
      aria-hidden="true"
    />
    <input
      className="field-time text-sm font-medium sm:text-base"
      type="time"
      {...form.register("endTime")}
    />
  </div>
  {form.formState.errors.endTime?.message ? (
    <p className="mt-1 text-xs font-semibold text-red-600">{form.formState.errors.endTime.message}</p>
  ) : null}
</div>

            {/* Section: Settings */}
            <div className="md:col-span-2">
              <div className="mb-3 mt-2 flex items-center gap-2 border-b border-slate-100 pb-2">
                <span className="h-4 w-1 rounded-full bg-emerald-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Settings</h3>
              </div>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50/50">
              <input type="checkbox" className="h-4 w-4 rounded accent-blue-600" {...form.register("isOvernight")} />
              Overnight shift
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50/50">
              <input type="checkbox" className="h-4 w-4 rounded accent-blue-600" {...form.register("isActive")} />
              Active shift
            </label>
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
              {form.formState.isSubmitting ? "Saving..." : "Save shift"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};