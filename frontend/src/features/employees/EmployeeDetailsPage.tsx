import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, CalendarClock, Mail, Phone, BadgeInfo } from "lucide-react";
import type { ReactNode } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { employeesApi } from "./employeesApi";

const formatDate = (value?: string) => {
  if (!value) {
    return "-";
  }
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
};

export const EmployeeDetailsPage = () => {
  const { id } = useParams();
  const location = useLocation();
  const employeeQuery = useQuery({
    queryKey: ["employees", id, "details"],
    queryFn: async () => {
      if (!id) {
        throw new Error("Employee ID is missing.");
      }
      const response = await employeesApi.get(id);
      return response.employee;
    },
    enabled: Boolean(id),
  });

  const employee = employeeQuery.data;
  const employeeBasePath = location.pathname.startsWith("/super-admin") ? "/super-admin/employees" : "/employees";

  return (
    <section className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <Link
            to={employeeBasePath}
            className="inline-flex items-center gap-2 text-sm font-semibold text-cargo hover:underline"
          >
            <ArrowLeft size={16} />
            Back to employees
          </Link>
          <p className="mt-3 text-sm font-semibold uppercase tracking-wide text-cargo">Employee profile</p>
          <h1 className="mt-1 text-2xl font-bold text-ink">{employee?.name ?? "Employee details"}</h1>
        </div>
        {employee ? (
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              employee.isActive ? "bg-cargo/10 text-cargo" : "bg-red-50 text-red-700"
            }`}
          >
            {employee.isActive ? "Active" : "Inactive"}
          </span>
        ) : null}
      </div>

      {employeeQuery.isLoading ? (
        <div className="rounded-md border border-line bg-white p-6 text-sm text-steel shadow-sm">Loading employee...</div>
      ) : employeeQuery.error ? (
        <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          Could not load the employee profile.
        </div>
      ) : employee ? (
        <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
          <div className="rounded-md border border-line bg-white p-5 shadow-sm">
            <div className="grid gap-4 sm:grid-cols-2">
              <DetailItem label="Employee ID" value={employee.employeeId} />
              <DetailItem label="Pseudo Name" value={employee.pseudoName} />
              <DetailItem label="Name" value={employee.name} />
              <DetailItem label="Email" value={employee.email} icon={<Mail size={16} />} />
              <DetailItem label="Phone" value={employee.phone ?? "-"} icon={<Phone size={16} />} />
              <DetailItem label="Department" value={employee.department ?? "-"} />
              <DetailItem label="Designation" value={employee.designation ?? "-"} />
              <DetailItem label="Status" value={employee.isActive ? "Active" : "Inactive"} />
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-md border border-line bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 text-sm font-semibold text-rail">
                <BadgeInfo size={16} />
                Overview
              </div>
              <div className="mt-4 space-y-3 text-sm">
                <p className="text-steel">
                  This profile stores the employee identity used for roster matching and future transport features.
                </p>
                <div className="rounded-md bg-mist p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-steel">Created At</p>
                  <p className="mt-1 font-medium text-ink">{formatDate(employee.createdAt)}</p>
                </div>
                <div className="rounded-md bg-mist p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-steel">Updated At</p>
                  <p className="mt-1 font-medium text-ink">{formatDate(employee.updatedAt)}</p>
                </div>
              </div>
            </div>

            <div className="rounded-md border border-line bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 text-sm font-semibold text-rail">
                <CalendarClock size={16} />
                Contact summary
              </div>
              <div className="mt-4 space-y-2 text-sm text-steel">
                <p>{employee.email}</p>
                <p>{employee.phone ?? "No phone number provided."}</p>
                <p>{employee.department ?? "No department assigned."}</p>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
};

interface DetailItemProps {
  label: string;
  value: string;
  icon?: ReactNode;
}

const DetailItem = ({ label, value, icon }: DetailItemProps) => (
  <div className="rounded-md border border-line bg-mist p-4">
    <p className="text-xs font-semibold uppercase tracking-wide text-steel">{label}</p>
    <div className="mt-2 flex items-center gap-2 text-sm font-semibold text-ink">
      {icon ? <span className="text-steel">{icon}</span> : null}
      <span>{value}</span>
    </div>
  </div>
);
