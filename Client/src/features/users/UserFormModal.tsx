import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import { useEffect } from "react";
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
    <div className="fixed inset-0 z-50 overflow-y-auto bg-ink/45 p-4">
      <div className="mx-auto max-w-3xl rounded-md bg-white shadow-panel">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-lg font-bold text-ink">{isEditing ? "Edit user" : "Create user"}</h2>
          <button className="btn-secondary px-2" onClick={onClose} aria-label="Close">
            <X size={17} />
          </button>
        </div>
        <form className="space-y-5 p-5" onSubmit={(event) => void submit(event)}>
          <div className="grid gap-4 md:grid-cols-2">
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
              <label className="label">Employee ID</label>
              <input className="field mt-2" {...form.register("employeeId")} />
            </div>
            <div>
              <label className="label">Phone</label>
              <input className="field mt-2" {...form.register("phone")} />
            </div>
            <div>
              <label className="label">Role</label>
              <select className="field mt-2" {...form.register("role")}>
                {Object.entries(ROLE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <label className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-rail">
              <input type="checkbox" className="h-4 w-4 accent-cargo" {...form.register("isActive")} />
              Active account
            </label>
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
          </div>

          {role === ROLES.TRANSPORT_MANAGER ? (
            <div>
              <p className="label mb-3">Permissions</p>
              <div className="grid gap-2 md:grid-cols-2">
                {Object.values(PERMISSIONS).map((permission) => (
                  <label key={permission} className="rounded-md border border-line p-3 text-sm text-rail">
                    <input
                      type="checkbox"
                      className="mr-2 h-4 w-4 accent-cargo"
                      value={permission}
                      {...form.register("permissions")}
                    />
                    {PERMISSION_LABELS[permission]}
                  </label>
                ))}
              </div>
            </div>
          ) : null}

          <div className="flex justify-end gap-3 border-t border-line pt-5">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button className="btn-primary" type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? "Saving..." : "Save user"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
