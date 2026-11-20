// import { zodResolver } from "@hookform/resolvers/zod";
// import { Eye, EyeOff, LockKeyhole, Mail, Truck } from "lucide-react";
// import { useState } from "react";
// import { useForm } from "react-hook-form";
// import { Navigate, useLocation, useNavigate } from "react-router-dom";
// import { z } from "zod";
// import { ApiClientError } from "../api/client";
// import { useAuth } from "../features/auth/AuthProvider";
// import { routeForRole } from "../features/auth/routeForRole";

// const loginSchema = z.object({
//   identifier: z.string().min(1, "Email or employee ID is required."),
//   password: z.string().min(1, "Password is required."),
//   remember: z.boolean(),
// });

// type LoginForm = z.infer<typeof loginSchema>;

// export const LoginPage = () => {
//   const { login, user } = useAuth();
//   const navigate = useNavigate();
//   const location = useLocation();
//   const [showPassword, setShowPassword] = useState(false);
//   const [serverError, setServerError] = useState<string | null>(null);

//   const form = useForm<LoginForm>({
//     resolver: zodResolver(loginSchema),
//     defaultValues: {
//       identifier: "",
//       password: "",
//       remember: true,
//     },
//   });

//   if (user) {
//     return <Navigate to={routeForRole(user.role)} replace />;
//   }

//   const onSubmit = form.handleSubmit(async (values) => {
//     setServerError(null);
//     try {
//       const authUser = await login(values);
//       const target = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;
//       navigate(target && target !== "/login" ? target : routeForRole(authUser.role), { replace: true });
//     } catch (error) {
//       setServerError(error instanceof ApiClientError ? error.message : "Unable to login right now.");
//     }
//   });

//   return (
//     <main className="min-h-screen bg-[linear-gradient(135deg,#eef3f5_0%,#f8faf9_52%,#e8f1ee_100%)] overflow-hidden">
//   <div className="grid min-h-screen lg:grid-cols-[1fr_480px] overflow-hidden">
//     <section className="hidden items-end bg-rail p-10 text-white lg:flex">
//       <div className="max-w-2xl mb-20">
//         <div className="mb-5 inline-flex items-center gap-6 rounded-md bg-white/10 px-4 py-3">
//           <Truck />
//           <span className="text-sm font-semibold">Transport Management System</span>
//         </div>
//         <h1 className="text-5xl font-bold leading-tight">Secure access for daily transport operations</h1>
//         <p className="mt-5 max-w-xl text-base leading-7 text-white/75">
//           Manage users, roles, permissions, and authenticated dashboards for managers, drivers, and employees.
//         </p>
//       </div>
//     </section>
//     <section className="flex items-center justify-center px-4 py-6 sm:px-5 sm:py-10 h-screen lg:h-auto overflow-y-auto">
//       <div className="w-full max-w-md rounded-md border border-line bg-white p-5 shadow-panel sm:p-8">
//         <div className="mb-6 sm:mb-8">
//           <div className="mb-4 sm:mb-5 flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-md bg-cargo text-white">
//             <LockKeyhole />
//           </div>
//           <h1 className="text-xl sm:text-2xl font-bold text-ink">Sign in</h1>
//           <p className="mt-1 sm:mt-2 text-xs sm:text-sm text-steel">Use your email or employee ID to continue.</p>
//         </div>

//         <form className="space-y-4 sm:space-y-5" onSubmit={(event) => void onSubmit(event)}>
//           <div>
//             <label className="label text-sm sm:text-base" htmlFor="identifier">
//               Email / Employee ID
//             </label>
//             <div className="relative mt-1 sm:mt-2">
//               <input className="field pl-10 text-sm sm:text-base" id="identifier" {...form.register("identifier")} />
//             </div>
//             <p className="mt-1 text-xs text-red-600">{form.formState.errors.identifier?.message}</p>
//           </div>

//           <div>
//             <label className="label text-sm sm:text-base" htmlFor="password">
//               Password
//             </label>
//             <div className="relative mt-1 sm:mt-2">
//               <input
//                 className="field pr-10 text-sm sm:text-base"
//                 id="password"
//                 type={showPassword ? "text" : "password"}
//                 {...form.register("password")}
//               />
//               <button
//                 type="button"
//                 className="absolute right-3 top-1/2 -translate-y-1/2 text-steel"
//                 onClick={() => setShowPassword((value) => !value)}
//                 aria-label={showPassword ? "Hide password" : "Show password"}
//               >
//                 {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
//               </button>
//             </div>
//             <p className="mt-1 text-xs text-red-600">{form.formState.errors.password?.message}</p>
//           </div>

//           {serverError ? (
//             <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
//               {serverError}
//             </div>
//           ) : null}

//           <button className="btn-primary w-full text-sm sm:text-base" type="submit" disabled={form.formState.isSubmitting}>
//             {form.formState.isSubmitting ? "Signing in..." : "Login"}
//           </button>
//         </form>
//       </div>
//     </section>
//   </div>
// </main>
//   );
// };





// import { zodResolver } from "@hookform/resolvers/zod";
// import { Eye, EyeOff, LockKeyhole, Truck } from "lucide-react";
// import { useState } from "react";
// import { useForm } from "react-hook-form";
// import { Navigate, useLocation, useNavigate } from "react-router-dom";
// import { z } from "zod";
// import { ApiClientError } from "../api/client";
// import { useAuth } from "../features/auth/AuthProvider";
// import { routeForRole } from "../features/auth/routeForRole";

// const loginSchema = z.object({
//   identifier: z.string().min(1, "Email or employee ID is required."),
//   password: z.string().min(1, "Password is required."),
//   remember: z.boolean(),
// });

// type LoginForm = z.infer<typeof loginSchema>;

// export const LoginPage = () => {
//   const { login, user } = useAuth();
//   const navigate = useNavigate();
//   const location = useLocation();
//   const [showPassword, setShowPassword] = useState(false);
//   const [serverError, setServerError] = useState<string | null>(null);

//   const form = useForm<LoginForm>({
//     resolver: zodResolver(loginSchema),
//     defaultValues: {
//       identifier: "",
//       password: "",
//       remember: true,
//     },
//   });

//   if (user) {
//     return <Navigate to={routeForRole(user.role)} replace />;
//   }

//   const onSubmit = form.handleSubmit(async (values) => {
//     setServerError(null);

//     try {
//       const authUser = await login(values);

//       const target = (
//         location.state as { from?: { pathname?: string } } | null
//       )?.from?.pathname;

//       navigate(
//         target && target !== "/login"
//           ? target
//           : routeForRole(authUser.role),
//         { replace: true }
//       );
//     } catch (error) {
//       setServerError(
//         error instanceof ApiClientError
//           ? error.message
//           : "Unable to login right now."
//       );
//     }
//   });

//   return (
//     <main className="min-h-screen overflow-hidden bg-[#f3f7fc]">
//       <div className="grid min-h-screen lg:grid-cols-[1fr_480px]">

//         {/* LEFT SIDE */}
//         <section className="relative hidden overflow-hidden bg-[#1e3a5f] lg:flex">
          
//           {/* Subtle blue background shapes */}
//           <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-[#2563eb]/20 blur-3xl" />
//           <div className="absolute -bottom-40 right-0 h-[500px] w-[500px] rounded-full bg-[#3b82f6]/15 blur-3xl" />

//           <div className="relative flex w-full items-end p-10 xl:p-14">
//             <div className="mb-16 max-w-2xl">

//               {/* Product Badge */}
//               <div className="mb-6 inline-flex items-center gap-3 rounded-md border border-white/10 bg-white/10 px-4 py-3 backdrop-blur-sm">
//                 <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[#2563eb]">
//                   <Truck size={18} />
//                 </div>

//                 <span className="text-sm font-semibold text-white">
//                   Transport Management System
//                 </span>
//               </div>

//               {/* Heading */}
//               <h1 className="text-4xl font-bold leading-tight text-white xl:text-5xl">
//                 Secure access for daily transport operations
//               </h1>

//               {/* Description */}
//               <p className="mt-5 max-w-xl text-base leading-7 text-blue-100/80">
//                 Manage users, roles, permissions, and authenticated
//                 dashboards for managers, drivers, and employees.
//               </p>

//               {/* Small blue accent */}
//               <div className="mt-8 h-1 w-16 rounded-full bg-[#60a5fa]" />
//             </div>
//           </div>
//         </section>

//         {/* RIGHT SIDE */}
//         <section className="flex min-h-screen items-center justify-center bg-[#f3f7fc] px-4 py-8 sm:px-6">
          
//           <div className="w-full max-w-md">

//             {/* Login Card */}
//             <div className="rounded-lg border border-[#cfe0f5] bg-white p-6 shadow-[0_12px_35px_rgba(30,58,95,0.08)] sm:p-8">

//               {/* Header */}
//               <div className="mb-7">

//                 {/* Lock Icon */}
//                 <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-md bg-[#dbeafe] text-[#2563eb]">
//                   <LockKeyhole size={22} />
//                 </div>

//                 <h1 className="text-2xl font-bold text-[#172b4d]">
//                   Sign in
//                 </h1>

//                 <p className="mt-2 text-sm text-[#64748b]">
//                   Use your email or employee ID to continue.
//                 </p>
//               </div>

//               {/* Form */}
//               <form
//                 className="space-y-5"
//                 onSubmit={(event) => void onSubmit(event)}
//               >

//                 {/* Identifier */}
//                 <div>
//                   <label
//                     className="block text-sm font-medium text-[#263b53]"
//                     htmlFor="identifier"
//                   >
//                     Email / Employee ID
//                   </label>

//                   <div className="relative mt-2">
//                     <input
//                       className="
//                         h-11
//                         w-full
//                         rounded-md
//                         border
//                         border-[#cbd9e8]
//                         bg-white
//                         px-3
//                         text-sm
//                         text-[#172b4d]
//                         outline-none
//                         transition
//                         placeholder:text-[#94a3b8]
//                         focus:border-[#2563eb]
//                         focus:ring-2
//                         focus:ring-[#2563eb]/10
//                       "
//                       id="identifier"
//                       {...form.register("identifier")}
//                     />
//                   </div>

//                   <p className="mt-1 text-xs text-red-600">
//                     {form.formState.errors.identifier?.message}
//                   </p>
//                 </div>

//                 {/* Password */}
//                 <div>
//                   <label
//                     className="block text-sm font-medium text-[#263b53]"
//                     htmlFor="password"
//                   >
//                     Password
//                   </label>

//                   <div className="relative mt-2">
//                     <input
//                       className="
//                         h-11
//                         w-full
//                         rounded-md
//                         border
//                         border-[#cbd9e8]
//                         bg-white
//                         px-3
//                         pr-11
//                         text-sm
//                         text-[#172b4d]
//                         outline-none
//                         transition
//                         placeholder:text-[#94a3b8]
//                         focus:border-[#2563eb]
//                         focus:ring-2
//                         focus:ring-[#2563eb]/10
//                       "
//                       id="password"
//                       type={showPassword ? "text" : "password"}
//                       {...form.register("password")}
//                     />

//                     <button
//                       type="button"
//                       className="
//                         absolute
//                         right-3
//                         top-1/2
//                         -translate-y-1/2
//                         text-[#64748b]
//                         transition
//                         hover:text-[#2563eb]
//                       "
//                       onClick={() =>
//                         setShowPassword((value) => !value)
//                       }
//                       aria-label={
//                         showPassword
//                           ? "Hide password"
//                           : "Show password"
//                       }
//                     >
//                       {showPassword ? (
//                         <EyeOff size={18} />
//                       ) : (
//                         <Eye size={18} />
//                       )}
//                     </button>
//                   </div>

//                   <p className="mt-1 text-xs text-red-600">
//                     {form.formState.errors.password?.message}
//                   </p>
//                 </div>

//                 {/* Server Error */}
//                 {serverError ? (
//                   <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
//                     {serverError}
//                   </div>
//                 ) : null}

//                 {/* Login Button */}
//                 <button
//                   className="
//                     h-11
//                     w-full
//                     rounded-md
//                     bg-[#2563eb]
//                     px-4
//                     text-sm
//                     font-semibold
//                     text-white
//                     shadow-sm
//                     transition
//                     hover:bg-[#1d4ed8]
//                     focus:outline-none
//                     focus:ring-2
//                     focus:ring-[#2563eb]/30
//                     disabled:cursor-not-allowed
//                     disabled:opacity-60
//                   "
//                   type="submit"
//                   disabled={form.formState.isSubmitting}
//                 >
//                   {form.formState.isSubmitting
//                     ? "Signing in..."
//                     : "Login"}
//                 </button>
//               </form>
//             </div>

//             {/* Bottom branding */}
//             <p className="mt-5 text-center text-xs text-[#94a3b8]">
//               Transport Management System
//             </p>
//           </div>
//         </section>
//       </div>
//     </main>
//   );
// };

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Truck,
  Users,
  BarChart3,
  MapPin,
  ArrowRight,
} from "lucide-react";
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

      const target = (
        location.state as { from?: { pathname?: string } } | null
      )?.from?.pathname;

      navigate(
        target && target !== "/login"
          ? target
          : routeForRole(authUser.role),
        { replace: true }
      );
    } catch (error) {
      setServerError(
        error instanceof ApiClientError
          ? error.message
          : "Unable to login right now."
      );
    }
  });

  return (
    <main className="min-h-screen overflow-hidden bg-gradient-to-br from-[#f4f8ff] via-[#eef5ff] to-[#f4f8ff]">

      <div className="relative grid min-h-screen lg:grid-cols-2">

        {/* =========================================================
            BACKGROUND DECORATION
        ========================================================= */}

        <div className="pointer-events-none absolute inset-0 overflow-hidden">

          <div className="absolute -left-40 -top-40 h-[500px] w-[500px] rounded-full bg-[#dbeafe]/80 blur-2xl" />

          <div className="absolute left-[35%] top-[15%] h-[350px] w-[350px] rounded-full bg-[#bfdbfe]/30 blur-3xl" />

          <div className="absolute bottom-[-180px] left-[-80px] h-[450px] w-[700px] rounded-[50%] bg-[#dbeafe]/60 blur-2xl" />

          <div className="absolute right-[-150px] top-[-120px] h-[420px] w-[420px] rounded-full bg-[#e0edff]/80 blur-2xl" />

          <div className="absolute right-[20%] bottom-[10%] h-[300px] w-[300px] rounded-full bg-[#93c5fd]/15 blur-3xl" />

        </div>

        {/* =========================================================
            LEFT SIDE — Hero / Branding
        ========================================================= */}

        <section className="relative hidden min-h-screen flex-col px-6 py-8 sm:px-10 lg:flex lg:px-12 xl:px-16">

          {/* Top Branding */}
          <div className="flex items-center gap-3">

            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563eb] to-[#1d4ed8] text-white shadow-[0_8px_20px_rgba(37,99,235,0.28)]">
              <Truck size={22} strokeWidth={2.2} />
            </div>

            <div>
              <p className="text-base font-bold tracking-tight text-[#163b73]">
                Transport Management System
              </p>

              <p className="text-xs text-[#6b82a3]">
                Operations Console
              </p>
            </div>

          </div>

          {/* Main Left Content */}
          <div className="relative flex flex-1 items-center">

            <div className="w-full max-w-3xl">

              {/* Small Badge */}
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#bfdbfe] bg-white/70 px-3 py-1.5 text-[10px] font-semibold text-[#2563eb] shadow-sm backdrop-blur">
                <span className="h-1.5 w-1.5 rounded-full bg-[#2563eb]" />
                Smart Transport
                <span className="text-[#9ab5d8]">•</span>
                Better Operations
              </div>

              {/* Heading */}
              <h1 className="max-w-lg text-2xl font-extrabold leading-[1.15] tracking-tight text-[#173b73] sm:text-3xl lg:text-4xl">

                Secure access for daily

                <span className="block bg-gradient-to-r from-[#2563eb] to-[#3b82f6] bg-clip-text text-transparent">
                  transport operations
                </span>

              </h1>

              {/* =====================================================
                  TRANSPORT ILLUSTRATION — polished
              ===================================================== */}

              <div className="relative mt-6 h-[180px] w-full max-w-[440px] overflow-hidden rounded-[100px_100px_60px_60px] bg-gradient-to-br from-[#dbeafe] via-[#bfdbfe] to-[#93c5fd]/60 shadow-[0_20px_40px_rgba(37,99,235,0.10)]">

                {/* Sun/Glow */}
                <div className="absolute right-10 top-6 h-16 w-16 rounded-full bg-white/40 blur-xl" />

                {/* City Buildings */}
                <div className="absolute bottom-10 left-4 flex items-end gap-1.5 opacity-40">

                  <div className="h-14 w-5 rounded-t bg-[#93b7e5]" />
                  <div className="h-20 w-7 rounded-t bg-[#8eb4e4]" />
                  <div className="h-11 w-5 rounded-t bg-[#9fc2ed]" />
                  <div className="h-16 w-6 rounded-t bg-[#82aae0]" />
                  <div className="h-[88px] w-8 rounded-t bg-[#8db4e5]" />
                  <div className="h-14 w-5 rounded-t bg-[#a6c7ef]" />

                </div>

                {/* Location Pin */}
                <div className="absolute left-[48%] top-5 flex flex-col items-center">

                  <MapPin
                    size={26}
                    fill="#2563eb"
                    className="text-[#2563eb] drop-shadow-md"
                  />

                  <div className="mt-1 h-6 border-l-2 border-dashed border-[#2563eb]/60" />

                </div>

                {/* Road */}
                <div className="absolute bottom-0 left-0 right-0 h-[55px] bg-gradient-to-b from-[#8db8ec]/90 to-[#7aa5db]/90">

                  <div className="absolute left-0 right-0 top-6 flex justify-center gap-8">

                    <span className="h-1 w-10 rounded-full bg-white/80" />
                    <span className="h-1 w-10 rounded-full bg-white/80" />
                    <span className="h-1 w-10 rounded-full bg-white/80" />
                    <span className="h-1 w-10 rounded-full bg-white/80" />

                  </div>

                </div>

                {/* Truck */}
                <div className="absolute bottom-[32px] left-[38%] flex items-center">

                  <div className="relative flex h-[55px] w-[175px] items-center">

                    {/* Truck Body */}
                    <div className="absolute left-0 top-1.5 h-8 w-[110px] rounded-md rounded-r-none bg-gradient-to-br from-[#2563eb] to-[#1d4ed8] shadow-lg">

                      <div className="absolute inset-x-2 top-2 h-0.5 rounded-full bg-white/20" />

                      <div className="absolute right-3 top-2 h-5 w-0.5 bg-white/20" />

                    </div>

                    {/* Truck Cabin */}
                    <div className="absolute right-1 top-1 h-[38px] w-[55px] rounded-r-xl rounded-tl-md bg-white shadow-lg">

                      <div className="absolute right-2 top-2 h-4 w-8 rounded-md bg-[#bfdbfe]">

                        <div className="h-full w-full rounded-md bg-gradient-to-br from-white/80 to-[#60a5fa]/40" />

                      </div>

                      <div className="absolute bottom-0 left-0 right-0 h-2 rounded-br-xl bg-[#dbeafe]" />

                    </div>

                    {/* Wheels */}
                    <div className="absolute bottom-0 left-6 flex gap-20">

                      <div className="flex h-5 w-5 items-center justify-center rounded-full border-[3px] border-white bg-[#243b5b]">
                        <div className="h-1.5 w-1.5 rounded-full bg-[#9bb6d9]" />
                      </div>

                      <div className="flex h-5 w-5 items-center justify-center rounded-full border-[3px] border-white bg-[#243b5b]">
                        <div className="h-1.5 w-1.5 rounded-full bg-[#9bb6d9]" />
                      </div>

                    </div>

                  </div>

                </div>

                {/* Decorative Dots */}
                <div className="absolute bottom-3 right-5 grid grid-cols-4 gap-1.5 opacity-40">

                  {Array.from({ length: 16 }).map((_, index) => (
                    <span
                      key={index}
                      className="h-1 w-1 rounded-full bg-[#2563eb]"
                    />
                  ))}

                </div>

              </div>

              {/* =====================================================
                  FEATURE CARDS
              ===================================================== */}

              <div className="mt-6 grid max-w-md grid-cols-2 gap-2 sm:grid-cols-4">

                {/* User Management */}
                <div className="group">

                  <div className="mb-1.5 flex h-8 w-8 items-center justify-center rounded-lg bg-[#dbeafe] text-[#2563eb] transition-colors group-hover:bg-[#2563eb] group-hover:text-white">
                    <Users size={15} />
                  </div>

                  <p className="text-[10px] font-semibold text-[#285486]">
                    User
                  </p>

                  <p className="text-[10px] font-semibold text-[#285486]">
                    Management
                  </p>

                </div>

                {/* Role Access */}
                <div className="group">

                  <div className="mb-1.5 flex h-8 w-8 items-center justify-center rounded-lg bg-[#dbeafe] text-[#2563eb] transition-colors group-hover:bg-[#2563eb] group-hover:text-white">
                    <ShieldCheck size={15} />
                  </div>

                  <p className="text-[10px] font-semibold text-[#285486]">
                    Role Based
                  </p>

                  <p className="text-[10px] font-semibold text-[#285486]">
                    Access
                  </p>

                </div>

                {/* Fleet */}
                <div className="group">

                  <div className="mb-1.5 flex h-8 w-8 items-center justify-center rounded-lg bg-[#dbeafe] text-[#2563eb] transition-colors group-hover:bg-[#2563eb] group-hover:text-white">
                    <Truck size={15} />
                  </div>

                  <p className="text-[10px] font-semibold text-[#285486]">
                    Fleet & Driver
                  </p>

                  <p className="text-[10px] font-semibold text-[#285486]">
                    Operations
                  </p>

                </div>

                {/* Analytics */}
                <div className="group">

                  <div className="mb-1.5 flex h-8 w-8 items-center justify-center rounded-lg bg-[#dbeafe] text-[#2563eb] transition-colors group-hover:bg-[#2563eb] group-hover:text-white">
                    <BarChart3 size={15} />
                  </div>

                  <p className="text-[10px] font-semibold text-[#285486]">
                    Real-time
                  </p>

                  <p className="text-[10px] font-semibold text-[#285486]">
                    Tracking
                  </p>

                </div>

              </div>

            </div>

          </div>

        </section>

        {/* =========================================================
            RIGHT LOGIN SECTION
        ========================================================= */}

        <section className="relative flex min-h-[100svh] items-center justify-center px-4 py-5 sm:px-8 sm:py-10 lg:px-12">

          {/* Login Card */}
          <div className="relative w-full max-w-[560px] lg:-ml-24">

            <div className="rounded-2xl border border-[#cfe0f5] bg-white/95 px-5 py-6 shadow-[0_24px_70px_rgba(37,99,235,0.12)] backdrop-blur-sm sm:px-12 sm:py-14">

              {/* Lock Icon */}
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563eb] to-[#1d4ed8] text-white shadow-[0_8px_20px_rgba(37,99,235,0.28)] sm:mb-6 sm:h-14 sm:w-14">
                <LockKeyhole size={25} strokeWidth={2} />
              </div>

              {/* Heading */}
              <div className="mb-6 sm:mb-8">

                <h2 className="text-3xl font-extrabold tracking-tight text-[#173b73]">
                  Sign in
                </h2>

                <p className="mt-2 text-sm leading-6 text-[#7186a4]">
                  Use your email or employee ID to continue.
                </p>

              </div>

              {/* Form */}
              <form
                className="space-y-6"
                onSubmit={(event) => void onSubmit(event)}
              >

                {/* Identifier */}
                <div>

                  <label
                    className="block text-sm font-semibold text-[#173b73]"
                    htmlFor="identifier"
                  >
                    Email / Employee ID
                  </label>

                  <div className="relative mt-2">

                    <Mail
                      size={18}
                      className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#6f89aa]"
                    />

                    <input
                      className="
                        h-12
                        w-full
                        rounded-lg
                        border
                        border-[#c9dcf4]
                        bg-white
                        pl-11
                        pr-4
                        text-sm
                        text-[#173b73]
                        outline-none
                        transition-all
                        placeholder:text-[#9aaec8]
                        hover:border-[#9bbde9]
                        focus:border-[#2563eb]
                        focus:ring-4
                        focus:ring-[#2563eb]/10
                      "
                      id="identifier"
                      placeholder="Enter your email or employee ID"
                      {...form.register("identifier")}
                    />

                  </div>

                  {form.formState.errors.identifier?.message ? (
                    <p className="mt-1 text-xs font-medium text-red-600">
                      {form.formState.errors.identifier.message}
                    </p>
                  ) : null}

                </div>

                {/* Password */}
                <div>

                  <label
                    className="block text-sm font-semibold text-[#173b73]"
                    htmlFor="password"
                  >
                    Password
                  </label>

                  <div className="relative mt-2">

                    <LockKeyhole
                      size={18}
                      className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#6f89aa]"
                    />

                    <input
                      className="
                        h-12
                        w-full
                        rounded-lg
                        border
                        border-[#c9dcf4]
                        bg-white
                        pl-11
                        pr-12
                        text-sm
                        text-[#173b73]
                        outline-none
                        transition-all
                        placeholder:text-[#9aaec8]
                        hover:border-[#9bbde9]
                        focus:border-[#2563eb]
                        focus:ring-4
                        focus:ring-[#2563eb]/10
                      "
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      {...form.register("password")}
                    />

                    <button
                      type="button"
                      className="
                        absolute
                        right-3
                        top-1/2
                        flex
                        -translate-y-1/2
                        items-center
                        justify-center
                        rounded-md
                        p-1
                        text-[#7186a4]
                        transition
                        hover:bg-[#eff6ff]
                        hover:text-[#2563eb]
                      "
                      onClick={() =>
                        setShowPassword((value) => !value)
                      }
                      aria-label={
                        showPassword
                          ? "Hide password"
                          : "Show password"
                      }
                    >
                      {showPassword ? (
                        <EyeOff size={18} />
                      ) : (
                        <Eye size={18} />
                      )}
                    </button>

                  </div>

                  {form.formState.errors.password?.message ? (
                    <p className="mt-1 text-xs font-medium text-red-600">
                      {form.formState.errors.password.message}
                    </p>
                  ) : null}

                </div>

                {/* Server Error */}
                {serverError ? (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm font-medium text-red-700">
                    {serverError}
                  </div>
                ) : null}

                {/* Login Button */}
                <button
                  className="
                    group
                    flex
                    h-12
                    w-full
                    items-center
                    justify-center
                    gap-2
                    rounded-lg
                    bg-gradient-to-r
                    from-[#2563eb]
                    to-[#1d4ed8]
                    px-4
                    text-sm
                    font-bold
                    text-white
                    shadow-[0_8px_20px_rgba(37,99,235,0.22)]
                    transition-all
                    hover:from-[#1d4ed8]
                    hover:to-[#1e40af]
                    hover:shadow-[0_10px_28px_rgba(37,99,235,0.32)]
                    focus:outline-none
                    focus:ring-4
                    focus:ring-[#2563eb]/20
                    active:scale-[0.99]
                    disabled:cursor-not-allowed
                    disabled:opacity-60
                  "
                  type="submit"
                  disabled={form.formState.isSubmitting}
                >
                  {form.formState.isSubmitting
                    ? "Signing in..."
                    : "Login"}

                  {!form.formState.isSubmitting && (
                    <ArrowRight
                      size={16}
                      className="transition-transform group-hover:translate-x-1"
                    />
                  )}
                </button>

              </form>

              {/* Security Note */}
              <div className="mt-6 flex items-center justify-center gap-2 text-center text-[11px] text-[#8295af] sm:mt-8 sm:text-xs">

                <ShieldCheck size={14} className="shrink-0 text-[#2563eb]" />

                Secure access to your transport operations

              </div>

            </div>

            {/* Bottom Branding */}
            <p className="mt-3 text-center text-xs text-[#94a8c2] sm:mt-5">
              Transport Management System
            </p>

          </div>

        </section>

      </div>
    </main>
  );
};