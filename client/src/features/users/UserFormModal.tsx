

// import { zodResolver } from "@hookform/resolvers/zod";
// import { X } from "lucide-react";
// import { useEffect } from "react";
// import { useForm } from "react-hook-form";
// import { z } from "zod";
// import { PERMISSION_LABELS, PERMISSIONS, ROLE_LABELS, ROLES, type Permission } from "../../constants/access";
// import type { AuthUser } from "../../types/api";
// import type { UserPayload } from "./usersApi";

// const passwordSchema = z
//   .string()
//   .min(8, "At least 8 characters.")
//   .regex(/[A-Z]/, "Include an uppercase letter.")
//   .regex(/[a-z]/, "Include a lowercase letter.")
//   .regex(/\d/, "Include a number.");

// const userFormSchema = z
//   .object({
//     employeeId: z.string().optional(),
//     name: z.string().min(2, "Name is required."),
//     email: z.string().email("Valid email is required."),
//     phone: z.string().optional(),
//     role: z.enum([ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER, ROLES.DRIVER, ROLES.EMPLOYEE]),
//     password: z.string().optional(),
//     confirmPassword: z.string().optional(),
//     isActive: z.boolean(),
//     permissions: z.array(z.enum(Object.values(PERMISSIONS) as [Permission, ...Permission[]])),
//   })
//   .superRefine((value, ctx) => {
//     if (!value.password && !value.confirmPassword) return;
//     const parsed = passwordSchema.safeParse(value.password);
//     if (!parsed.success) {
//       parsed.error.issues.forEach((issue) => ctx.addIssue({ ...issue, path: ["password"] }));
//     }
//     if (value.password !== value.confirmPassword) {
//       ctx.addIssue({ code: "custom", message: "Passwords do not match.", path: ["confirmPassword"] });
//     }
//   });

// type UserFormValues = z.infer<typeof userFormSchema>;

// interface UserFormModalProps {
//   user?: AuthUser | null;
//   onClose: () => void;
//   onSubmit: (payload: UserPayload & { password?: string; confirmPassword?: string }) => Promise<void>;
// }

// export const UserFormModal = ({ user, onClose, onSubmit }: UserFormModalProps) => {
//   const isEditing = Boolean(user);
//   const form = useForm<UserFormValues>({
//     resolver: zodResolver(userFormSchema),
//     defaultValues: {
//       employeeId: "",
//       name: "",
//       email: "",
//       phone: "",
//       role: ROLES.EMPLOYEE,
//       password: "",
//       confirmPassword: "",
//       isActive: true,
//       permissions: [],
//     },
//   });

//   const role = form.watch("role");

//   useEffect(() => {
//     if (user) {
//       form.reset({
//         employeeId: user.employeeId ?? "",
//         name: user.name,
//         email: user.email,
//         phone: user.phone ?? "",
//         role: user.role,
//         password: "",
//         confirmPassword: "",
//         isActive: user.isActive,
//         permissions: user.permissions,
//       });
//     }
//   }, [form, user]);

//   const submit = form.handleSubmit(async (values) => {
//     if (values.role === ROLES.EMPLOYEE && !values.employeeId?.trim()) {
//       form.setError("employeeId", { message: "Employee ID is required for employee accounts." });
//       return;
//     }
//     if (!isEditing && !values.password) {
//       form.setError("password", { message: "Password is required." });
//       return;
//     }
//     if (!isEditing && !values.confirmPassword) {
//       form.setError("confirmPassword", { message: "Confirm password is required." });
//       return;
//     }

//     await onSubmit({
//       employeeId: values.employeeId,
//       name: values.name,
//       email: values.email,
//       phone: values.phone,
//       role: values.role,
//       password: values.password || undefined,
//       confirmPassword: values.confirmPassword || undefined,
//       isActive: values.isActive,
//       permissions: values.role === ROLES.TRANSPORT_MANAGER ? values.permissions : [],
//     });
//   });

//   return (
//     <div className="fixed inset-0 z-50 overflow-y-auto bg-blue-950/55 p-4 sm:p-6">
//       <div className="mx-auto max-w-3xl overflow-hidden rounded-xl border border-blue-300 bg-white shadow-panel">
//         <div className="flex items-center justify-between bg-blue-300 px-5 py-5 text-blue-950 sm:px-6">
//           <div>
//             <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-800">Administration</p>
//             <h2 className="mt-1 text-xl font-bold">{isEditing ? "Edit user" : "Create user"}</h2>
//           </div>
//           <button className="rounded-md border border-blue-700/40 bg-blue-700/10 p-2 text-blue-950 transition hover:bg-blue-700/20" onClick={onClose} aria-label="Close">
//             <X size={17} />
//           </button>
//         </div>
//         <form className="space-y-5 bg-blue-50 p-5 sm:p-6" onSubmit={(event) => void submit(event)}>
//           <div className="grid gap-4 rounded-xl border border-blue-300 bg-white p-4 md:grid-cols-2">
//             <div>
//               <label className="label font-bold">Name</label>
//               <input className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" {...form.register("name")} />
//               <p className="mt-1 text-xs font-bold text-red-600">{form.formState.errors.name?.message}</p>
//             </div>
//             <div>
//               <label className="label font-bold">Email</label>
//               <input className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" {...form.register("email")} />
//               <p className="mt-1 text-xs font-bold text-red-600">{form.formState.errors.email?.message}</p>
//             </div>
//             <div>
//               <label className="label font-bold">Employee ID{role === ROLES.EMPLOYEE ? " *" : ""}</label>
//               <input className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" {...form.register("employeeId")} />
//               <p className="mt-1 text-xs font-bold text-red-600">{form.formState.errors.employeeId?.message}</p>
//             </div>
//             <div>
//               <label className="label font-bold">Phone</label>
//               <input className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" {...form.register("phone")} />
//             </div>
//             <div>
//               <label className="label font-bold">Role</label>
//               <select className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" {...form.register("role")}>
//                 {Object.entries(ROLE_LABELS).map(([value, label]) => (
//                   <option key={value} value={value}>
//                     {label}
//                   </option>
//                 ))}
//               </select>
//             </div>
//             <label className="mt-8 inline-flex items-center gap-2 text-base font-bold text-rail">
//               <input type="checkbox" className="h-4 w-4 accent-blue-700" {...form.register("isActive")} />
//               Active account
//             </label>
//             <div>
//               <label className="label font-bold">Password{isEditing ? " (optional)" : ""}</label>
//               <input className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" type="password" {...form.register("password")} />
//               <p className="mt-1 text-xs font-bold text-red-600">{form.formState.errors.password?.message}</p>
//             </div>
//             <div>
//               <label className="label font-bold">Confirm Password{isEditing ? " (optional)" : ""}</label>
//               <input className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" type="password" {...form.register("confirmPassword")} />
//               <p className="mt-1 text-xs font-bold text-red-600">{form.formState.errors.confirmPassword?.message}</p>
//             </div>
//           </div>

//           {role === ROLES.TRANSPORT_MANAGER ? (
//             <div className="rounded-xl border border-blue-300 bg-white p-4">
//               <p className="label mb-3 font-bold">Permissions</p>
//               <div className="grid gap-2 md:grid-cols-2">
//                 {Object.values(PERMISSIONS).map((permission) => (
//                   <label key={permission} className="rounded-lg border border-blue-300 bg-blue-50 p-3 text-base font-bold text-rail transition hover:border-blue-400">
//                     <input
//                       type="checkbox"
//                       className="mr-2 h-4 w-4 accent-blue-700"
//                       value={permission}
//                       {...form.register("permissions")}
//                     />
//                     {PERMISSION_LABELS[permission]}
//                   </label>
//                 ))}
//               </div>
//             </div>
//           ) : null}

//           <div className="flex justify-end gap-3 border-t border-blue-300 pt-5">
//             <button type="button" className="btn-secondary font-bold" onClick={onClose}>
//               Cancel
//             </button>
//             <button
//               className="inline-flex items-center justify-center gap-2 rounded-md bg-blue-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800 disabled:opacity-70"
//               type="submit"
//               disabled={form.formState.isSubmitting}
//             >
//               {form.formState.isSubmitting ? "Saving..." : "Save user"}
//             </button>
//           </div>
//         </form>
//       </div>
//     </div>
//   );
// };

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
    <div className="fixed inset-0 z-50 overflow-y-auto bg-blue-950/55 p-4 sm:p-6">
      <div className="mx-auto max-w-3xl overflow-hidden rounded-xl border border-blue-300 bg-white shadow-panel">
        <div className="flex items-center justify-between bg-blue-300 px-5 py-5 text-blue-950 sm:px-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-800">Administration</p>
            <h2 className="mt-1 text-xl font-bold">{isEditing ? "Edit user" : "Create user"}</h2>
          </div>
          <button className="rounded-md border border-blue-700/40 bg-blue-700/10 p-2 text-blue-950 transition hover:bg-blue-700/20" onClick={onClose} aria-label="Close">
            <X size={17} />
          </button>
        </div>
        <form className="space-y-5 bg-blue-50 p-5 sm:p-6" onSubmit={(event) => void submit(event)}>
          <div className="grid gap-4 rounded-xl border border-blue-300 bg-white p-4 md:grid-cols-2">
            <div>
              <label className="label font-bold">Name</label>
              <input className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" {...form.register("name")} />
              <p className="mt-1 text-xs font-bold text-red-600">{form.formState.errors.name?.message}</p>
            </div>
            <div>
              <label className="label font-bold">Email</label>
              <input className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" {...form.register("email")} />
              <p className="mt-1 text-xs font-bold text-red-600">{form.formState.errors.email?.message}</p>
            </div>
            <div>
              <label className="label font-bold">Employee ID{role === ROLES.EMPLOYEE ? " *" : ""}</label>
              <input className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" {...form.register("employeeId")} />
              <p className="mt-1 text-xs font-bold text-red-600">{form.formState.errors.employeeId?.message}</p>
            </div>
            <div>
              <label className="label font-bold">Phone</label>
                       <input className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" {...form.register("phone")} />
            </div>
            <div>
              <label className="label font-bold">Role</label>
              <select className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" {...form.register("role")}>
                {Object.entries(ROLE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <label className="mt-8 inline-flex items-center gap-2 text-base font-bold text-rail">
              <input type="checkbox" className="h-4 w-4 accent-blue-700" {...form.register("isActive")} />
              Active account
            </label>
            <div>
              <label className="label font-bold">Password{isEditing ? " (optional)" : ""}</label>
              <div className="relative mt-2">
                <input className="field border-blue-400 bg-blue-50 pr-10 focus:border-blue-600 text-base font-bold" type={showPassword ? "text" : "password"} {...form.register("password")} />
                <button type="button" className="absolute inset-y-0 right-2 flex items-center px-1 text-steel hover:text-blue-700" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"}>
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              <p className="mt-1 text-xs font-bold text-red-600">{form.formState.errors.password?.message}</p>
            </div>
            <div>
              <label className="label font-bold">Confirm Password{isEditing ? " (optional)" : ""}</label>
              <div className="relative mt-2">
                <input className="field border-blue-400 bg-blue-50 pr-10 focus:border-blue-600 text-base font-bold" type={showConfirmPassword ? "text" : "password"} {...form.register("confirmPassword")} />
                <button type="button" className="absolute inset-y-0 right-2 flex items-center px-1 text-steel hover:text-blue-700" onClick={() => setShowConfirmPassword((visible) => !visible)} aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}>
                  {showConfirmPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              <p className="mt-1 text-xs font-bold text-red-600">{form.formState.errors.confirmPassword?.message}</p>
            </div>
          </div>

          {role === ROLES.TRANSPORT_MANAGER ? (
            <div className="rounded-xl border border-blue-300 bg-white p-4">
              <p className="label mb-3 font-bold">Permissions</p>
              <div className="grid gap-2 md:grid-cols-2">
                {Object.values(PERMISSIONS).map((permission) => (
                  <label key={permission} className="rounded-lg border border-blue-300 bg-blue-50 p-3 text-base font-bold text-rail transition hover:border-blue-400">
                    <input
                      type="checkbox"
                      className="mr-2 h-4 w-4 accent-blue-700"
                      value={permission}
                      {...form.register("permissions")}
                    />
                    {PERMISSION_LABELS[permission]}
                  </label>
                ))}
              </div>
            </div>
          ) : null}

          <div className="flex justify-end gap-3 border-t border-blue-300 pt-5">
            <button type="button" className="btn-secondary font-bold" onClick={onClose}>
              Cancel
            </button>
            <button
             className="inline-flex items-center justify-center gap-2 rounded-md bg-blue-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800 disabled:opacity-70"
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
