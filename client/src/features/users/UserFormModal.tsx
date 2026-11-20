import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { PERMISSION_LABELS, PERMISSIONS, ROLE_LABELS, ROLES, type Permission } from "../../constants/access";
import type { AuthUser } from "../../types/api";
import type { UserPayload } from "./usersApi";

const passwordSchema = z
  .string()
  .min(8, "At least 8 characters.")
  .regex(/[A-Z]/, "Include an uppercase letter.")
  .regex(/[a-z]/, "Include a lowercase letter.")
  .regex(/\d/, "Include a number.");

const userFormSchema = z
  .object({
    employeeId: z.string().optional(),
    name: z.string().min(2, "Name is required."),
    email: z.string().email("Valid email is required."),
    phone: z.string().optional(),
    role: z.enum([ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER, ROLES.DRIVER, ROLES.EMPLOYEE]),
    password: z.string().optional(),
    confirmPassword: z.string().optional(),
    isActive: z.boolean(),
    permissions: z.array(z.enum(Object.values(PERMISSIONS) as [Permission, ...Permission[]])),
  })
  .superRefine((value, ctx) => {
    if (!value.password && !value.confirmPassword) return;
    const parsed = passwordSchema.safeParse(value.password);
    if (!parsed.success) {
      parsed.error.issues.forEach((issue) => ctx.addIssue({ ...issue, path: ["password"] }));
    }
    if (value.password !== value.confirmPassword) {
      ctx.addIssue({ code: "custom", message: "Passwords do not match.", path: ["confirmPassword"] });
    }
  });

type UserFormValues = z.infer<typeof userFormSchema>;

interface UserFormModalProps {
  user?: AuthUser | null;
  onClose: () => void;
  onSubmit: (payload: UserPayload & { password?: string; confirmPassword?: string }) => Promise<void>;
}

export const UserFormModal = ({ user, onClose, onSubmit }: UserFormModalProps) => {
  const isEditing = Boolean(user);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const form = useForm<UserFormValues>({
    resolver: zodResolver(userFormSchema),
    defaultValues: {
      employeeId: "",
      name: "",
      email: "",
      phone: "",
      role: ROLES.EMPLOYEE,
      password: "",
      confirmPassword: "",
      isActive: true,
      permissions: [],
    },
  });

  const role = form.watch("role");

  useEffect(() => {
    if (user) {
      form.reset({
        employeeId: user.employeeId ?? "",
        name: user.name,
        email: user.email,
        phone: user.phone ?? "",
        role: user.role,
        password: "",
        confirmPassword: "",
        isActive: user.isActive,
        permissions: user.permissions,
      });
    }
  }, [form, user]);

  const submit = form.handleSubmit(async (values) => {
    if (values.role === ROLES.EMPLOYEE && !values.employeeId?.trim()) {
      form.setError("employeeId", { message: "Employee ID is required for employee accounts." });
      return;
    }
    if (!isEditing && !values.password) {
      form.setError("password", { message: "Password is required." });
      return;
    }
    if (!isEditing && !values.confirmPassword) {
      form.setError("confirmPassword", { message: "Confirm password is required." });
      return;
    }

    await onSubmit({
      employeeId: values.employeeId,
      name: values.name,
      email: values.email,
      phone: values.phone,
      role: values.role,
      password: values.password || undefined,
      confirmPassword: values.confirmPassword || undefined,
      isActive: values.isActive,
      permissions: values.role === ROLES.TRANSPORT_MANAGER ? values.permissions : [],
    });
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/60 p-4 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="user-form-title"
    >
      <div className="my-4 w-full max-w-3xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/20 sm:my-8">
        {/* Header — gradient banner */}
        <div className="relative overflow-hidden bg-gradient-to-br from-blue-600 to-blue-700 px-5 py-5 text-white sm:px-6 sm:py-6">
          <div className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-16 -left-8 h-32 w-32 rounded-full bg-white/5 blur-2xl" />

          <div className="relative flex items-start justify-between gap-3">
            <div className="min-w-0">
              <span className="inline-flex items-center rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-white ring-1 ring-inset ring-white/25 sm:text-[11px]">
                Administration
              </span>
              <h2
                id="user-form-title"
                className="mt-2 text-xl font-bold tracking-tight sm:text-2xl"
              >
                {isEditing ? "Edit user" : "Create user"}
              </h2>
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
          <div className="grid gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 md:grid-cols-2">
            {/* Section: Basic info */}
            <div className="md:col-span-2">
              <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-2">
                <span className="h-4 w-1 rounded-full bg-blue-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Basic information</h3>
              </div>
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
              <label className="label font-semibold">
                Employee ID{role === ROLES.EMPLOYEE ? " *" : ""}
              </label>
              <input className="field mt-1.5 text-sm font-medium sm:text-base" {...form.register("employeeId")} />
              {form.formState.errors.employeeId?.message ? (
                <p className="mt-1 text-xs font-semibold text-red-600">{form.formState.errors.employeeId.message}</p>
              ) : null}
            </div>
            <div>
              <label className="label font-semibold">Phone</label>
              <input className="field mt-1.5 text-sm font-medium sm:text-base" {...form.register("phone")} />
            </div>

            {/* Section: Role & status */}
            <div className="md:col-span-2">
              <div className="mb-3 mt-2 flex items-center gap-2 border-b border-slate-100 pb-2">
                <span className="h-4 w-1 rounded-full bg-emerald-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Role & status</h3>
              </div>
            </div>

            <div>
              <label className="label font-semibold">Role *</label>
              <select className="field mt-1.5 text-sm font-medium sm:text-base" {...form.register("role")}>
                {Object.entries(ROLE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <label className="inline-flex w-full cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50/50">
                <input type="checkbox" className="h-4 w-4 rounded accent-blue-600" {...form.register("isActive")} />
                Active account
              </label>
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
          </div>

          {/* Permissions — only for transport managers */}
          {role === ROLES.TRANSPORT_MANAGER ? (
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-2">
                <span className="h-4 w-1 rounded-full bg-indigo-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Permissions</h3>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2 sm:gap-3">
                {Object.values(PERMISSIONS).map((permission) => (
                  <label
                    key={permission}
                    className="group flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50/50 has-[:checked]:border-blue-400 has-[:checked]:bg-blue-50"
                  >
                    <input
                      type="checkbox"
                      className="h-4 w-4 shrink-0 rounded accent-blue-600"
                      value={permission}
                      {...form.register("permissions")}
                    />
                    <span className="break-words">{PERMISSION_LABELS[permission]}</span>
                  </label>
                ))}
              </div>
            </div>
          ) : null}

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
              {form.formState.isSubmitting ? "Saving..." : "Save user"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};