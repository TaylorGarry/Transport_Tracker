import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, CalendarClock, Mail, Phone, BadgeInfo, Car } from "lucide-react";
import type { ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { driversApi } from "./driversApi";

const formatDate = (value?: string) => {
  if (!value) return "-";
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
};

export const DriverDetailsPage = () => {
  const { id } = useParams();
  const driverQuery = useQuery({
    queryKey: ["drivers", id, "details"],
    queryFn: async () => {
      if (!id) throw new Error("Driver ID is missing.");
      const response = await driversApi.get(id);
      return response.driver;
    },
    enabled: Boolean(id),
  });

  const driver = driverQuery.data;

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5 px-4 py-6 sm:space-y-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Header — gradient banner with back link and status pill */}
      <div className="relative overflow-hidden rounded-2xl border border-blue-200/70 bg-gradient-to-br from-white via-blue-50/40 to-blue-50 px-5 py-6 shadow-sm sm:px-8 sm:py-7">
        <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-blue-200/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-10 h-40 w-40 rounded-full bg-sky-200/30 blur-3xl" />

        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <Link
              to="/drivers"
              className="inline-flex items-center gap-2 rounded-lg text-sm font-semibold text-blue-700 transition hover:text-blue-900 hover:underline"
            >
              <ArrowLeft size={16} />
              Back to drivers
            </Link>
            <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-blue-600/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-blue-700 ring-1 ring-inset ring-blue-600/20 sm:text-[11px]">
              Driver profile
            </span>
            <h1 className="mt-2 break-words text-2xl font-bold tracking-tight text-blue-950 sm:text-3xl">
              {driver?.name ?? "Driver details"}
            </h1>
          </div>
          {driver ? (
            <span
              className={`inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ring-1 ring-inset ${
                driver.isActive
                  ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                  : "bg-red-50 text-red-700 ring-red-200"
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${driver.isActive ? "bg-emerald-500" : "bg-red-500"}`} />
              {driver.isActive ? "Active" : "Inactive"}
            </span>
          ) : null}
        </div>
      </div>

      {driverQuery.isLoading ? (
        <div className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white p-6 text-sm text-slate-500 shadow-sm">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600" />
          Loading driver...
        </div>
      ) : driverQuery.error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
          Could not load the driver profile.
        </div>
      ) : driver ? (
        <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr] lg:gap-5">
          {/* Main details card */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-sm shadow-blue-500/25">
                <Car size={16} />
              </span>
              <h2 className="text-sm font-bold text-slate-900 sm:text-base">Driver Information</h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
              <DetailItem label="Vehicle Number" value={driver.vehicleNumber ?? "-"} />
              <DetailItem label="Name" value={driver.name} />
              <DetailItem label="Email" value={driver.email} icon={<Mail size={16} />} />
              <DetailItem label="Phone" value={driver.phone ?? "-"} icon={<Phone size={16} />} />
              <DetailItem label="Status" value={driver.isActive ? "Active" : "Inactive"} />
              <DetailItem label="Created At" value={formatDate(driver.createdAt)} />
              <DetailItem label="Updated At" value={formatDate(driver.updatedAt)} />
            </div>
          </div>

          {/* Side card — Overview */}
          <div className="space-y-4 lg:space-y-5">
            <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900 sm:text-base">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-sm shadow-blue-500/25">
                  <BadgeInfo size={16} />
                </span>
                Overview
              </div>
              <div className="mt-4 space-y-3 text-sm">
                <p className="leading-relaxed text-slate-600">
                  This profile stores the driver account used by transport operations.
                </p>
                <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Created At</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">{formatDate(driver.createdAt)}</p>
                </div>
                <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Updated At</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">{formatDate(driver.updatedAt)}</p>
                </div>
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
  <div className="group rounded-lg border border-slate-200/80 bg-slate-50/60 p-3.5 transition-colors hover:border-blue-200 hover:bg-blue-50/40 sm:p-4">
    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 sm:text-[11px]">{label}</p>
    <div className="mt-1.5 flex items-center gap-2 text-sm font-semibold text-slate-900">
      {icon ? <span className="shrink-0 text-slate-400">{icon}</span> : null}
      <span className="break-words">{value}</span>
    </div>
  </div>
);