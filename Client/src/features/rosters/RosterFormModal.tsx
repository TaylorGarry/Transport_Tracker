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
    <div className="fixed inset-0 z-50 overflow-y-auto bg-ink/45 p-4">
      <div className="mx-auto max-w-3xl rounded-md bg-white shadow-panel">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <h2 className="text-lg font-bold text-ink">Create weekly roster</h2>
            <p className="text-sm text-steel">Draft roster for a single week window.</p>
          </div>
          <button className="btn-secondary px-2" onClick={onClose} aria-label="Close">
            <X size={17} />
          </button>
        </div>
        <form className="space-y-5 p-5" onSubmit={(event) => void submit(event)}>
          {serverError ? <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{serverError}</div> : null}
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="label">Week Start Date *</label>
              <input className="field mt-2" type="date" {...form.register("weekStartDate")} />
            </div>
            <div>
              <label className="label">Week End Date *</label>
              <input className="field mt-2" type="date" {...form.register("weekEndDate")} />
            </div>
          </div>
          <div className="flex justify-end gap-3 border-t border-line pt-5">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button className="btn-primary" type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? "Saving..." : "Create roster"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
