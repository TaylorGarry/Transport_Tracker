// import { zodResolver } from "@hookform/resolvers/zod";
// import { X } from "lucide-react";
// import { useEffect, useState } from "react";
// import { useForm } from "react-hook-form";
// import { z } from "zod";
// import { ApiClientError } from "../../api/client";
// import type { TransportRoute } from "../../types/api";
// import type { RoutePayload } from "./routesApi";

// const routeFormSchema = z.object({
//   routeName: z.string().trim().min(1, "Route name is required."),
//   routeCode: z.string().trim().min(1, "Route code is required."),
//   pickupLocationsText: z.string().trim().optional(),
//   dropLocation: z.string().trim().min(1, "Drop location is required."),
//   isActive: z.boolean(),
// });

// type RouteFormValues = z.infer<typeof routeFormSchema>;

// interface RouteFormModalProps {
//   route?: TransportRoute | null;
//   onClose: () => void;
//   onSubmit: (payload: RoutePayload) => Promise<void>;
// }

// const stringifyPickupLocations = (pickupLocations: string[]) => pickupLocations.join("\n");

// const splitPickupLocations = (value?: string) =>
//   value
//     ? value
//         .split(/[\n,]/)
//         .map((location) => location.trim())
//         .filter(Boolean)
//     : [];

// export const RouteFormModal = ({ route, onClose, onSubmit }: RouteFormModalProps) => {
//   const [serverError, setServerError] = useState<string | null>(null);
//   const isEditing = Boolean(route);
//   const form = useForm<RouteFormValues>({
//     resolver: zodResolver(routeFormSchema),
//     defaultValues: {
//       routeName: "",
//       routeCode: "",
//       pickupLocationsText: "",
//       dropLocation: "",
//       isActive: true,
//     },
//   });

//   useEffect(() => {
//     if (route) {
//       form.reset({
//         routeName: route.routeName,
//         routeCode: route.routeCode,
//         pickupLocationsText: stringifyPickupLocations(route.pickupLocations),
//         dropLocation: route.dropLocation,
//         isActive: route.isActive,
//       });
//     } else {
//       form.reset({
//         routeName: "",
//         routeCode: "",
//         pickupLocationsText: "",
//         dropLocation: "",
//         isActive: true,
//       });
//     }
//     setServerError(null);
//   }, [form, route]);

//   const submit = form.handleSubmit(async (values) => {
//     setServerError(null);
//     try {
//       await onSubmit({
//         routeName: values.routeName,
//         routeCode: values.routeCode,
//         pickupLocations: splitPickupLocations(values.pickupLocationsText),
//         dropLocation: values.dropLocation,
//         isActive: values.isActive,
//       });
//     } catch (error) {
//       setServerError(error instanceof ApiClientError ? error.message : "Unable to save route right now.");
//     }
//   });

//   return (
//     <div className="fixed inset-0 z-50 overflow-y-auto bg-ink/55 p-4 sm:p-6">
//       <div className="mx-auto max-w-3xl overflow-hidden rounded-xl bg-white shadow-panel">
//         <div className="flex items-center justify-between bg-cargo px-5 py-5 text-white sm:px-6">
//           <div>
//             <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/70">Routing</p>
//             <h2 className="mt-1 text-xl font-bold">{isEditing ? "Edit route" : "Add route"}</h2>
//             <p className="mt-1 text-sm text-white/80">Keep pickup points flexible for future roster planning.</p>
//           </div>
//           <button className="rounded-md border border-white/40 bg-white/10 p-2 text-white transition hover:bg-white/20" onClick={onClose} aria-label="Close">
//             <X size={17} />
//           </button>
//         </div>
//         <form className="space-y-5 bg-mist p-5 sm:p-6" onSubmit={(event) => void submit(event)}>
//           {serverError ? <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{serverError}</div> : null}
//           <div className="grid gap-4 rounded-xl border border-cargo/15 bg-white p-4 md:grid-cols-2">
//             <div>
//               <label className="label">Route Name *</label>
//               <input className="field mt-2 border-cargo/20 bg-mist focus:border-cargo" {...form.register("routeName")} />
//               <p className="mt-1 text-xs text-red-600">{form.formState.errors.routeName?.message}</p>
//             </div>
//             <div>
//               <label className="label">Route Code *</label>
//               <input className="field mt-2 border-cargo/20 bg-mist focus:border-cargo" {...form.register("routeCode")} />
//               <p className="mt-1 text-xs text-red-600">{form.formState.errors.routeCode?.message}</p>
//             </div>
//             <div className="md:col-span-2">
//               <label className="label">Pickup Locations</label>
//               <textarea
//                 className="field mt-2 min-h-[110px] border-cargo/20 bg-mist focus:border-cargo"
//                 placeholder="Enter one pickup location per line or comma-separated"
//                 {...form.register("pickupLocationsText")}
//               />
//             </div>
//             <div>
//               <label className="label">Drop Location *</label>
//               <input className="field mt-2 border-cargo/20 bg-mist focus:border-cargo" {...form.register("dropLocation")} />
//               <p className="mt-1 text-xs text-red-600">{form.formState.errors.dropLocation?.message}</p>
//             </div>
//             <label className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-rail">
//               <input type="checkbox" className="h-4 w-4 accent-cargo" {...form.register("isActive")} />
//               Active route
//             </label>
//           </div>
//           <div className="flex justify-end gap-3 border-t border-cargo/15 pt-5">
//             <button type="button" className="btn-secondary" onClick={onClose}>
//               Cancel
//             </button>
//             <button className="btn-primary" type="submit" disabled={form.formState.isSubmitting}>
//               {form.formState.isSubmitting ? "Saving..." : "Save route"}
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
    <div className="fixed inset-0 z-50 overflow-y-auto bg-blue-950/55 p-4 sm:p-6">
      <div className="mx-auto max-w-3xl overflow-hidden rounded-xl border border-blue-300 bg-white shadow-panel">
        <div className="flex items-center justify-between bg-blue-300 px-5 py-5 text-blue-950 sm:px-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-800">Routing</p>
            <h2 className="mt-1 text-xl font-bold">{isEditing ? "Edit route" : "Add route"}</h2>
            <p className="mt-1 text-sm font-bold text-blue-900">Keep pickup points flexible for future roster planning.</p>
          </div>
          <button className="rounded-md border border-blue-700/40 bg-blue-700/10 p-2 text-blue-950 transition hover:bg-blue-700/20" onClick={onClose} aria-label="Close">
            <X size={17} />
          </button>
        </div>
        <form className="space-y-5 bg-blue-50 p-5 sm:p-6" onSubmit={(event) => void submit(event)}>
          {serverError ? <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm font-bold text-red-700">{serverError}</div> : null}
          <div className="grid gap-4 rounded-xl border border-blue-300 bg-white p-4 md:grid-cols-2">
            <div>
              <label className="label font-bold">Route Name *</label>
              <input className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" {...form.register("routeName")} />
              <p className="mt-1 text-xs font-bold text-red-600">{form.formState.errors.routeName?.message}</p>
            </div>
            <div>
              <label className="label font-bold">Route Code *</label>
              <input className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" {...form.register("routeCode")} />
              <p className="mt-1 text-xs font-bold text-red-600">{form.formState.errors.routeCode?.message}</p>
            </div>
            <div className="md:col-span-2">
              <label className="label font-bold">Pickup Locations</label>
              <textarea
                className="field mt-2 min-h-[110px] border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold"
                placeholder="Enter one pickup location per line or comma-separated"
                {...form.register("pickupLocationsText")}
              />
            </div>
            <div>
              <label className="label font-bold">Drop Location *</label>
              <input className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" {...form.register("dropLocation")} />
              <p className="mt-1 text-xs font-bold text-red-600">{form.formState.errors.dropLocation?.message}</p>
            </div>
            <label className="mt-8 inline-flex items-center gap-2 text-base font-bold text-rail">
              <input type="checkbox" className="h-4 w-4 accent-blue-700" {...form.register("isActive")} />
              Active route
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
              {form.formState.isSubmitting ? "Saving..." : "Save route"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};