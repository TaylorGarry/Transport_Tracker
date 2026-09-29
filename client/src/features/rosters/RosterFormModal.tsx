// import { zodResolver } from "@hookform/resolvers/zod";
// import { X } from "lucide-react";
// import { useEffect, useState } from "react";
// import { useForm } from "react-hook-form";
// import { z } from "zod";
// import { ApiClientError } from "../../api/client";
// import type { WeeklyRoster } from "../../types/api";
// import type { RosterPayload } from "./rostersApi";

// const rosterFormSchema = z.object({
//   weekStartDate: z.string().trim().min(1, "Week start date is required."),
//   weekEndDate: z.string().trim().min(1, "Week end date is required."),
// });

// type RosterFormValues = z.infer<typeof rosterFormSchema>;

// interface RosterFormModalProps {
//   roster?: WeeklyRoster | null;
//   onClose: () => void;
//   onSubmit: (payload: RosterPayload) => Promise<void>;
// }

// export const RosterFormModal = ({ roster, onClose, onSubmit }: RosterFormModalProps) => {
//   const [serverError, setServerError] = useState<string | null>(null);
//   const form = useForm<RosterFormValues>({
//     resolver: zodResolver(rosterFormSchema),
//     defaultValues: {
//       weekStartDate: "",
//       weekEndDate: "",
//     },
//   });

//   useEffect(() => {
//     if (roster) {
//       form.reset({
//         weekStartDate: roster.weekStartDate.slice(0, 10),
//         weekEndDate: roster.weekEndDate.slice(0, 10),
//       });
//     } else {
//       form.reset({
//         weekStartDate: "",
//         weekEndDate: "",
//       });
//     }
//     setServerError(null);
//   }, [form, roster]);

//   const submit = form.handleSubmit(async (values) => {
//     setServerError(null);
//     try {
//       await onSubmit(values);
//     } catch (error) {
//       setServerError(error instanceof ApiClientError ? error.message : "Unable to save roster right now.");
//     }
//   });

//   return (
//     <div className="fixed inset-0 z-50 overflow-y-auto bg-ink/55 p-3 sm:p-6">
//       <div className="mx-auto max-w-2xl overflow-hidden rounded-xl border border-cargo/15 bg-white shadow-panel">
//         <div className="flex items-start justify-between gap-4 bg-cargo px-5 py-5 text-white sm:px-7">
//           <div>
//             <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/70">Roster planning</p>
//             <h2 className="mt-1 text-xl font-bold">Create weekly roster</h2>
//             <p className="mt-1 text-sm text-white/80">Draft a roster for one complete week window.</p>
//           </div>
//           <button className="shrink-0 rounded-md border border-white/40 bg-white/10 p-2 text-white transition hover:bg-white/20" onClick={onClose} aria-label="Close">
//             <X size={17} />
//           </button>
//         </div>
//         <form className="space-y-6 bg-mist/70 p-4 sm:p-6" onSubmit={(event) => void submit(event)}>
//           {serverError ? <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{serverError}</div> : null}
//           <div className="rounded-xl border border-cargo/15 bg-white p-4 shadow-sm sm:p-5">
//             <div className="mb-4">
//               <p className="text-sm font-semibold text-ink">Select roster dates</p>
//               <p className="mt-1 text-xs text-steel">Choose the first and last date for this weekly roster.</p>
//             </div>
//             <div className="grid gap-4 md:grid-cols-2">
//               <div>
//                 <label className="label font-semibold">Week Start Date *</label>
//               <input className="field mt-2 border-cargo/20 bg-mist focus:border-cargo" type="date" {...form.register("weekStartDate")} />
//               </div>
//               <div>
//                 <label className="label font-semibold">Week End Date *</label>
//               <input className="field mt-2 border-cargo/20 bg-mist focus:border-cargo" type="date" {...form.register("weekEndDate")} />
//               </div>
//             </div>
//           </div>
//           <div className="flex flex-col-reverse gap-3 border-t border-cargo/15 pt-5 sm:flex-row sm:justify-end">
//             <button type="button" className="btn-secondary" onClick={onClose}>
//               Cancel
//             </button>
//             <button className="btn-primary" type="submit" disabled={form.formState.isSubmitting}>
//               {form.formState.isSubmitting ? "Saving..." : "Create roster"}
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
import type { WeeklyRoster } from "../../types/api";
import type { RosterPayload } from "./rostersApi";

const rosterFormSchema = z.object({
  weekStartDate: z.string().trim().min(1, "Week start date is required."),
  weekEndDate: z.string().trim().min(1, "Week end date is required."),
});

type RosterFormValues = z.infer<typeof rosterFormSchema>;

interface RosterFormModalProps {
  roster?: WeeklyRoster | null;
  onClose: () => void;
  onSubmit: (payload: RosterPayload) => Promise<void>;
}

export const RosterFormModal = ({ roster, onClose, onSubmit }: RosterFormModalProps) => {
  const [serverError, setServerError] = useState<string | null>(null);
  const form = useForm<RosterFormValues>({
    resolver: zodResolver(rosterFormSchema),
    defaultValues: {
      weekStartDate: "",
      weekEndDate: "",
    },
  });

  useEffect(() => {
    if (roster) {
      form.reset({
        weekStartDate: roster.weekStartDate.slice(0, 10),
        weekEndDate: roster.weekEndDate.slice(0, 10),
      });
    } else {
      form.reset({
        weekStartDate: "",
        weekEndDate: "",
      });
    }
    setServerError(null);
  }, [form, roster]);

  const submit = form.handleSubmit(async (values) => {
    setServerError(null);
    try {
      await onSubmit(values);
    } catch (error) {
      setServerError(error instanceof ApiClientError ? error.message : "Unable to save roster right now.");
    }
  });

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-blue-950/55 p-3 sm:p-6">
      <div className="mx-auto max-w-2xl overflow-hidden rounded-xl border border-blue-300 bg-white shadow-panel">
        <div className="flex items-start justify-between gap-4 bg-blue-300 px-5 py-5 text-blue-950 sm:px-7">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-800">Roster planning</p>
            <h2 className="mt-1 text-xl font-bold">Create weekly roster</h2>
            <p className="mt-1 text-sm font-bold text-blue-900">Draft a roster for one complete week window.</p>
          </div>
          <button className="shrink-0 rounded-md border border-blue-700/40 bg-blue-700/10 p-2 text-blue-950 transition hover:bg-blue-700/20" onClick={onClose} aria-label="Close">
            <X size={17} />
          </button>
        </div>
        <form className="space-y-6 bg-blue-50/70 p-4 sm:p-6" onSubmit={(event) => void submit(event)}>
          {serverError ? <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm font-bold text-red-700">{serverError}</div> : null}
          <div className="rounded-xl border border-blue-300 bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-4">
              <p className="text-base font-bold text-ink">Select roster dates</p>
              <p className="mt-1 text-sm font-bold text-steel">Choose the first and last date for this weekly roster.</p>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="label font-bold">Week Start Date *</label>
              <input className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" type="date" {...form.register("weekStartDate")} />
              </div>
              <div>
                <label className="label font-bold">Week End Date *</label>
              <input className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" type="date" {...form.register("weekEndDate")} />
              </div>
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
              {form.formState.isSubmitting ? "Saving..." : "Create roster"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};