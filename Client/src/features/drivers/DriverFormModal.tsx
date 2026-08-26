import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm, type UseFormSetError } from "react-hook-form";
import { z } from "zod";
import { ApiClientError } from "../../api/client";
import type { AuthUser } from "../../types/api";
import type { DriverPayload } from "./driversApi";

const driverFormSchema = z
  .object({
    vehicleNumber: z.string().trim().min(1, "Vehicle number is required."),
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
  const [serverError, setServerError] = useState<string | null>(null);
  const isEditing = Boolean(driver);
  const form = useForm<DriverFormValues>({
    resolver: zodResolver(driverFormSchema),
    defaultValues: {
      vehicleNumber: "",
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
        vehicleNumber: driver.vehicleNumber ?? "",
        name: driver.name,
        email: driver.email,
        phone: driver.phone ?? "",
        password: "",
        confirmPassword: "",
        isActive: driver.isActive,
      });
    } else {
      form.reset({
        vehicleNumber: "",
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
        vehicleNumber: values.vehicleNumber,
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
    <div className="fixed inset-0 z-50 overflow-y-auto bg-ink/45 p-4">
      <div className="mx-auto max-w-3xl rounded-md bg-white shadow-panel">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <h2 className="text-lg font-bold text-ink">{isEditing ? "Edit driver" : "Add driver"}</h2>
            <p className="text-sm text-steel">Keep driver accounts available for transport operations.</p>
          </div>
          <button className="btn-secondary px-2" onClick={onClose} aria-label="Close">
            <X size={17} />
          </button>
        </div>
        <form className="space-y-5 p-5" onSubmit={(event) => void submit(event)}>
          {serverError ? (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{serverError}</div>
          ) : null}
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="label">Vehicle Number *</label>
              <input className="field mt-2" {...form.register("vehicleNumber")} />
              <p className="mt-1 text-xs text-red-600">{form.formState.errors.vehicleNumber?.message}</p>
            </div>
            <div>
              <label className="label">Name</label>
              <input className="field mt-2" {...form.register("name")} />
              <p className="mt-1 text-xs text-red-600">{form.formState.errors.name?.message}</p>
            </div>
            <div>
              <label className="label">Email</label>
              <input className="field mt-2" {...form.register("email")} />
              <p className="mt-1 text-xs text-red-600">{form.formState.errors.email?.message}</p>
            </div>
            <div>
              <label className="label">Phone</label>
              <input className="field mt-2" {...form.register("phone")} />
            </div>
            <div>
              <label className="label">Password{isEditing ? " (optional)" : ""}</label>
              <input className="field mt-2" type="password" {...form.register("password")} />
              <p className="mt-1 text-xs text-red-600">{form.formState.errors.password?.message}</p>
            </div>
            <div>
              <label className="label">Confirm Password{isEditing ? " (optional)" : ""}</label>
              <input className="field mt-2" type="password" {...form.register("confirmPassword")} />
              <p className="mt-1 text-xs text-red-600">{form.formState.errors.confirmPassword?.message}</p>
            </div>
            <label className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-rail">
              <input type="checkbox" className="h-4 w-4 accent-cargo" {...form.register("isActive")} />
              Active driver
            </label>
          </div>
          <div className="flex justify-end gap-3 border-t border-line pt-5">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button className="btn-primary" type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? "Saving..." : "Save driver"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
