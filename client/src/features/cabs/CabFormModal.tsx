import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ApiClientError } from "../../api/client";
import type { Cab } from "../../types/api";
import type { CabPayload } from "./cabsApi";
import { useMutation } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";

const normalizeVehicleNumber = (value: string) =>
  value.replace(/\s+/g, "").toUpperCase();

const cabFormSchema = z.object({
  cabNumber: z
    .string()
    .transform(normalizeVehicleNumber)
    .pipe(z.string().min(1, "Cab number is required.")),

  registrationNumber: z
    .string()
    .transform(normalizeVehicleNumber)
    .pipe(z.string().min(1, "Registration number is required.")),

  capacity: z.number().int().positive("Capacity must be at least 1."),
  isActive: z.boolean(),
});

type CabFormValues = z.infer<typeof cabFormSchema>;

interface CabFormModalProps {
  cab?: Cab | null;
  onClose: () => void;
  onSubmit: (payload: CabPayload) => Promise<void>;
  onDelete?: (id: string) => Promise<void>; // ← new, optional
}

export const CabFormModal = ({ cab, onClose, onSubmit, onDelete }: CabFormModalProps) => {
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

  const deleteMutation = useMutation({
  mutationFn: async (id: string) => {
    if (!onDelete) {
      throw new Error("Delete functionality is unavailable.");
    }
    await onDelete(id);
  },
  onSuccess: () => {
    setServerError(null);
    onClose();
  },
  onError: (error) => {
    setServerError(
      error instanceof ApiClientError
        ? error.message
        : error instanceof Error
          ? error.message
          : "Unable to delete cab right now."
    );
  },
});

const handleDelete = () => {
  if (!cab || !onDelete || deleteMutation.isPending) return;

  const confirmed = window.confirm(
    `Are you sure you want to delete cab ${cab.cabNumber}? This action cannot be undone.`
  );

  if (confirmed) {
    setServerError(null);
    deleteMutation.mutate(cab.id);
  }
};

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

  // Clear stale server error (e.g. "Cab number already exists")
// as soon as the user edits any field.
useEffect(() => {
  const subscription = form.watch(() => {
    setServerError(null);
    form.clearErrors("cabNumber");
    form.clearErrors("registrationNumber");
  });

  return () => subscription.unsubscribe();
}, [form]);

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
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/60 p-4 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cab-form-title"
    >
      <div className="my-4 w-full max-w-3xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/20 sm:my-8">
        {/* Header — gradient banner */}
        <div className="relative overflow-hidden bg-gradient-to-br from-blue-600 to-blue-700 px-5 py-5 text-white sm:px-6 sm:py-6">
          <div className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-16 -left-8 h-32 w-32 rounded-full bg-white/5 blur-2xl" />

          <div className="relative flex items-start justify-between gap-3">
            <div className="min-w-0">
              <span className="inline-flex items-center rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-white ring-1 ring-inset ring-white/25 sm:text-[11px]">
                Fleet
              </span>
              <h2
                id="cab-form-title"
                className="mt-2 text-xl font-bold tracking-tight sm:text-2xl"
              >
                {isEditing ? "Edit cab" : "Add cab"}
              </h2>
              <p className="mt-1 max-w-lg text-xs font-medium leading-relaxed text-blue-100 sm:text-sm">
                Manage cab records and capacity settings.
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
            {/* Section: Cab details */}
            <div className="md:col-span-2">
              <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-2">
                <span className="h-4 w-1 rounded-full bg-blue-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Cab details</h3>
              </div>
            </div>

            <div>
              <label className="label font-semibold">Cab Number *</label>
              <input className="field mt-1.5 text-sm font-medium sm:text-base" {...form.register("cabNumber")} />
              {form.formState.errors.cabNumber?.message ? (
                <p className="mt-1 text-xs font-semibold text-red-600">{form.formState.errors.cabNumber.message}</p>
              ) : null}
            </div>
            <div>
              <label className="label font-semibold">Registration Number *</label>
              <input className="field mt-1.5 text-sm font-medium sm:text-base" {...form.register("registrationNumber")} />
              {form.formState.errors.registrationNumber?.message ? (
                <p className="mt-1 text-xs font-semibold text-red-600">{form.formState.errors.registrationNumber.message}</p>
              ) : null}
            </div>
            <div>
              <label className="label font-semibold">Capacity *</label>
              <input
                className="field mt-1.5 text-sm font-medium sm:text-base"
                type="number"
                min={1}
                {...form.register("capacity", { valueAsNumber: true })}
              />
              {form.formState.errors.capacity?.message ? (
                <p className="mt-1 text-xs font-semibold text-red-600">{form.formState.errors.capacity.message}</p>
              ) : null}
            </div>
            <div className="flex items-end">
              <label className="inline-flex w-full cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50/50">
                <input type="checkbox" className="h-4 w-4 rounded accent-blue-600" {...form.register("isActive")} />
                Active cab
              </label>
            </div>
          </div>

          {/* Footer buttons */}
          <div className="flex flex-col-reverse gap-2.5 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:pt-5">
  {/* Delete — left side, only when editing */}
  <div>
    {isEditing && onDelete ? (
      <button
        type="button"
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:border-red-300 hover:bg-red-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500 disabled:opacity-60 sm:w-auto"
        onClick={handleDelete}
        disabled={deleteMutation.isPending || form.formState.isSubmitting}
      >
        <Trash2 size={15} />
        {deleteMutation.isPending ? "Deleting..." : "Delete cab"}
      </button>
    ) : null}
  </div>

  {/* Cancel + Save — right side */}
  <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:gap-3">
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
      disabled={form.formState.isSubmitting || deleteMutation.isPending}
    >
      {form.formState.isSubmitting ? "Saving..." : "Save cab"}
    </button>
  </div>
</div>
        </form>
      </div>
    </div>
  );
};