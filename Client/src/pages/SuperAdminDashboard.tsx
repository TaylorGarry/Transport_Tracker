import { useQuery } from "@tanstack/react-query";
import { Activity, ShieldCheck, Truck, UserCheck, UserRoundX, UsersRound } from "lucide-react";
import { ROLES } from "../constants/access";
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
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-cargo">Super Admin</p>
        <h1 className="mt-1 text-2xl font-bold text-ink">System overview</h1>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.key} className="rounded-md border border-line bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-steel">{card.label}</p>
                  <p className="mt-2 text-3xl font-bold text-ink">{stats[card.key]}</p>
                </div>
                <div className="rounded-md bg-cargo/10 p-2 text-cargo">
                  <Icon size={22} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
