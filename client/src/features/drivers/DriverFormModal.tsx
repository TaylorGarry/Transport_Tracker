// import { zodResolver } from "@hookform/resolvers/zod";
// import { X } from "lucide-react";
// import { useEffect, useState } from "react";
// import { useForm, type UseFormSetError } from "react-hook-form";
// import { z } from "zod";
// import { ApiClientError } from "../../api/client";
// import type { AuthUser } from "../../types/api";
// import type { DriverPayload } from "./driversApi";

// const driverFormSchema = z
//   .object({
//     vehicleNumber: z.string().trim().min(1, "Vehicle number is required."),
//     name: z.string().trim().min(2, "Name is required.").max(120),
//     email: z.string().trim().email("Valid email is required."),
//     phone: z.string().trim().optional().or(z.literal("")),
//     password: z.string().optional(),
//     confirmPassword: z.string().optional(),
//     isActive: z.boolean(),
//   })
//   .superRefine((value, ctx) => {
//     if (!value.password && !value.confirmPassword) return;
//     if (!value.password || value.password.length < 8) {
//       ctx.addIssue({ code: "custom", message: "Password must be at least 8 characters.", path: ["password"] });
//     }
//     if (value.password !== value.confirmPassword) {
//       ctx.addIssue({ code: "custom", message: "Passwords do not match.", path: ["confirmPassword"] });
//     }
//   });

// type DriverFormValues = z.infer<typeof driverFormSchema>;

// interface DriverFormModalProps {
//   driver?: AuthUser | null;
//   onClose: () => void;
//   onSubmit: (payload: DriverPayload & { password?: string; confirmPassword?: string }) => Promise<void>;
// }

// const mapServerErrors = (
//   error: unknown,
//   setError: UseFormSetError<DriverFormValues>,
//   setServerError: (message: string | null) => void,
// ) => {
//   if (error instanceof ApiClientError) {
//     setServerError(error.message);
//     return;
//   }
//   setServerError("Unable to save driver right now.");
// };

// export const DriverFormModal = ({ driver, onClose, onSubmit }: DriverFormModalProps) => {
//   const [serverError, setServerError] = useState<string | null>(null);
//   const isEditing = Boolean(driver);
//   const form = useForm<DriverFormValues>({
//     resolver: zodResolver(driverFormSchema),
//     defaultValues: {
//       vehicleNumber: "",
//       name: "",
//       email: "",
//       phone: "",
//       password: "",
//       confirmPassword: "",
//       isActive: true,
//     },
//   });

//   useEffect(() => {
//     if (driver) {
//       form.reset({
//         vehicleNumber: driver.vehicleNumber ?? "",
//         name: driver.name,
//         email: driver.email,
//         phone: driver.phone ?? "",
//         password: "",
//         confirmPassword: "",
//         isActive: driver.isActive,
//       });
//     } else {
//       form.reset({
//         vehicleNumber: "",
//         name: "",
//         email: "",
//         phone: "",
//         password: "",
//         confirmPassword: "",
//         isActive: true,
//       });
//     }
//     setServerError(null);
//   }, [driver, form]);

//   const submit = form.handleSubmit(async (values) => {
//     setServerError(null);

//     if (!isEditing && !values.password) {
//       form.setError("password", { message: "Password is required." });
//       return;
//     }
//     if (!isEditing && !values.confirmPassword) {
//       form.setError("confirmPassword", { message: "Confirm password is required." });
//       return;
//     }

//     try {
//       await onSubmit({
//         vehicleNumber: values.vehicleNumber,
//         name: values.name,
//         email: values.email,
//         phone: values.phone,
//         password: values.password || undefined,
//         confirmPassword: values.confirmPassword || undefined,
//         isActive: values.isActive,
//       });
//     } catch (error) {
//       mapServerErrors(error, form.setError, setServerError);
//     }
//   });

//   return (
//     <div className="fixed inset-0 z-50 overflow-y-auto bg-blue-950/55 p-4 sm:p-6">
//       <div className="mx-auto max-w-3xl overflow-hidden rounded-xl border border-blue-300 bg-white shadow-panel">
//         <div className="flex items-center justify-between bg-blue-300 px-5 py-5 text-blue-950 sm:px-6">
//           <div>
//             <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-800">Transport operations</p>
//             <h2 className="mt-1 text-xl font-bold">{isEditing ? "Edit driver" : "Add driver"}</h2>
//             <p className="mt-1 text-sm font-bold text-blue-900">Keep driver accounts available for transport operations.</p>
//           </div>
//           <button className="rounded-md border border-blue-700/40 bg-blue-700/10 p-2 text-blue-950 transition hover:bg-blue-700/20" onClick={onClose} aria-label="Close">
//             <X size={17} />
//           </button>
//         </div>
//         <form className="space-y-5 bg-blue-50 p-5 sm:p-6" onSubmit={(event) => void submit(event)}>
//           {serverError ? (
//             <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm font-bold text-red-700">{serverError}</div>
//           ) : null}
//           <div className="grid gap-4 rounded-xl border border-blue-300 bg-white p-4 md:grid-cols-2">
//             <div>
//               <label className="label font-bold">Vehicle Number *</label>
//               <input className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" {...form.register("vehicleNumber")} />
//               <p className="mt-1 text-xs font-bold text-red-600">{form.formState.errors.vehicleNumber?.message}</p>
//             </div>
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
//               <label className="label font-bold">Phone</label>
//               <input className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" {...form.register("phone")} />
//             </div>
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
//             <label className="mt-8 inline-flex items-center gap-2 text-base font-bold text-rail">
//               <input type="checkbox" className="h-4 w-4 accent-blue-700" {...form.register("isActive")} />
//               Active driver
//             </label>
//           </div>
//           <div className="flex justify-end gap-3 border-t border-blue-300 pt-5">
//             <button type="button" className="btn-secondary font-bold" onClick={onClose}>
//               Cancel
//             </button>
//             <button
//               className="inline-flex items-center justify-center gap-2 rounded-md bg-blue-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800 disabled:opacity-70"
//               type="submit"
//               disabled={form.formState.isSubmitting}
//             >
//               {form.formState.isSubmitting ? "Saving..." : "Save driver"}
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
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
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
    <div className="fixed inset-0 z-50 overflow-y-auto bg-blue-950/55 p-4 sm:p-6">
      <div className="mx-auto max-w-3xl overflow-hidden rounded-xl border border-blue-300 bg-white shadow-panel">
        <div className="flex items-center justify-between bg-blue-300 px-5 py-5 text-blue-950 sm:px-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-800">Transport operations</p>
            <h2 className="mt-1 text-xl font-bold">{isEditing ? "Edit driver" : "Add driver"}</h2>
            <p className="mt-1 text-sm font-bold text-blue-900">Keep driver accounts available for transport operations.</p>
          </div>
          <button className="rounded-md border border-blue-700/40 bg-blue-700/10 p-2 text-blue-950 transition hover:bg-blue-700/20" onClick={onClose} aria-label="Close">
            <X size={17} />
          </button>
        </div>
        <form className="space-y-5 bg-blue-50 p-5 sm:p-6" onSubmit={(event) => void submit(event)}>
          {serverError ? (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm font-bold text-red-700">{serverError}</div>
          ) : null}
          <div className="grid gap-4 rounded-xl border border-blue-300 bg-white p-4 md:grid-cols-2">
            <div>
              <label className="label font-bold">Vehicle Number *</label>
              <input className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" {...form.register("vehicleNumber")} />
              <p className="mt-1 text-xs font-bold text-red-600">{form.formState.errors.vehicleNumber?.message}</p>
            </div>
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
              <label className="label font-bold">Phone</label>
              <input className="field mt-2 border-blue-400 bg-blue-50 focus:border-blue-600 text-base font-bold" {...form.register("phone")} />
            </div>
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
            <label className="mt-8 inline-flex items-center gap-2 text-base font-bold text-rail">
              <input type="checkbox" className="h-4 w-4 accent-blue-700" {...form.register("isActive")} />
              Active driver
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
              {form.formState.isSubmitting ? "Saving..." : "Save driver"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
