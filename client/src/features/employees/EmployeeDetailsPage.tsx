import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  CalendarClock,
  Mail,
  Pencil,
  Phone,
  MapPin,
  Save,
  UserRound,
  X,
} from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { employeesApi } from "./employeesApi";

export const EmployeeDetailsPage = () => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [isEditingTransport, setIsEditingTransport] = useState(false);
  const [pickupLocation, setPickupLocation] = useState("");
  const [transportOffice, setTransportOffice] = useState<"" | "Yes" | "No">("");

  const employeeQuery = useQuery({
    queryKey: ["task-manager-employee", id, "details"],
    queryFn: async () => {
      if (!id) {
        throw new Error("Employee ID is missing.");
      }

      const response = await employeesApi.getTaskManager(id);
      return response.employee;
    },
    enabled: Boolean(id),
  });

  const employee = employeeQuery.data;

  useEffect(() => {
    if (!employee) return;
    setPickupLocation(employee.pickupLocation ?? "");
    setTransportOffice(employee.transportOffice === "Yes" || employee.transportOffice === "No" ? employee.transportOffice : "");
  }, [employee?.id, employee?.pickupLocation, employee?.transportOffice]);

  const updateTransportFieldsMutation = useMutation({
    mutationFn: () => {
      if (!id || !transportOffice) throw new Error("Select Yes or No for Transport Office.");
      return employeesApi.updateTaskManagerTransportFields({ id, pickupLocation, transportOffice });
    },
    onSuccess: async ({ employee: updatedEmployee }) => {
      queryClient.setQueryData(["task-manager-employee", id, "details"], updatedEmployee);
      setIsEditingTransport(false);
      await queryClient.invalidateQueries({ queryKey: ["task-manager-employees"] });
    },
  });

  const cancelTransportEdit = () => {
    setPickupLocation(employee?.pickupLocation ?? "");
    setTransportOffice(employee?.transportOffice === "Yes" || employee?.transportOffice === "No" ? employee.transportOffice : "");
    setIsEditingTransport(false);
    updateTransportFieldsMutation.reset();
  };

  const employeeBasePath = location.pathname.startsWith("/super-admin")
    ? "/super-admin/employees"
    : "/employees";

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">

      {/* Header */}
      <div className="relative overflow-hidden rounded-2xl border border-blue-200/70 bg-gradient-to-br from-white via-blue-50/40 to-blue-50 px-5 py-6 shadow-sm sm:px-8 sm:py-7">
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <Link
              to={employeeBasePath}
              className="inline-flex items-center gap-2 rounded-lg text-sm font-semibold text-blue-700 transition hover:text-blue-900 hover:underline"
            >
              <ArrowLeft size={16} />
              Back to employees
            </Link>

            <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-blue-600/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-blue-700 ring-1 ring-inset ring-blue-600/20">
              TaskManager Employee Profile
            </span>

            <h1 className="mt-2 break-words text-2xl font-bold tracking-tight text-blue-950 sm:text-3xl">
              {employee?.realName || "Employee details"}
            </h1>
          </div>

          {employee && (
            <span
              className={`inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ring-1 ring-inset ${
                employee.isActive === undefined
                  ? "bg-slate-50 text-slate-600 ring-slate-200"
                  : employee.isActive
                    ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                    : "bg-red-50 text-red-700 ring-red-200"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  employee.isActive === undefined
                    ? "bg-slate-400"
                    : employee.isActive
                      ? "bg-emerald-500"
                      : "bg-red-500"
                }`}
              />
              {employee.isActive === undefined
                ? "Unknown"
                : employee.isActive
                  ? "Active"
                  : "Inactive"}
            </span>
          )}
        </div>
      </div>

      {/* Loading */}
      {employeeQuery.isLoading && (
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500 shadow-sm">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600" />
          Loading employee...
        </div>
      )}

      {/* Error */}
      {employeeQuery.isError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
          Could not load the employee profile.
          <p className="mt-1 text-xs font-normal">
            {employeeQuery.error instanceof Error
              ? employeeQuery.error.message
              : "Please try again later."}
          </p>
        </div>
      )}

      {/* Employee details */}
      {employee && (
        <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr] lg:gap-5">

          {/* Main information */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
                <UserRound size={16} />
              </span>
              <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                Personal Information
              </h2>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
              <DetailItem
                label="Employee ID"
                value={employee.empId}
              />

              <DetailItem
                label="Real Name"
                value={employee.realName}
              />

              <DetailItem
                label="Username"
                value={employee.username}
              />

              <DetailItem
                label="Pseudo Name"
                value={
                  typeof employee.pseudoName === "string" ? employee.pseudoName : "-"
                }
              />

              <DetailItem
                label="Date of Birth"
                value={formatDate(employee.dob)}
              />

              <DetailItem
                label="Date of Joining"
                value={formatDate(employee.dateOfJoining)}
              />

              <DetailItem
                label="Blood Group"
                value={employee.bloodGroup}
              />

              <DetailItem
                label="Department"
                value={employee.department}
              />

              <DetailItem
                label="Designation"
                value={employee.designation}
              />

              <DetailItem
                label="Employment Status"
                value={employee.employmentStatus}
              />

              <DetailItem
                label="Current Address"
                value={employee.currentAddress}
              />

              <DetailItem
                label="Permanent Address"
                value={employee.permanentAddress}
              />
            </div>
          </div>

          {/* Side information */}
          <div className="space-y-4 lg:space-y-5">

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900 sm:text-base">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
                  <CalendarClock size={16} />
                </span>
                Contact Information
              </div>

              <div className="mt-4 space-y-3 text-sm">
                <DetailItem
                  label="Personal Email"
                  value={employee.personalEmailId}
                  icon={<Mail size={16} />}
                />
                <DetailItem
                  label="Contact Number"
                  value={employee.contactNumber}
                  icon={<Phone size={16} />}
                />
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900 sm:text-base">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-600 text-white">
                    <MapPin size={16} />
                  </span>
                  Transport Information
                </div>
                {!isEditingTransport ? <button type="button" className="btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs" onClick={() => { updateTransportFieldsMutation.reset(); setIsEditingTransport(true); }}><Pencil size={14} /> Edit allowed fields</button> : null}
              </div>

              <div className="mt-4 space-y-3 text-sm">
                <DetailItem
                  label="Office Location"
                  value={employee.officeLocation}
                />

                {isEditingTransport ? <>
                  <label className="block rounded-lg border border-blue-200 bg-blue-50/40 p-3.5 sm:p-4">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600 sm:text-[11px]">Transport Office</span>
                    <select className="field mt-1.5" value={transportOffice} onChange={(event) => setTransportOffice(event.target.value as "" | "Yes" | "No")}>
                      <option value="">Select Yes or No</option>
                      <option value="Yes">Yes</option>
                      <option value="No">No</option>
                    </select>
                  </label>
                  <label className="block rounded-lg border border-blue-200 bg-blue-50/40 p-3.5 sm:p-4">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600 sm:text-[11px]">Pickup Location</span>
                    <input className="field mt-1.5" value={pickupLocation} onChange={(event) => setPickupLocation(event.target.value)} maxLength={200} /></label>
                </> : <>
                  <DetailItem label="Transport Office" value={employee.transportOffice} />
                  <DetailItem label="Pickup Location" value={employee.pickupLocation} />
                </>}
                <DetailItem
                  label="Shift"
                  value={employee.shift}
                />
                <DetailItem
                  label="Shift Hours"
                  value={formatShiftHours(
                    employee.shiftStartHour,
                    employee.shiftEndHour,
                  )}
                />
              </div>
              {isEditingTransport ? <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
                {updateTransportFieldsMutation.isError ? <p className="text-sm font-medium text-red-700">{updateTransportFieldsMutation.error instanceof Error ? updateTransportFieldsMutation.error.message : "Could not save transport details."}</p> : null}
                <div className="flex flex-wrap justify-end gap-2">
                  <button type="button" className="btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs" onClick={cancelTransportEdit} disabled={updateTransportFieldsMutation.isPending}><X size={14} /> Cancel</button>
                  <button type="button" className="btn-primary inline-flex items-center gap-1.5 px-3 py-2 text-xs" onClick={() => updateTransportFieldsMutation.mutate()} disabled={updateTransportFieldsMutation.isPending || !pickupLocation.trim() || !transportOffice}>
                    {updateTransportFieldsMutation.isPending ? <><span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/50 border-t-white" /> Saving…</> : <><Save size={14} /> Save changes</>}
                  </button>
                </div>
              </div> : null}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

const formatDate = (value?: string) => {
  if (!value) {
    return "-";
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString(undefined, { timeZone: "UTC" });
};

const formatShiftHours = (start?: number, end?: number) => {
  if (
    start === undefined ||
    end === undefined ||
    !Number.isFinite(start) ||
    !Number.isFinite(end)
  ) {
    return "-";
  }

  const formatHour = (hour: number) => `${String(hour).padStart(2, "0")}:00`;
  return `${formatHour(start)} - ${formatHour(end)}`;
};

interface DetailItemProps {
  label: string;
  value?: string | number | null;
  icon?: ReactNode;
}

const DetailItem = ({ label, value, icon }: DetailItemProps) => (
  <div className="group rounded-lg border border-slate-200 bg-slate-50/60 p-3.5 transition-colors hover:border-blue-200 hover:bg-blue-50/40 sm:p-4">
    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 sm:text-[11px]">
      {label}
    </p>

    <div className="mt-1.5 flex items-center gap-2 text-sm font-semibold text-slate-900">
      {icon && (
        <span className="shrink-0 text-slate-400">
          {icon}
        </span>
      )}

      <span className="break-words">
        {value !== undefined && value !== null && value !== ""
          ? String(value)
          : "-"}
      </span>
    </div>
  </div>
);
