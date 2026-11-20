// import { useQuery } from "@tanstack/react-query";
// import { Activity, ShieldCheck, Truck, UserCheck, UserRoundX, UsersRound } from "lucide-react";
// import { ROLES } from "../constants/access";
// import { TransportRequestsPanel } from "../features/transport/TransportRequestsPanel";
// import { usersApi } from "../features/users/usersApi";

// const statCards = [
//   { label: "Total Users", key: "total", icon: UsersRound },
//   { label: "Active Users", key: "active", icon: UserCheck },
//   { label: "Drivers", key: "drivers", icon: Truck },
//   { label: "Employees", key: "employees", icon: Activity },
//   { label: "Transport Managers", key: "managers", icon: ShieldCheck },
//   { label: "Inactive Users", key: "inactive", icon: UserRoundX },
// ] as const;

// export const SuperAdminDashboard = () => {
//   const usersQuery = useQuery({
//     queryKey: ["users", "summary"],
//     queryFn: () => usersApi.list({ limit: 100 }),
//   });

//   const users = usersQuery.data?.items ?? [];
//   const stats = {
//     total: usersQuery.data?.pagination.total ?? users.length,
//     active: users.filter((user) => user.isActive).length,
//     drivers: users.filter((user) => user.role === ROLES.DRIVER).length,
//     employees: users.filter((user) => user.role === ROLES.EMPLOYEE).length,
//     managers: users.filter((user) => user.role === ROLES.TRANSPORT_MANAGER).length,
//     inactive: users.filter((user) => !user.isActive).length,
//   };

//   return (
//     <section className="space-y-5">
//       <div className="relative overflow-hidden rounded-xl bg-blue-200 px-6 py-7 text-blue-950 shadow-panel">
//         <div className="absolute -right-12 -top-16 h-48 w-48 rounded-full bg-blue-300/60" />
//         <div className="absolute -bottom-20 right-28 h-40 w-40 rounded-full border-[22px] border-blue-300/60" />
//         <div className="relative">
//           <p className="text-sm font-bold uppercase tracking-[0.18em] text-blue-800">Super Admin</p>
//           <h1 className="mt-2 text-3xl font-bold">System overview</h1>
//           <p className="mt-2 max-w-xl text-base font-bold text-blue-900">Manage users, transport operations, and employee requests from one place.</p>
//         </div>
//       </div>
//       <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
//         {statCards.map((card) => {
//           const Icon = card.icon;
//           return (
//             <div key={card.key} className="group rounded-xl border border-blue-300 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-blue-500 hover:shadow-md">
//               <div className="flex items-start justify-between">
//                 <div>
//                   <p className="text-base font-bold text-steel">{card.label}</p>
//                   <p className="mt-3 text-3xl font-bold tracking-tight text-slate-950">{stats[card.key]}</p>
//                   <div className="mt-3 h-1 w-10 rounded-full bg-blue-300 transition group-hover:w-16 group-hover:bg-blue-700" />
//                 </div>
//                 <div className="rounded-xl bg-blue-50 p-3 text-blue-700 ring-1 ring-blue-100 transition group-hover:bg-blue-600 group-hover:text-white group-hover:ring-blue-600">
//                   <Icon size={22} />
//                 </div>
//               </div>
//             </div>
//           );
//         })}
//       </div>

//       <TransportRequestsPanel />
//     </section>
//   );
// };



import { useQuery } from "@tanstack/react-query";
import { Activity, ShieldCheck, Truck, UserCheck, UserRoundX, UsersRound } from "lucide-react";
import { ROLES } from "../constants/access";
import { TransportRequestsPanel } from "../features/transport/TransportRequestsPanel";
import { usersApi } from "../features/users/usersApi";

const statCards = [
  { label: "Total Users", key: "total", icon: UsersRound },
  { label: "Active Users", key: "active", icon: UserCheck },
  { label: "Drivers", key: "drivers", icon: Truck },
  { label: "Employees", key: "employees", icon: Activity },
  { label: "Transport Managers", key: "managers", icon: ShieldCheck },
  { label: "Inactive Users", key: "inactive", icon: UserRoundX },
] as const;

export const SuperAdminDashboard = () => {
  const usersQuery = useQuery({
    queryKey: ["users", "summary"],
    queryFn: () => usersApi.list({ limit: 100 }),
  });

  const users = usersQuery.data?.items ?? [];
  const stats = {
    total: usersQuery.data?.pagination.total ?? users.length,
    active: users.filter((user) => user.isActive).length,
    drivers: users.filter((user) => user.role === ROLES.DRIVER).length,
    employees: users.filter((user) => user.role === ROLES.EMPLOYEE).length,
    managers: users.filter((user) => user.role === ROLES.TRANSPORT_MANAGER).length,
    inactive: users.filter((user) => !user.isActive).length,
  };

  return (
    <section className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:space-y-8 sm:px-6 sm:py-8 lg:px-8">
      {/* Header — gradient banner with subtle pattern */}
      <div className="relative overflow-hidden rounded-2xl border border-blue-200/70 bg-gradient-to-br from-blue-50 via-white to-blue-50 px-5 py-6 shadow-sm sm:px-8 sm:py-8">
        {/* Decorative blurred blobs */}
        <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-blue-200/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-10 h-40 w-40 rounded-full bg-sky-200/30 blur-3xl" />

        <div className="relative flex flex-col gap-3">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-blue-600/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-blue-700 ring-1 ring-inset ring-blue-600/20 sm:text-[11px]">
            <ShieldCheck size={12} className="shrink-0" />
            Super Admin
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-blue-950 sm:text-3xl lg:text-4xl">
            System overview
          </h1>
          <p className="max-w-2xl text-sm font-medium leading-relaxed text-blue-800/90 sm:text-base">
            Manage users, transport operations, and employee requests from one place.
          </p>
        </div>
      </div>

      {/* Stat cards — responsive grid with refined cards */}
      <div className="grid grid-cols-1 gap-4 xs:grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:gap-5">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.key}
              className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-blue-300 hover:shadow-lg hover:shadow-blue-100/60 sm:p-6"
            >
              {/* Soft gradient wash on hover */}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-blue-50/0 via-blue-50/0 to-blue-50/70 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

              <div className="relative flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold uppercase tracking-wide text-slate-500 sm:text-[13px]">
                    {card.label}
                  </p>
                  <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                    {stats[card.key]}
                  </p>
                  <div className="mt-3 h-1 w-10 rounded-full bg-blue-200 transition-all duration-300 group-hover:w-16 group-hover:bg-blue-600" />
                </div>

                <div className="shrink-0 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 p-2.5 text-white shadow-md shadow-blue-500/20 ring-1 ring-inset ring-white/20 transition-transform duration-300 group-hover:scale-105 sm:p-3">
                  <Icon size={20} className="sm:hidden" />
                  <Icon size={24} className="hidden sm:block" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Transport requests panel with consistent spacing */}
      <div className="pt-1 sm:pt-2">
        <TransportRequestsPanel />
      </div>
    </section>
  );
};