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
    <div className="fixed inset-0 z-50 overflow-y-auto bg-ink/45 p-4">
      <div className="mx-auto max-w-3xl rounded-md bg-white shadow-panel">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <h2 className="text-lg font-bold text-ink">{isEditing ? "Edit shift" : "Add shift"}</h2>
            <p className="text-sm text-steel">Create overnight and daytime shift windows explicitly.</p>
          </div>
          <button className="btn-secondary px-2" onClick={onClose} aria-label="Close">
            <X size={17} />
          </button>
        </div>
        <form className="space-y-5 p-5" onSubmit={(event) => void submit(event)}>
          {serverError ? <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{serverError}</div> : null}
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="label">Shift Name *</label>
              <input className="field mt-2" {...form.register("shiftName")} />
            </div>
            <div>
              <label className="label">Shift Code *</label>
              <input className="field mt-2" {...form.register("shiftCode")} />
            </div>
            <div>
              <label className="label">Start Time *</label>
              <input className="field mt-2" type="time" {...form.register("startTime")} />
            </div>
            <div>
              <label className="label">End Time *</label>
              <input className="field mt-2" type="time" {...form.register("endTime")} />
            </div>
            <label className="inline-flex items-center gap-2 text-sm font-medium text-rail">
              <input type="checkbox" className="h-4 w-4 accent-cargo" {...form.register("isOvernight")} />
              Overnight shift
            </label>
            <label className="inline-flex items-center gap-2 text-sm font-medium text-rail">
              <input type="checkbox" className="h-4 w-4 accent-cargo" {...form.register("isActive")} />
              Active shift
            </label>
          </div>
          <div className="flex justify-end gap-3 border-t border-line pt-5">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button className="btn-primary" type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? "Saving..." : "Save shift"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
