import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarRange, X } from "lucide-react";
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
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/60 p-4 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="roster-form-title"
    >
      <div className="my-4 w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/20 sm:my-8">
        {/* Header — gradient banner */}
        <div className="relative overflow-hidden bg-gradient-to-br from-blue-600 to-blue-700 px-5 py-5 text-white sm:px-7 sm:py-6">
          <div className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-16 -left-8 h-32 w-32 rounded-full bg-white/5 blur-2xl" />

          <div className="relative flex items-start justify-between gap-4">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-white ring-1 ring-inset ring-white/25 sm:text-[11px]">
                <CalendarRange size={11} className="shrink-0" />
                Roster planning
              </span>
              <h2
                id="roster-form-title"
                className="mt-2 text-xl font-bold tracking-tight sm:text-2xl"
              >
                Create weekly roster
              </h2>
              <p className="mt-1 max-w-lg text-xs font-medium leading-relaxed text-blue-100 sm:text-sm">
                Draft a roster for one complete week window.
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
            <div className="mb-4 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-blue-100 text-blue-600">
                  <CalendarRange size={13} />
                </span>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Select roster dates</h3>
              </div>
              <p className="mt-1.5 text-xs font-medium text-slate-500">
                Choose the first and last date for this weekly roster.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="label font-semibold">Week Start Date *</label>
                <input
                  className="field mt-1.5 text-sm font-medium sm:text-base"
                  type="date"
                  {...form.register("weekStartDate")}
                />
                {form.formState.errors.weekStartDate?.message ? (
                  <p className="mt-1 text-xs font-semibold text-red-600">
                    {form.formState.errors.weekStartDate.message}
                  </p>
                ) : null}
              </div>
              <div>
                <label className="label font-semibold">Week End Date *</label>
                <input
                  className="field mt-1.5 text-sm font-medium sm:text-base"
                  type="date"
                  {...form.register("weekEndDate")}
                />
                {form.formState.errors.weekEndDate?.message ? (
                  <p className="mt-1 text-xs font-semibold text-red-600">
                    {form.formState.errors.weekEndDate.message}
                  </p>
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
              {form.formState.isSubmitting ? "Saving..." : "Create roster"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};