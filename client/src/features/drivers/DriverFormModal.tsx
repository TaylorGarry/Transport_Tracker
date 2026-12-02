import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm, type UseFormSetError } from "react-hook-form";
import { z } from "zod";
import { useQuery } from "@tanstack/react-query";
import { ApiClientError } from "../../api/client";
import type { AuthUser } from "../../types/api";
import type { DriverPayload } from "./driversApi";
import { cabsApi } from "../cabs/cabsApi";

const driverFormSchema = z
  .object({
    cabId: z.string().trim().min(1, "Please select a cab."),
    name: z.string().trim().min(2, "Name is required.").max(120),
    email: z.string().trim().email("Valid email is required."),
    phone: z.string().trim().optional().or(z.literal("")),
    password: z.string().optional(),
    confirmPassword: z.string().optional(),
    isActive: z.boolean(),
  })
  .superRefine((value, ctx) => {
    if (!value.password && !value.confirmPassword) return;
    if (!value.password || value.password.length < 8) {
      ctx.addIssue({ code: "custom", message: "Password must be at least 8 characters.", path: ["password"] });
    }
    if (value.password !== value.confirmPassword) {
      ctx.addIssue({ code: "custom", message: "Passwords do not match.", path: ["confirmPassword"] });
    }
  });

type DriverFormValues = z.infer<typeof driverFormSchema>;

interface DriverFormModalProps {
  driver?: AuthUser | null;
  onClose: () => void;
  onSubmit: (payload: DriverPayload & { password?: string; confirmPassword?: string }) => Promise<void>;
}

const mapServerErrors = (
  error: unknown,
  setError: UseFormSetError<DriverFormValues>,
  setServerError: (message: string | null) => void,
) => {
  if (error instanceof ApiClientError) {
    setServerError(error.message);
    return;
  }
  setServerError("Unable to save driver right now.");
};

export const DriverFormModal = ({ driver, onClose, onSubmit }: DriverFormModalProps) => {
  const cabsQuery = useQuery({
    queryKey: ["cabs", { driverForm: true }],
    queryFn: async () => {
      const firstPage = await cabsApi.list({ page: 1, limit: 100 });
      const remainingPages = await Promise.all(
        Array.from({ length: Math.max(0, firstPage.pagination.pages - 1) }, (_, index) =>
          cabsApi.list({ page: index + 2, limit: 100 }),
        ),
      );
      return [firstPage, ...remainingPages].flatMap((page) => page.items);
    },
  });
  const cabs = cabsQuery.data ?? [];
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const isEditing = Boolean(driver);
  const form = useForm<DriverFormValues>({
    resolver: zodResolver(driverFormSchema),
    defaultValues: {
      cabId: "",
      name: "",
      email: "",
      phone: "",
      password: "",
      confirmPassword: "",
      isActive: true,
    },
  });

  useEffect(() => {
    if (driver) {
      form.reset({
        cabId: driver.cabId ?? cabs.find((cab) => cab.cabNumber === driver.vehicleNumber)?.id ?? "",
        name: driver.name,
        email: driver.email,
        phone: driver.phone ?? "",
        password: "",
        confirmPassword: "",
        isActive: driver.isActive,
      });
    } else {
      form.reset({
        cabId: "",
        name: "",
        email: "",
        phone: "",
        password: "",
        confirmPassword: "",
        isActive: true,
      });
    }
    setServerError(null);
  }, [driver, form]);

  const submit = form.handleSubmit(async (values) => {
    setServerError(null);

    if (!isEditing && !values.password) {
      form.setError("password", { message: "Password is required." });
      return;
    }
    if (!isEditing && !values.confirmPassword) {
      form.setError("confirmPassword", { message: "Confirm password is required." });
      return;
    }

    try {
      await onSubmit({
        cabId: values.cabId,
        name: values.name,
        email: values.email,
        phone: values.phone,
        password: values.password || undefined,
        confirmPassword: values.confirmPassword || undefined,
        isActive: values.isActive,
      });
    } catch (error) {
      mapServerErrors(error, form.setError, setServerError);
    }
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/60 p-4 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="driver-form-title"
    >
      <div className="my-4 w-full max-w-3xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/20 sm:my-8">
        {/* Header — gradient banner */}
        <div className="relative overflow-hidden bg-gradient-to-br from-blue-600 to-blue-700 px-5 py-5 text-white sm:px-6 sm:py-6">
          <div className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-16 -left-8 h-32 w-32 rounded-full bg-white/5 blur-2xl" />

          <div className="relative flex items-start justify-between gap-3">
            <div className="min-w-0">
              <span className="inline-flex items-center rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-white ring-1 ring-inset ring-white/25 sm:text-[11px]">
                Transport operations
              </span>
              <h2
                id="driver-form-title"
                className="mt-2 text-xl font-bold tracking-tight sm:text-2xl"
              >
                {isEditing ? "Edit driver" : "Add driver"}
              </h2>
              <p className="mt-1 max-w-lg text-xs font-medium leading-relaxed text-blue-100 sm:text-sm">
                Keep driver accounts available for transport operations.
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
            {/* Section: Vehicle & identity */}
            <div className="md:col-span-2">
              <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-2">
                <span className="h-4 w-1 rounded-full bg-blue-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Vehicle & identity</h3>
              </div>
            </div>

            <div>
              <label className="label font-semibold">Select Cab *</label>
              <select className="field mt-1.5 text-sm font-medium sm:text-base" {...form.register("cabId")} disabled={cabsQuery.isLoading || cabs.length === 0}>
                <option value="">{cabsQuery.isLoading ? "Loading cabs..." : cabs.length ? "Select a cab" : "No cabs available"}</option>
                {cabs.map((cab) => <option key={cab.id} value={cab.id} disabled={!cab.isActive && cab.id !== driver?.cabId}>{cab.cabNumber} · {cab.registrationNumber}{cab.isActive ? "" : " (inactive)"}</option>)}
              </select>
              {form.formState.errors.cabId?.message ? (
                <p className="mt-1 text-xs font-semibold text-red-600">{form.formState.errors.cabId.message}</p>
              ) : null}
            </div>
            <div>
              <label className="label font-semibold">Name *</label>
              <input className="field mt-1.5 text-sm font-medium sm:text-base" {...form.register("name")} />
              {form.formState.errors.name?.message ? (
                <p className="mt-1 text-xs font-semibold text-red-600">{form.formState.errors.name.message}</p>
              ) : null}
            </div>
            <div>
              <label className="label font-semibold">Email *</label>
              <input className="field mt-1.5 text-sm font-medium sm:text-base" {...form.register("email")} />
              {form.formState.errors.email?.message ? (
                <p className="mt-1 text-xs font-semibold text-red-600">{form.formState.errors.email.message}</p>
              ) : null}
            </div>
            <div>
              <label className="label font-semibold">Phone</label>
              <input className="field mt-1.5 text-sm font-medium sm:text-base" {...form.register("phone")} />
            </div>

            {/* Section: Security */}
            <div className="md:col-span-2">
              <div className="mb-3 mt-2 flex items-center gap-2 border-b border-slate-100 pb-2">
                <span className="h-4 w-1 rounded-full bg-amber-500" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Security {isEditing ? <span className="font-medium normal-case tracking-normal text-slate-400">(leave blank to keep current)</span> : null}
                </h3>
              </div>
            </div>

            <div>
              <label className="label font-semibold">Password{isEditing ? " (optional)" : " *"}</label>
              <div className="relative mt-1.5">
                <input
                  className="field pr-10 text-sm font-medium sm:text-base"
                  type={showPassword ? "text" : "password"}
                  {...form.register("password")}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-2 flex items-center px-1 text-slate-400 transition hover:text-blue-600"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              {form.formState.errors.password?.message ? (
                <p className="mt-1 text-xs font-semibold text-red-600">{form.formState.errors.password.message}</p>
              ) : null}
            </div>
            <div>
              <label className="label font-semibold">Confirm password{isEditing ? " (optional)" : " *"}</label>
              <div className="relative mt-1.5">
                <input
                  className="field pr-10 text-sm font-medium sm:text-base"
                  type={showConfirmPassword ? "text" : "password"}
                  {...form.register("confirmPassword")}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-2 flex items-center px-1 text-slate-400 transition hover:text-blue-600"
                  onClick={() => setShowConfirmPassword((visible) => !visible)}
                  aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                >
                  {showConfirmPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              {form.formState.errors.confirmPassword?.message ? (
                <p className="mt-1 text-xs font-semibold text-red-600">{form.formState.errors.confirmPassword.message}</p>
              ) : null}
            </div>

            {/* Active toggle */}
            <div className="md:col-span-2">
              <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50/50">
                <input type="checkbox" className="h-4 w-4 rounded accent-blue-600" {...form.register("isActive")} />
                Active driver
              </label>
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
              {form.formState.isSubmitting ? "Saving..." : "Save driver"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
