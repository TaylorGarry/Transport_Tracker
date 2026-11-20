import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  Search,
  UserRound,
  Eye,
  ChevronLeft,
  ChevronRight,
  UsersRound,
  UserRoundCheck,
  UserRoundX,
  Building2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { employeesApi } from "./employeesApi";

const PAGE_SIZE = 20;

export const EmployeeManagementPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"active" | "inactive" | "">("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [search, status]);

  const taskManagerEmployeesQuery = useQuery({
  queryKey: [
    "task-manager-employees",
    { search, status, page, limit: PAGE_SIZE },
  ],
  queryFn: () =>
    employeesApi.listTaskManager({
      search,
      status,
      page,
      limit: PAGE_SIZE,
    }),
  // 👇 keeps the previous page's data (and therefore `pages`) stable
  // while the next page is being fetched — prevents the clamp from
  // firing with a stale/undefined `totalPages`.
  placeholderData: keepPreviousData,
});

const taskManagerSummaryQuery = useQuery({
  queryKey: ["task-manager-employee-summary"],
  queryFn: () => employeesApi.taskManagerSummary(),
});

const taskManagerEmployees = taskManagerEmployeesQuery.data?.items ?? [];
const taskManagerSummary = taskManagerSummaryQuery.data;
const total = taskManagerEmployeesQuery.data?.pagination.total ?? 0;

// Only trust `pages` when we actually have a response for the current key.
// Do NOT fall back to `1` here — a missing value should mean "unknown",
// not "one page", otherwise the clamp below can force `page` back to 1.
const rawPages = taskManagerEmployeesQuery.data?.pagination.pages;
const totalPages = Math.max(1, rawPages ?? page);

// Guard: only clamp when we have real data AND the user is past the last page.
useEffect(() => {
  if (rawPages !== undefined && page > rawPages) {
    setPage(rawPages);
  }
}, [page, rawPages]);

const pageWindowStart = Math.max(1, Math.min(page - 2, totalPages - 4));
const visiblePages = Array.from(
  { length: Math.min(5, totalPages) },
  (_, index) => pageWindowStart + index,
).filter((pageNumber) => pageNumber <= totalPages);

  const employeeBasePath = location.pathname.startsWith("/super-admin")
    ? "/super-admin/employees"
    : "/employees";

  return (
    <section className="employee-management-page mx-auto w-full max-w-7xl space-y-5 px-4 py-6 sm:space-y-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Header — gradient banner with decorative blobs */}
      <div className="relative overflow-hidden rounded-2xl border border-blue-200/70 bg-gradient-to-br from-white via-blue-50/40 to-blue-50 px-5 py-6 shadow-sm sm:px-8 sm:py-7">
        <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-blue-200/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-10 h-40 w-40 rounded-full bg-sky-200/30 blur-3xl" />

        <div className="relative min-w-0">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-600/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-blue-700 ring-1 ring-inset ring-blue-600/20 sm:text-[11px]">
            Administration
          </span>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-blue-950 sm:text-3xl">
            Employee Management
          </h1>
          <p className="mt-1.5 max-w-2xl text-xs font-medium leading-relaxed text-blue-800/90 sm:text-sm">
            Centralized employee directory powered by TaskManager. Browse,
            search, and view employee profiles.
          </p>
        </div>
      </div>

      {/* Summary cards — TaskManager only */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {[
          {
            label: "Total Employees",
            value: taskManagerSummary?.total ?? "-",
            note: "All TaskManager users",
            Icon: UsersRound,
            tone: "blue",
          },
          {
            label: "Active Employees",
            value: taskManagerSummary?.active ?? "-",
            note: taskManagerSummary
              ? `${Math.round(
                  (taskManagerSummary.active /
                    Math.max(taskManagerSummary.total, 1)) *
                    100,
                )}% of total`
              : "All employees",
            Icon: UserRoundCheck,
            tone: "green",
          },
          {
            label: "Inactive Employees",
            value: taskManagerSummary?.inactive ?? "-",
            note: taskManagerSummary
              ? `${Math.round(
                  (taskManagerSummary.inactive /
                    Math.max(taskManagerSummary.total, 1)) *
                    100,
                )}% of total`
              : "All employees",
            Icon: UserRoundX,
            tone: "red",
          },
          {
            label: "Departments",
            value: taskManagerSummary?.departments ?? "-",
            note: "Across all departments",
            Icon: Building2,
            tone: "indigo",
          },
        ].map(({ label, value, note, Icon, tone }) => (
          <article
            key={label}
            className="group relative overflow-hidden rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md sm:p-4"
          >
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-blue-50/0 to-blue-50/60 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
            <div className="relative flex items-center gap-2.5">
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white shadow-sm ring-1 ring-inset ring-white/20 ${
                  tone === "green"
                    ? "bg-gradient-to-br from-emerald-400 to-emerald-500 shadow-emerald-500/25"
                    : tone === "red"
                    ? "bg-gradient-to-br from-rose-400 to-rose-500 shadow-rose-500/25"
                    : tone === "indigo"
                    ? "bg-gradient-to-br from-indigo-400 to-indigo-500 shadow-indigo-500/25"
                    : "bg-gradient-to-br from-blue-400 to-blue-500 shadow-blue-500/25"
                }`}
              >
                <Icon size={17} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[10px] font-semibold uppercase tracking-wide text-slate-500 sm:text-[11px]">
                  {label}
                </p>
                <p className="text-lg font-bold leading-tight tracking-tight text-slate-900 sm:text-xl">
                  {value}
                </p>
              </div>
            </div>
            <p className="relative mt-1.5 truncate text-[10px] font-medium text-slate-500">
              {note}
            </p>
          </article>
        ))}
      </div>

      {/* Filter card */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-3 shadow-sm sm:p-4">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3 md:grid-cols-[minmax(220px,1fr)_180px_auto]">
          <div className="relative sm:col-span-2 md:col-span-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              size={16}
              aria-hidden="true"
            />
            <input
              type="search"
              className="field-search h-10 w-full text-xs font-medium sm:text-sm"
              placeholder="Search by ID, name, username, email, or department"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search employees"
            />
          </div>
          <label className="grid grid-cols-[auto_1fr] items-center gap-2 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            <span>Status</span>
            <select
              className="field h-10 border-slate-200 bg-white py-1 text-xs font-medium text-rail focus:border-blue-500 sm:text-sm"
              value={status}
              onChange={(event) =>
                setStatus(event.target.value as typeof status)
              }
            >
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </label>
          <button
            className="btn-secondary h-10 w-full px-3 text-xs font-semibold sm:w-auto sm:text-sm"
            onClick={() => {
              setSearch("");
              setStatus("");
            }}
          >
            Clear Filters
          </button>
        </div>
      </div>

      {/* Main table card */}
      <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm">
        {/* Desktop table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[1080px] text-left text-[11px] font-medium sm:text-xs">
            <thead className="border-b border-slate-200 bg-gradient-to-r from-blue-50 to-slate-50 text-[9px] font-bold uppercase tracking-wider text-blue-800 sm:text-[10px]">
              <tr>
                <th className="px-3 py-3 sm:px-4">Employee ID</th>
                <th className="px-3 py-3 sm:px-4">Name</th>
                <th className="px-3 py-3 sm:px-4">Username</th>
                <th className="px-3 py-3 sm:px-4">Department</th>
                <th className="px-3 py-3 sm:px-4">Designation</th>
                <th className="px-3 py-3 sm:px-4">Transport Office</th>
                <th className="px-3 py-3 sm:px-4">Pickup Location</th>
                <th className="px-3 py-3 sm:px-4">Office Location</th>
                <th className="px-3 py-3 sm:px-4">Account Type</th>
                <th className="px-3 py-3 sm:px-4">Status</th>
                <th className="px-3 py-3 text-right sm:px-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {taskManagerEmployeesQuery.isLoading ? (
                <tr>
                  <td
                    className="px-4 py-10 text-center text-sm text-slate-500"
                    colSpan={9}
                  >
                    <span className="inline-flex items-center gap-2">
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600" />
                      Loading employees...
                    </span>
                  </td>
                </tr>
              ) : taskManagerEmployeesQuery.isError ? (
                <tr>
                  <td
                    className="px-4 py-10 text-center text-sm font-medium text-red-600"
                    colSpan={9}
                  >
                    Could not load employees. Please try again later.
                  </td>
                </tr>
              ) : taskManagerEmployees.length === 0 ? (
                <tr>
                  <td
                    className="px-4 py-10 text-center text-sm text-slate-500"
                    colSpan={9}
                  >
                    No employees found.
                    {search || status
                      ? " Try adjusting your search or filters."
                      : " Employees will appear here once they are available in TaskManager."}
                  </td>
                </tr>
              ) : (
                taskManagerEmployees.map((employee) => (
                  <tr
                    key={employee.id}
                    className="align-middle transition-colors hover:bg-blue-50/50"
                  >
                    <td className="px-3 py-3 font-semibold text-slate-900 sm:px-4">
                      {employee.empId || "-"}
                    </td>
                    <td className="px-3 py-3 sm:px-4">
                      <p className="font-semibold text-slate-900">
                        {employee.realName || "-"}
                      </p>
                    </td>
                    <td className="px-3 py-3 text-slate-500 sm:px-4">
                      {employee.username || "-"}
                    </td>
                    <td className="px-3 py-3 text-slate-500 sm:px-4">
                      {employee.department || "-"}
                    </td>
                    <td className="px-3 py-3 text-slate-500 sm:px-4">
                      {employee.designation || "-"}
                    </td>
                    <td className="px-3 py-3 text-slate-500 sm:px-4">
                      {employee.transportOffice || "-"}
                    </td>
                    <td className="px-3 py-3 text-slate-500 sm:px-4">
                      {employee.pickupLocation || "-"}
                    </td>
                    <td className="px-3 py-3 text-slate-500 sm:px-4">
                      {employee.officeLocation || "-"}
                    </td>
                    <td className="px-3 py-3 sm:px-4">
                      <span className="inline-flex rounded-full bg-blue-50 px-2 py-1 text-[10px] font-bold text-blue-700 ring-1 ring-inset ring-blue-200 sm:text-xs">
                        {employee.accountType || "-"}
                      </span>
                    </td>
                    <td className="px-3 py-3 sm:px-4">
                      {employee.isActive === undefined ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 px-2.5 py-1 text-[10px] font-bold text-slate-600 ring-1 ring-inset ring-slate-200 sm:text-xs">
                          <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                          Unknown
                        </span>
                      ) : (
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ring-inset sm:text-xs ${
                            employee.isActive
                              ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                              : "bg-red-50 text-red-700 ring-red-200"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              employee.isActive ? "bg-emerald-500" : "bg-red-500"
                            }`}
                          />
                          {employee.isActive ? "Active" : "Inactive"}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 sm:px-4">
                      <div className="flex justify-end">
                        <button
                          className="btn-secondary px-2 py-1.5"
                          onClick={() =>
                            navigate(
                              `${employeeBasePath}/task-manager/${employee.id}`,
                            )
                          }
                          aria-label={`View ${employee.realName || employee.username || "employee"}`}
                        >
                          <Eye size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile cards */}
        <div className="space-y-3 p-4 md:hidden">
          {taskManagerEmployeesQuery.isLoading ? (
            <div className="flex items-center gap-2 rounded-lg border border-blue-100 bg-blue-50 p-4 text-sm font-medium text-slate-600">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600" />
              Loading employees...
            </div>
          ) : taskManagerEmployeesQuery.isError ? (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
              Could not load employees. Please try again later.
            </div>
          ) : taskManagerEmployees.length === 0 ? (
            <div className="rounded-lg border border-blue-100 bg-blue-50 p-4 text-sm font-medium text-slate-600">
              No employees found.
              {search || status
                ? " Try adjusting your search or filters."
                : " Employees will appear here once they are available in TaskManager."}
            </div>
          ) : (
            taskManagerEmployees.map((employee) => (
              <div
                key={employee.empId}
                className="group relative overflow-hidden rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all duration-300 hover:border-blue-300 hover:shadow-md"
              >
                <div className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-blue-500 to-blue-600" />

                <div className="flex items-start justify-between gap-3 pl-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-sm shadow-blue-500/25">
                        <UserRound size={16} />
                      </span>
                      <p className="break-words text-base font-bold text-slate-900">
                        {employee.realName || "-"}
                      </p>
                    </div>
                    <p className="mt-1.5 text-xs font-semibold text-slate-500">
                      {employee.empId || "-"}
                    </p>
                  </div>
                  {employee.isActive === undefined ? (
                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-slate-50 px-2.5 py-1 text-[10px] font-bold text-slate-600 ring-1 ring-inset ring-slate-200">
                      <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                      Unknown
                    </span>
                  ) : (
                    <span
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ring-inset ${
                        employee.isActive
                          ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                          : "bg-red-50 text-red-700 ring-red-200"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          employee.isActive ? "bg-emerald-500" : "bg-red-500"
                        }`}
                      />
                      {employee.isActive ? "Active" : "Inactive"}
                    </span>
                  )}
                </div>

                <div className="mt-3 grid gap-1.5 pl-2 text-xs font-medium text-slate-600">
                  <p className="break-words">
                    <span className="font-semibold text-slate-500">Username: </span>
                    {employee.username || "-"}
                  </p>
                  <p className="break-words">
                    <span className="font-semibold text-slate-500">Department: </span>
                    {employee.department || "-"}
                  </p>
                  <p className="break-words">
                    <span className="font-semibold text-slate-500">Designation: </span>
                    {employee.designation || "-"}
                  </p>
                  <p className="break-words">
                    <span className="font-semibold text-slate-500">Transport Office: </span>
                    {employee.transportOffice || "-"}
                  </p>
                  <p className="break-words">
                    <span className="font-semibold text-slate-500">Transport Office: </span>
                    {employee.pickupLocation || "-"}
                  </p>
                  <p className="break-words">
                    <span className="font-semibold text-slate-500">Office: </span>
                    {employee.officeLocation || "-"}
                  </p>
                  <p className="break-words">
                    <span className="font-semibold text-slate-500">Account Type: </span>
                    {employee.accountType || "-"}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap gap-2 pl-2">
                  <button
                    className="btn-secondary px-3 py-2 text-xs font-bold"
                    onClick={() =>
                      navigate(
                        `${employeeBasePath}/task-manager/${employee.id}`,
                      )
                    }
                  >
                    <Eye size={15} />
                    View
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Pagination card */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-3 shadow-sm sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <p className="text-xs font-medium text-slate-500 sm:text-sm">
          Showing {taskManagerEmployees.length ? (page - 1) * PAGE_SIZE + 1 : 0}-
          {Math.min(page * PAGE_SIZE, total)} of {total} employees
        </p>
        <div className="flex flex-wrap items-center gap-1">
          <button
            className="btn-secondary h-8 px-2"
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            disabled={page <= 1}
            aria-label="Previous page"
          >
            <ChevronLeft size={15} />
          </button>
          {visiblePages.map((pageNumber) => (
            <button
              key={pageNumber}
              className={
                pageNumber === page
                  ? "h-8 min-w-8 rounded-md bg-blue-600 px-2 text-xs font-bold text-white shadow-sm shadow-blue-500/30"
                  : "btn-secondary h-8 min-w-8 px-2 text-xs"
              }
              onClick={() => setPage(pageNumber)}
              aria-current={pageNumber === page ? "page" : undefined}
            >
              {pageNumber}
            </button>
          ))}
          <button
            className="btn-secondary h-8 px-2"
            onClick={() =>
              setPage((current) => Math.min(totalPages, current + 1))
            }
            disabled={page >= totalPages}
            aria-label="Next page"
          >
            <ChevronRight size={15} />
          </button>
          <span className="ml-1 text-[10px] text-slate-500 sm:text-xs">
            of {totalPages} pages
          </span>
        </div>
      </div>
    </section>
  );
};