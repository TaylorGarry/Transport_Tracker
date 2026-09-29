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
//     <section className="space-y-6">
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
//                   <p className="mt-2 text-3xl font-bold text-ink">{stats[card.key]}</p>
//                   <div className="mt-3 h-1 w-10 rounded-full bg-blue-300 transition group-hover:w-16 group-hover:bg-blue-700" />
//                 </div>
//                 <div className="rounded-lg bg-blue-100 p-3 text-blue-700 ring-1 ring-blue-200">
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
    <section className="space-y-6">
      {/* Header — light blue banner matching reference */}
      <div className="relative overflow-hidden rounded-xl border border-blue-200 bg-blue-50 px-6 py-7 text-blue-950 shadow-sm">
        <div className="relative">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">Super Admin</p>
          <h1 className="mt-2 text-3xl font-bold text-blue-950">System overview</h1>
          <p className="mt-2 max-w-xl text-sm font-bold text-blue-800">Manage users, transport operations, and employee requests from one place.</p>
        </div>
      </div>

      {/* Stat cards — light blue cards matching reference */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.key}
              className="group rounded-xl border border-blue-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-md"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-bold text-steel">{card.label}</p>
                  <p className="mt-2 text-3xl font-bold text-ink">{stats[card.key]}</p>
                  <div className="mt-3 h-1 w-10 rounded-full bg-blue-200 transition group-hover:w-16 group-hover:bg-blue-700" />
                </div>
                <div className="rounded-lg bg-blue-100 p-3 text-blue-700 ring-1 ring-blue-200">
                  <Icon size={22} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <TransportRequestsPanel />
    </section>
  );
};