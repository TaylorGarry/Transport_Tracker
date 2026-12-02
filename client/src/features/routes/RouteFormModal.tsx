import { zodResolver } from "@hookform/resolvers/zod";
import { Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ApiClientError } from "../../api/client";
import type { TransportRoute } from "../../types/api";
import type { RoutePayload } from "./routesApi";
import { PickupRouteTimeline } from "./PickupRouteTimeline";

const routeFormSchema = z.object({
  routeName: z.string().trim().min(1, "Route name is required."),
  routeCode: z.string().trim().min(1, "Route code is required."),
  pickupLocationsText: z.string().trim().optional(),
  dropLocation: z
    .string()
    .refine(
      (value) =>
        ["Suncity", "Udhyog Vihar"].includes(value),
      "Please select a valid drop location."
    ),
  isActive: z.boolean(),
});

type RouteFormValues = z.infer<typeof routeFormSchema>;

interface RouteFormModalProps {
  route?: TransportRoute | null;
  onClose: () => void;
  onSubmit: (payload: RoutePayload) => Promise<void>;
  onDelete?: (id: string) => Promise<void>; // ← new, optional
}

const stringifyPickupLocations = (pickupLocations: string[]) => pickupLocations.join("\n");

const splitPickupLocations = (value?: string) =>
  value
    ? value
        .split(/\r?\n/)
        .map((location) => location.trim())
        .filter(Boolean)
    : [];

export const RouteFormModal = ({ route, onClose, onSubmit, onDelete }: RouteFormModalProps) => {
  const [serverError, setServerError] = useState<string | null>(null);
  const isEditing = Boolean(route);
  const form = useForm<RouteFormValues>({
    resolver: zodResolver(routeFormSchema),
    defaultValues: {
      routeName: "",
      routeCode: "",
      pickupLocationsText: "",
      dropLocation: "",
      isActive: true,
    },
  });

  const pickupLocationsText = form.watch("pickupLocationsText");
const parsedPickupLocations = pickupLocationsText
  ? pickupLocationsText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
  : [];
  useEffect(() => {
    if (route) {
      form.reset({
        routeName: route.routeName,
        routeCode: route.routeCode,
        pickupLocationsText: stringifyPickupLocations(route.pickupLocations),
        dropLocation: route.dropLocation,
        isActive: route.isActive,
      });
    } else {
      form.reset({
        routeName: "",
        routeCode: "",
        pickupLocationsText: "",
        dropLocation: "",
        isActive: true,
      });
    }
    setServerError(null);
  }, [form, route]);

  // Clear stale server/field errors as soon as the user edits anything.
  useEffect(() => {
    const subscription = form.watch(() => {
      setServerError(null);
      form.clearErrors("routeName");
      form.clearErrors("routeCode");
      form.clearErrors("dropLocation");
    });
    return () => subscription.unsubscribe();
  }, [form]);

  const deleteMutation = useMutation({
    mutationFn: (id: string) => onDelete!(id),
    onSuccess: () => {
      setServerError(null);
      onClose();
    },
    onError: (error) => {
      setServerError(
        error instanceof ApiClientError ? error.message : "Unable to delete route right now."
      );
    },
  });

  const submit = form.handleSubmit(async (values) => {
    setServerError(null);
    try {
      await onSubmit({
        routeName: values.routeName,
        routeCode: values.routeCode,
        pickupLocations: splitPickupLocations(values.pickupLocationsText),
        dropLocation: values.dropLocation,
        isActive: values.isActive,
      });
    } catch (error) {
      setServerError(error instanceof ApiClientError ? error.message : "Unable to save route right now.");
    }
  });

  const handleDelete = () => {
    if (!route || !onDelete) return;
    const confirmed = window.confirm(
      `Delete route ${route.routeCode} — ${route.routeName}? This cannot be undone.`
    );
    if (!confirmed) return;
    deleteMutation.mutate(route.id);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/60 p-4 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="route-form-title"
    >
      <div className="my-4 w-full max-w-3xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/20 sm:my-8">
        {/* Header — gradient banner */}
        <div className="relative overflow-hidden bg-gradient-to-br from-blue-600 to-blue-700 px-5 py-5 text-white sm:px-6 sm:py-6">
          <div className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-16 -left-8 h-32 w-32 rounded-full bg-white/5 blur-2xl" />

          <div className="relative flex items-start justify-between gap-3">
            <div className="min-w-0">
              <span className="inline-flex items-center rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-white ring-1 ring-inset ring-white/25 sm:text-[11px]">
                Routing
              </span>
              <h2
                id="route-form-title"
                className="mt-2 text-xl font-bold tracking-tight sm:text-2xl"
              >
                {isEditing ? "Edit route" : "Add route"}
              </h2>
              <p className="mt-1 max-w-lg text-xs font-medium leading-relaxed text-blue-100 sm:text-sm">
                Keep pickup points flexible for future roster planning.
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
            {/* Section: Route details */}
            <div className="md:col-span-2">
              <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-2">
                <span className="h-4 w-1 rounded-full bg-blue-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Route details</h3>
              </div>
            </div>

            <div>
              <label className="label font-semibold">Route Name *</label>
              <input className="field mt-1.5 text-sm font-medium sm:text-base" {...form.register("routeName")} />
              {form.formState.errors.routeName?.message ? (
                <p className="mt-1 text-xs font-semibold text-red-600">{form.formState.errors.routeName.message}</p>
              ) : null}
            </div>
            <div>
              <label className="label font-semibold">Route Code *</label>
              <input className="field mt-1.5 text-sm font-medium sm:text-base" {...form.register("routeCode")} />
              {form.formState.errors.routeCode?.message ? (
                <p className="mt-1 text-xs font-semibold text-red-600">{form.formState.errors.routeCode.message}</p>
              ) : null}
            </div>

            {/* Section: Locations */}
            <div className="md:col-span-2">
              <div className="mb-3 mt-2 flex items-center gap-2 border-b border-slate-100 pb-2">
                <span className="h-4 w-1 rounded-full bg-emerald-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Locations</h3>
              </div>
            </div>

            <div className="md:col-span-2">
  <label className="label font-semibold">
    Pickup Locations
    <span className="ml-1.5 font-medium normal-case tracking-normal text-slate-400">
      (one per line — first line = starting point)
    </span>
  </label>
  <textarea
    className="field mt-1.5 min-h-[110px] resize-y text-sm font-medium sm:text-base"
    placeholder={"Kotla south X\nkishangarh\nchatarpur\nsultanpur"}
    {...form.register("pickupLocationsText")}
  />

  {/* Live ordered preview */}
  {parsedPickupLocations.length > 0 ? (
    <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:p-4">
      <div className="mb-2 flex items-center justify-between">
        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
          Pickup order preview
        </p>
        <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-700 ring-1 ring-inset ring-blue-200">
          {parsedPickupLocations.length} stop{parsedPickupLocations.length === 1 ? "" : "s"}
        </span>
      </div>
      <PickupRouteTimeline pickupLocations={parsedPickupLocations} variant="full" />
    </div>
  ) : null}
</div>
            <div>
              <label className="label font-semibold">Drop Location *</label>
              <select
                className="field mt-1.5 text-sm font-medium sm:text-base"
                {...form.register("dropLocation")}
              >
                <option value="">Select Drop Location</option>
                <option value="Suncity">Suncity</option>
                <option value="Udhyog Vihar">Udhyog Vihar</option>
              </select>

              {form.formState.errors.dropLocation?.message ? (
                <p className="mt-1 text-xs font-semibold text-red-600">
                  {form.formState.errors.dropLocation.message}
                </p>
              ) : null}
            </div>
            <div className="flex items-end">
              <label className="inline-flex w-full cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50/50">
                <input type="checkbox" className="h-4 w-4 rounded accent-blue-600" {...form.register("isActive")} />
                Active route
              </label>
            </div>
          </div>

          {/* Footer: Delete (left) + Cancel/Save (right) */}
          <div className="flex flex-col-reverse gap-2.5 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:pt-5">
            <div>
              {isEditing && onDelete ? (
                <button
                  type="button"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:border-red-300 hover:bg-red-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500 disabled:opacity-60 sm:w-auto"
                  onClick={handleDelete}
                  disabled={deleteMutation.isPending || form.formState.isSubmitting}
                >
                  <Trash2 size={15} />
                  {deleteMutation.isPending ? "Deleting..." : "Delete route"}
                </button>
              ) : null}
            </div>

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
                {form.formState.isSubmitting ? "Saving..." : "Save route"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};