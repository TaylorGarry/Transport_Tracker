import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ApiClientError } from "../../api/client";
import type { TransportRoute } from "../../types/api";
import type { RoutePayload } from "./routesApi";

const routeFormSchema = z.object({
  routeName: z.string().trim().min(1, "Route name is required."),
  routeCode: z.string().trim().min(1, "Route code is required."),
  pickupLocationsText: z.string().trim().optional(),
  dropLocation: z.string().trim().min(1, "Drop location is required."),
  isActive: z.boolean(),
});

type RouteFormValues = z.infer<typeof routeFormSchema>;

interface RouteFormModalProps {
  route?: TransportRoute | null;
  onClose: () => void;
  onSubmit: (payload: RoutePayload) => Promise<void>;
}

const stringifyPickupLocations = (pickupLocations: string[]) => pickupLocations.join("\n");

const splitPickupLocations = (value?: string) =>
  value
    ? value
        .split(/[\n,]/)
        .map((location) => location.trim())
        .filter(Boolean)
    : [];

export const RouteFormModal = ({ route, onClose, onSubmit }: RouteFormModalProps) => {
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

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-ink/45 p-4">
      <div className="mx-auto max-w-3xl rounded-md bg-white shadow-panel">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <h2 className="text-lg font-bold text-ink">{isEditing ? "Edit route" : "Add route"}</h2>
            <p className="text-sm text-steel">Keep pickup points flexible for future roster planning.</p>
          </div>
          <button className="btn-secondary px-2" onClick={onClose} aria-label="Close">
            <X size={17} />
          </button>
        </div>
        <form className="space-y-5 p-5" onSubmit={(event) => void submit(event)}>
          {serverError ? <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{serverError}</div> : null}
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="label">Route Name *</label>
              <input className="field mt-2" {...form.register("routeName")} />
              <p className="mt-1 text-xs text-red-600">{form.formState.errors.routeName?.message}</p>
            </div>
            <div>
              <label className="label">Route Code *</label>
              <input className="field mt-2" {...form.register("routeCode")} />
              <p className="mt-1 text-xs text-red-600">{form.formState.errors.routeCode?.message}</p>
            </div>
            <div className="md:col-span-2">
              <label className="label">Pickup Locations</label>
              <textarea
                className="field mt-2 min-h-[110px]"
                placeholder="Enter one pickup location per line or comma-separated"
                {...form.register("pickupLocationsText")}
              />
            </div>
            <div>
              <label className="label">Drop Location *</label>
              <input className="field mt-2" {...form.register("dropLocation")} />
              <p className="mt-1 text-xs text-red-600">{form.formState.errors.dropLocation?.message}</p>
            </div>
            <label className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-rail">
              <input type="checkbox" className="h-4 w-4 accent-cargo" {...form.register("isActive")} />
              Active route
            </label>
          </div>
          <div className="flex justify-end gap-3 border-t border-line pt-5">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button className="btn-primary" type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? "Saving..." : "Save route"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
