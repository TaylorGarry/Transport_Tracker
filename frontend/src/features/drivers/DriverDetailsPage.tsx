import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, CalendarClock, Mail, Phone, BadgeInfo } from "lucide-react";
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
    <section className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <Link to="/drivers" className="inline-flex items-center gap-2 text-sm font-semibold text-cargo hover:underline">
            <ArrowLeft size={16} />
            Back to drivers
          </Link>
          <p className="mt-3 text-sm font-semibold uppercase tracking-wide text-cargo">Driver profile</p>
          <h1 className="mt-1 text-2xl font-bold text-ink">{driver?.name ?? "Driver details"}</h1>
        </div>
        {driver ? (
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              driver.isActive ? "bg-cargo/10 text-cargo" : "bg-red-50 text-red-700"
            }`}
          >
            {driver.isActive ? "Active" : "Inactive"}
          </span>
        ) : null}
      </div>

      {driverQuery.isLoading ? (
        <div className="rounded-md border border-line bg-white p-6 text-sm text-steel shadow-sm">Loading driver...</div>
      ) : driverQuery.error ? (
        <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          Could not load the driver profile.
        </div>
      ) : driver ? (
        <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
          <div className="rounded-md border border-line bg-white p-5 shadow-sm">
            <div className="grid gap-4 sm:grid-cols-2">
              <DetailItem label="Vehicle Number" value={driver.vehicleNumber ?? "-"} />
              <DetailItem label="Name" value={driver.name} />
              <DetailItem label="Email" value={driver.email} icon={<Mail size={16} />} />
              <DetailItem label="Phone" value={driver.phone ?? "-"} icon={<Phone size={16} />} />
              <DetailItem label="Status" value={driver.isActive ? "Active" : "Inactive"} />
              <DetailItem label="Created At" value={formatDate(driver.createdAt)} />
              <DetailItem label="Updated At" value={formatDate(driver.updatedAt)} />
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-md border border-line bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 text-sm font-semibold text-rail">
                <BadgeInfo size={16} />
                Overview
              </div>
              <div className="mt-4 space-y-3 text-sm">
                <p className="text-steel">This profile stores the driver account used by transport operations.</p>
                <div className="rounded-md bg-mist p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-steel">Created At</p>
                  <p className="mt-1 font-medium text-ink">{formatDate(driver.createdAt)}</p>
                </div>
                <div className="rounded-md bg-mist p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-steel">Updated At</p>
                  <p className="mt-1 font-medium text-ink">{formatDate(driver.updatedAt)}</p>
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
  <div className="rounded-md border border-line bg-mist p-4">
    <p className="text-xs font-semibold uppercase tracking-wide text-steel">{label}</p>
    <div className="mt-2 flex items-center gap-2 text-sm font-semibold text-ink">
      {icon ? <span className="text-steel">{icon}</span> : null}
      <span>{value}</span>
    </div>
  </div>
);
