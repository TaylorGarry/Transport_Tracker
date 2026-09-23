import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, LockKeyhole, Mail, Truck } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { z } from "zod";
import { ApiClientError } from "../api/client";
import { useAuth } from "../features/auth/AuthProvider";
import { routeForRole } from "../features/auth/routeForRole";

const loginSchema = z.object({
  identifier: z.string().min(1, "Email or employee ID is required."),
  password: z.string().min(1, "Password is required."),
  remember: z.boolean(),
});

type LoginForm = z.infer<typeof loginSchema>;

export const LoginPage = () => {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      identifier: "",
      password: "",
      remember: true,
    },
  });

  if (user) {
    return <Navigate to={routeForRole(user.role)} replace />;
  }

  const onSubmit = form.handleSubmit(async (values) => {
    setServerError(null);
    try {
      const authUser = await login(values);
      const target = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;
      navigate(target && target !== "/login" ? target : routeForRole(authUser.role), { replace: true });
    } catch (error) {
      setServerError(error instanceof ApiClientError ? error.message : "Unable to login right now.");
    }
  });

  return (
    <main className="min-h-screen bg-[linear-gradient(135deg,#eef3f5_0%,#f8faf9_52%,#e8f1ee_100%)] overflow-hidden">
  <div className="grid min-h-screen lg:grid-cols-[1fr_480px] overflow-hidden">
    <section className="hidden items-end bg-rail p-10 text-white lg:flex">
      <div className="max-w-2xl mb-20">
        <div className="mb-5 inline-flex items-center gap-6 rounded-md bg-white/10 px-4 py-3">
          <Truck />
          <span className="text-sm font-semibold">Transport Management System</span>
        </div>
        <h1 className="text-5xl font-bold leading-tight">Secure access for daily transport operations</h1>
        <p className="mt-5 max-w-xl text-base leading-7 text-white/75">
          Manage users, roles, permissions, and authenticated dashboards for managers, drivers, and employees.
        </p>
      </div>
    </section>
    <section className="flex items-center justify-center px-4 py-6 sm:px-5 sm:py-10 h-screen lg:h-auto overflow-y-auto">
      <div className="w-full max-w-md rounded-md border border-line bg-white p-5 shadow-panel sm:p-8">
        <div className="mb-6 sm:mb-8">
          <div className="mb-4 sm:mb-5 flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-md bg-cargo text-white">
            <LockKeyhole />
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-ink">Sign in</h1>
          <p className="mt-1 sm:mt-2 text-xs sm:text-sm text-steel">Use your email or employee ID to continue.</p>
        </div>

        <form className="space-y-4 sm:space-y-5" onSubmit={(event) => void onSubmit(event)}>
          <div>
            <label className="label text-sm sm:text-base" htmlFor="identifier">
              Email / Employee ID
            </label>
            <div className="relative mt-1 sm:mt-2">
              <input className="field pl-10 text-sm sm:text-base" id="identifier" {...form.register("identifier")} />
            </div>
            <p className="mt-1 text-xs text-red-600">{form.formState.errors.identifier?.message}</p>
          </div>

          <div>
            <label className="label text-sm sm:text-base" htmlFor="password">
              Password
            </label>
            <div className="relative mt-1 sm:mt-2">
              <input
                className="field pr-10 text-sm sm:text-base"
                id="password"
                type={showPassword ? "text" : "password"}
                {...form.register("password")}
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-steel"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
            <p className="mt-1 text-xs text-red-600">{form.formState.errors.password?.message}</p>
          </div>

          {serverError ? (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {serverError}
            </div>
          ) : null}

          <button className="btn-primary w-full text-sm sm:text-base" type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? "Signing in..." : "Login"}
          </button>
        </form>
      </div>
    </section>
  </div>
</main>
  );
};
