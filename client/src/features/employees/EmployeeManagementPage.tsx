// import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
// import {
//   Edit3,
//   Plus,
//   Search,
//   ToggleLeft,
//   ToggleRight,
//   UserRound,
//   Eye,
//   ChevronLeft,
//   ChevronRight,
// } from "lucide-react";
// import { useEffect, useState } from "react";
// import { useLocation, useNavigate } from "react-router-dom";
// import { ApiClientError } from "../../api/client";
// import { employeesApi, type EmployeePayload } from "./employeesApi";
// import { EmployeeFormModal } from "./EmployeeFormModal";
// import type { Employee } from "../../types/api";

// const PAGE_SIZE = 10;

// export const EmployeeManagementPage = () => {
//   const queryClient = useQueryClient();
//   const navigate = useNavigate();
//   const location = useLocation();
//   const [search, setSearch] = useState("");
//   const [status, setStatus] = useState<"active" | "inactive" | "">("");
//   const [page, setPage] = useState(1);
//   const [showCreate, setShowCreate] = useState(false);
//   const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
//   const [pageError, setPageError] = useState<string | null>(null);

//   useEffect(() => {
//     setPage(1);
//   }, [search, status]);

//   const employeesQuery = useQuery({
//     queryKey: ["employees", { search, status, page, limit: PAGE_SIZE }],
//     queryFn: () => employeesApi.list({ search, status, page, limit: PAGE_SIZE }),
//   });

//   const invalidateEmployees = () => queryClient.invalidateQueries({ queryKey: ["employees"] });

//   const createMutation = useMutation({
//     mutationFn: (payload: EmployeePayload) => employeesApi.create(payload),
//     onSuccess: () => {
//       setShowCreate(false);
//       setPageError(null);
//       void invalidateEmployees();
//     },
//   });

//   const updateMutation = useMutation({
//     mutationFn: ({ id, payload }: { id: string; payload: Partial<EmployeePayload> }) =>
//       employeesApi.update(id, payload),
//     onSuccess: () => {
//       setEditingEmployee(null);
//       setPageError(null);
//       void invalidateEmployees();
//     },
//   });

//   const statusMutation = useMutation({
//     mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => employeesApi.updateStatus(id, isActive),
//     onSuccess: () => void invalidateEmployees(),
//     onError: (error) => {
//       setPageError(error instanceof ApiClientError ? error.message : "Unable to update employee status.");
//     },
//   });

//   const employees = employeesQuery.data?.items ?? [];
//   const totalPages = employeesQuery.data?.pagination.pages ?? 1;
//   const employeeBasePath = location.pathname.startsWith("/super-admin") ? "/super-admin/employees" : "/employees";

//   return (
//     <section className="space-y-5">
//       <div className="relative overflow-hidden rounded-xl bg-cargo px-6 py-6 text-white shadow-panel">
//         <div className="absolute -right-10 -top-14 h-44 w-44 rounded-full bg-white/10" />
//         <div className="absolute -bottom-20 right-36 h-40 w-40 rounded-full border-[20px] border-white/10" />
//         <div className="relative flex flex-col justify-between gap-4 md:flex-row md:items-end">
//           <div>
//           <p className="text-sm font-bold uppercase tracking-[0.18em] text-white/75">Administration</p>
//           <h1 className="mt-2 text-3xl font-bold">Employee management</h1>
//           <p className="mt-2 max-w-2xl text-base font-bold text-white/80">
//             Create employee profiles, keep employee IDs stable, and maintain the identifiers used for future roster matching.
//           </p>
//           </div>
//           <button
//             className="inline-flex items-center gap-2 rounded-md bg-white px-4 py-2.5 text-sm font-bold text-cargo shadow-sm transition hover:bg-mist"
//             onClick={() => {
//               setPageError(null);
//               setShowCreate(true);
//             }}
//           >
//             <Plus size={17} />
//             Add Employee
//           </button>
//         </div>
//       </div>

//       <div className="rounded-xl border border-cargo/15 bg-white p-4 shadow-sm">
//         <div className="grid gap-3 md:grid-cols-[1fr_200px]">
//           <div className="relative">
//             <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-cargo" size={17} />
//             <input
//               className="field border-cargo/20 bg-mist pl-10 focus:border-cargo text-base font-bold"
//               placeholder="Search by ID, name, pseudo name, email, or phone"
//               value={search}
//               onChange={(event) => setSearch(event.target.value)}
//             />
//           </div>
//           <select className="field border-cargo/20 bg-mist font-bold text-rail focus:border-cargo text-base" value={status} onChange={(event) => setStatus(event.target.value as typeof status)}>
//             <option value="">All statuses</option>
//             <option value="active">Active</option>
//             <option value="inactive">Inactive</option>
//           </select>
//         </div>
//       </div>

//       {pageError ? (
//         <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">{pageError}</div>
//       ) : null}

//       <div className="overflow-hidden rounded-xl border border-cargo/15 bg-white shadow-sm">
//         <div className="hidden overflow-x-auto md:block">
//           <table className="w-full min-w-[1100px] text-left text-base font-bold">
//             <thead className="border-b border-cargo/15 bg-cargo/10 text-sm uppercase tracking-wide text-cargo font-bold">
//               <tr>
//                 <th className="px-4 py-3 font-bold">Employee ID</th>
//                 <th className="px-4 py-3 font-bold">Name</th>
//                 <th className="px-4 py-3 font-bold">Pseudo Name</th>
//                 <th className="px-4 py-3 font-bold">Email</th>
//                 <th className="px-4 py-3 font-bold">Phone</th>
//                 <th className="px-4 py-3 font-bold">Department</th>
//                 <th className="px-4 py-3 font-bold">Designation</th>
//                 <th className="px-4 py-3 font-bold">Status</th>
//                 <th className="px-4 py-3 text-right font-bold">Actions</th>
//               </tr>
//             </thead>
//             <tbody className="divide-y divide-line">
//               {employeesQuery.isLoading ? (
//                 <tr>
//                   <td className="px-4 py-8 text-center text-steel" colSpan={9}>
//                     Loading employees...
//                   </td>
//                 </tr>
//               ) : employees.length === 0 ? (
//                 <tr>
//                   <td className="px-4 py-8 text-center text-steel" colSpan={9}>
//                     No employees found. Create your first employee to get started.
//                   </td>
//                 </tr>
//               ) : (
//                 employees.map((employee) => (
//                   <tr key={employee.id} className="align-middle transition-colors hover:bg-cargo/[0.035]">
//                     <td className="px-4 py-3 font-bold text-ink">{employee.employeeId}</td>
//                     <td className="px-4 py-3">
//                       <p className="font-bold text-ink text-base">{employee.name}</p>
//                     </td>
//                     <td className="px-4 py-3 font-bold text-steel">{employee.pseudoName}</td>
//                     <td className="px-4 py-3 font-bold text-steel">{employee.email}</td>
//                     <td className="px-4 py-3 font-bold text-steel">{employee.phone ?? "-"}</td>
//                     <td className="px-4 py-3 font-bold text-steel">{employee.department ?? "-"}</td>
//                     <td className="px-4 py-3 font-bold text-steel">{employee.designation ?? "-"}</td>
//                     <td className="px-4 py-3">
//                       <span
//                         className={`rounded-full px-2 py-1 text-sm font-bold ${
//                           employee.isActive ? "bg-cargo/10 text-cargo" : "bg-red-50 text-red-700"
//                         }`}
//                       >
//                         {employee.isActive ? "Active" : "Inactive"}
//                       </span>
//                     </td>
//                     <td className="px-4 py-3">
//                       <div className="flex justify-end gap-2">
//                         <button
//                           className="btn-secondary px-2"
//                           onClick={() => navigate(`${employeeBasePath}/${employee.id}`)}
//                           aria-label={`View ${employee.name}`}
//                         >
//                           <Eye size={16} />
//                         </button>
//                         <button
//                           className="btn-secondary px-2"
//                           onClick={() => {
//                             setPageError(null);
//                             setEditingEmployee(employee);
//                           }}
//                           aria-label={`Edit ${employee.name}`}
//                         >
//                           <Edit3 size={16} />
//                         </button>
//                         <button
//                           className={employee.isActive ? "btn-danger px-2" : "btn-secondary px-2"}
//                           onClick={() => {
//                             const confirmed = window.confirm(
//                               employee.isActive
//                                 ? `Deactivate ${employee.name}?`
//                                 : `Activate ${employee.name}?`,
//                             );
//                             if (confirmed) {
//                               statusMutation.mutate({ id: employee.id, isActive: !employee.isActive });
//                             }
//                           }}
//                           aria-label={employee.isActive ? `Deactivate ${employee.name}` : `Activate ${employee.name}`}
//                         >
//                           {employee.isActive ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
//                         </button>
//                       </div>
//                     </td>
//                   </tr>
//                 ))
//               )}
//             </tbody>
//           </table>
//         </div>

//         <div className="space-y-3 p-4 md:hidden">
//           {employeesQuery.isLoading ? (
//             <div className="rounded-md border border-line bg-mist p-4 text-sm font-bold text-steel">Loading employees...</div>
//           ) : employees.length === 0 ? (
//             <div className="rounded-md border border-line bg-mist p-4 text-sm font-bold text-steel">
//               No employees found. Create your first employee to get started.
//             </div>
//           ) : (
//             employees.map((employee) => (
//               <div key={employee.id} className="rounded-lg border border-cargo/15 border-l-4 border-l-cargo bg-white p-4 shadow-sm">
//                 <div className="flex items-start justify-between gap-3">
//                   <div>
//                     <div className="flex items-center gap-2">
//                       <UserRound size={18} className="text-cargo" />
//                       <p className="font-bold text-ink text-base">{employee.name}</p>
//                     </div>
//                     <p className="mt-1 text-sm font-bold text-steel">{employee.employeeId}</p>
//                   </div>
//                   <span
//                     className={`rounded-full px-2 py-1 text-sm font-bold ${
//                       employee.isActive ? "bg-cargo/10 text-cargo" : "bg-red-50 text-red-700"
//                     }`}
//                   >
//                     {employee.isActive ? "Active" : "Inactive"}
//                   </span>
//                 </div>
//                 <div className="mt-4 grid gap-2 text-sm font-bold text-steel">
//                   <p>{employee.pseudoName}</p>
//                   <p>{employee.email}</p>
//                   <p>{employee.phone ?? "-"}</p>
//                   <p>{employee.department ?? "-"}</p>
//                   <p>{employee.designation ?? "-"}</p>
//                 </div>
//                 <div className="mt-4 flex flex-wrap gap-2">
//                   <button
//                     className="btn-secondary px-3 py-2 font-bold"
//                     onClick={() => navigate(`${employeeBasePath}/${employee.id}`)}
//                   >
//                     <Eye size={16} />
//                     View
//                   </button>
//                   <button
//                     className="btn-secondary px-3 py-2 font-bold"
//                     onClick={() => {
//                       setPageError(null);
//                       setEditingEmployee(employee);
//                     }}
//                   >
//                     <Edit3 size={16} />
//                     Edit
//                   </button>
//                   <button
//                     className={employee.isActive ? "btn-danger px-3 py-2 font-bold" : "btn-secondary px-3 py-2 font-bold"}
//                     onClick={() => {
//                       const confirmed = window.confirm(
//                         employee.isActive ? `Deactivate ${employee.name}?` : `Activate ${employee.name}?`,
//                       );
//                       if (confirmed) {
//                         statusMutation.mutate({ id: employee.id, isActive: !employee.isActive });
//                       }
//                     }}
//                   >
//                     {employee.isActive ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
//                     {employee.isActive ? "Deactivate" : "Activate"}
//                   </button>
//                 </div>
//               </div>
//             ))
//           )}
//         </div>

//         {employeesQuery.error ? (
//           <div className="border-t border-line bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
//             Could not load employees. Check your token and API connection.
//           </div>
//         ) : null}
//       </div>

//       <div className="flex items-center justify-between gap-3 rounded-xl border border-cargo/15 bg-white px-4 py-3 shadow-sm">
//         <p className="rounded-full bg-cargo/10 px-3 py-1 text-sm font-bold text-cargo">
//           Page {employeesQuery.data?.pagination.page ?? 1} of {totalPages}
//         </p>
//         <div className="flex items-center gap-2">
//           <button className="btn-secondary px-3 py-2 font-bold" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1}>
//             <ChevronLeft size={16} />
//             Prev
//           </button>
//           <button
//             className="btn-secondary px-3 py-2 font-bold"
//             onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
//             disabled={page >= totalPages}
//           >
//             Next
//             <ChevronRight size={16} />
//           </button>
//         </div>
//       </div>

//       {showCreate ? (
//         <EmployeeFormModal
//           onClose={() => setShowCreate(false)}
//           onSubmit={async (payload) => {
//             await createMutation.mutateAsync(payload);
//           }}
//         />
//       ) : null}

//       {editingEmployee ? (
//         <EmployeeFormModal
//           employee={editingEmployee}
//           onClose={() => setEditingEmployee(null)}
//           onSubmit={async (payload) => {
//             await updateMutation.mutateAsync({ id: editingEmployee.id, payload });
//           }}
//         />
//       ) : null}
//     </section>
//   );
// };









import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Edit3,
  Plus,
  Search,
  ToggleLeft,
  ToggleRight,
  UserRound,
  Eye,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ApiClientError } from "../../api/client";
import { employeesApi, type EmployeePayload } from "./employeesApi";
import { EmployeeFormModal } from "./EmployeeFormModal";
import type { Employee } from "../../types/api";

const PAGE_SIZE = 10;

export const EmployeeManagementPage = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"active" | "inactive" | "">("");
  const [page, setPage] = useState(1);
  const [showCreate, setShowCreate] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [pageError, setPageError] = useState<string | null>(null);

  useEffect(() => {
    setPage(1);
  }, [search, status]);

  const employeesQuery = useQuery({
    queryKey: ["employees", { search, status, page, limit: PAGE_SIZE }],
    queryFn: () => employeesApi.list({ search, status, page, limit: PAGE_SIZE }),
  });

  const invalidateEmployees = () => queryClient.invalidateQueries({ queryKey: ["employees"] });

  const createMutation = useMutation({
    mutationFn: (payload: EmployeePayload) => employeesApi.create(payload),
    onSuccess: () => {
      setShowCreate(false);
      setPageError(null);
      void invalidateEmployees();
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<EmployeePayload> }) =>
      employeesApi.update(id, payload),
    onSuccess: () => {
      setEditingEmployee(null);
      setPageError(null);
      void invalidateEmployees();
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => employeesApi.updateStatus(id, isActive),
    onSuccess: () => void invalidateEmployees(),
    onError: (error) => {
      setPageError(error instanceof ApiClientError ? error.message : "Unable to update employee status.");
    },
  });

  const employees = employeesQuery.data?.items ?? [];
  const totalPages = employeesQuery.data?.pagination.pages ?? 1;
  const employeeBasePath = location.pathname.startsWith("/super-admin") ? "/super-admin/employees" : "/employees";

  return (
    <section className="space-y-5">
      {/* Header — light blue banner matching reference */}
      <div className="relative overflow-hidden rounded-xl border border-blue-200 bg-blue-50 px-6 py-6 text-blue-950 shadow-sm">
        <div className="relative flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">Administration</p>
            <h1 className="mt-2 text-3xl font-bold text-blue-950">Employee management</h1>
            <p className="mt-2 max-w-2xl text-sm font-bold text-blue-800">
              Create employee profiles, keep employee IDs stable, and maintain the identifiers used for future roster matching.
            </p>
          </div>
          <button
            className="inline-flex items-center gap-2 rounded-md bg-blue-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800"
            onClick={() => {
              setPageError(null);
              setShowCreate(true);
            }}
          >
            <Plus size={17} />
            Add Employee
          </button>
        </div>
      </div>

      {/* Filter card */}
      <div className="rounded-xl border border-blue-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-[1fr_200px]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-blue-700" size={17} />
            <input
              className="field border-blue-300 bg-blue-50 pl-10 focus:border-blue-500 text-base font-bold"
              placeholder="Search by ID, name, pseudo name, email, or phone"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <select className="field border-blue-300 bg-blue-50 font-bold text-rail focus:border-blue-500 text-base" value={status} onChange={(event) => setStatus(event.target.value as typeof status)}>
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>

      {pageError ? (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">{pageError}</div>
      ) : null}

      {/* Table card */}
      <div className="overflow-hidden rounded-xl border border-blue-200 bg-white shadow-sm">
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[1100px] text-left text-base font-bold">
            <thead className="border-b border-blue-100 bg-blue-50 text-xs uppercase tracking-wide text-blue-800 font-bold">
              <tr>
                <th className="px-4 py-3 font-bold">Employee ID</th>
                <th className="px-4 py-3 font-bold">Name</th>
                <th className="px-4 py-3 font-bold">Pseudo Name</th>
                <th className="px-4 py-3 font-bold">Email</th>
                <th className="px-4 py-3 font-bold">Phone</th>
                <th className="px-4 py-3 font-bold">Department</th>
                <th className="px-4 py-3 font-bold">Designation</th>
                <th className="px-4 py-3 font-bold">Status</th>
                <th className="px-4 py-3 text-right font-bold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-100">
              {employeesQuery.isLoading ? (
                <tr>
                  <td className="px-4 py-8 text-center text-steel" colSpan={9}>
                    Loading employees...
                  </td>
                </tr>
              ) : employees.length === 0 ? (
                <tr>
                  <td className="px-4 py-8 text-center text-steel" colSpan={9}>
                    No employees found. Create your first employee to get started.
                  </td>
                </tr>
              ) : (
                employees.map((employee) => (
                  <tr key={employee.id} className="align-middle transition-colors hover:bg-blue-50/60">
                    <td className="px-4 py-3 font-bold text-ink">{employee.employeeId}</td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-ink text-base">{employee.name}</p>
                    </td>
                    <td className="px-4 py-3 font-bold text-steel">{employee.pseudoName}</td>
                    <td className="px-4 py-3 font-bold text-steel">{employee.email}</td>
                    <td className="px-4 py-3 font-bold text-steel">{employee.phone ?? "-"}</td>
                    <td className="px-4 py-3 font-bold text-steel">{employee.department ?? "-"}</td>
                    <td className="px-4 py-3 font-bold text-steel">{employee.designation ?? "-"}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-1 text-sm font-bold ${
                          employee.isActive ? "bg-blue-100 text-blue-800" : "bg-red-50 text-red-700"
                        }`}
                      >
                        {employee.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <button
                          className="btn-secondary px-2"
                          onClick={() => navigate(`${employeeBasePath}/${employee.id}`)}
                          aria-label={`View ${employee.name}`}
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          className="btn-secondary px-2"
                          onClick={() => {
                            setPageError(null);
                            setEditingEmployee(employee);
                          }}
                          aria-label={`Edit ${employee.name}`}
                        >
                          <Edit3 size={16} />
                        </button>
                        <button
                          className={employee.isActive ? "btn-danger px-2" : "btn-secondary px-2"}
                          onClick={() => {
                            const confirmed = window.confirm(
                              employee.isActive
                                ? `Deactivate ${employee.name}?`
                                : `Activate ${employee.name}?`,
                            );
                            if (confirmed) {
                              statusMutation.mutate({ id: employee.id, isActive: !employee.isActive });
                            }
                          }}
                          aria-label={employee.isActive ? `Deactivate ${employee.name}` : `Activate ${employee.name}`}
                        >
                          {employee.isActive ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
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
          {employeesQuery.isLoading ? (
            <div className="rounded-md border border-blue-100 bg-blue-50 p-4 text-sm font-bold text-steel">Loading employees...</div>
          ) : employees.length === 0 ? (
            <div className="rounded-md border border-blue-100 bg-blue-50 p-4 text-sm font-bold text-steel">
              No employees found. Create your first employee to get started.
            </div>
          ) : (
            employees.map((employee) => (
              <div key={employee.id} className="rounded-lg border border-blue-200 border-l-4 border-l-blue-700 bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <UserRound size={18} className="text-blue-700" />
                      <p className="font-bold text-ink text-base">{employee.name}</p>
                    </div>
                    <p className="mt-1 text-sm font-bold text-steel">{employee.employeeId}</p>
                  </div>
                  <span
                    className={`rounded-full px-2 py-1 text-sm font-bold ${
                      employee.isActive ? "bg-blue-100 text-blue-800" : "bg-red-50 text-red-700"
                    }`}
                  >
                    {employee.isActive ? "Active" : "Inactive"}
                  </span>
                </div>
                <div className="mt-4 grid gap-2 text-sm font-bold text-steel">
                  <p>{employee.pseudoName}</p>
                  <p>{employee.email}</p>
                  <p>{employee.phone ?? "-"}</p>
                  <p>{employee.department ?? "-"}</p>
                  <p>{employee.designation ?? "-"}</p>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    className="btn-secondary px-3 py-2 font-bold"
                    onClick={() => navigate(`${employeeBasePath}/${employee.id}`)}
                  >
                    <Eye size={16} />
                    View
                  </button>
                  <button
                    className="btn-secondary px-3 py-2 font-bold"
                    onClick={() => {
                      setPageError(null);
                      setEditingEmployee(employee);
                    }}
                  >
                    <Edit3 size={16} />
                    Edit
                  </button>
                  <button
                    className={employee.isActive ? "btn-danger px-3 py-2 font-bold" : "btn-secondary px-3 py-2 font-bold"}
                    onClick={() => {
                      const confirmed = window.confirm(
                        employee.isActive ? `Deactivate ${employee.name}?` : `Activate ${employee.name}?`,
                      );
                      if (confirmed) {
                        statusMutation.mutate({ id: employee.id, isActive: !employee.isActive });
                      }
                    }}
                  >
                    {employee.isActive ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
                    {employee.isActive ? "Deactivate" : "Activate"}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {employeesQuery.error ? (
          <div className="border-t border-blue-100 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
            Could not load employees. Check your token and API connection.
          </div>
        ) : null}
      </div>

      {/* Pagination card */}
      <div className="flex items-center justify-between gap-3 rounded-xl border border-blue-200 bg-white px-4 py-3 shadow-sm">
        <p className="rounded-full bg-blue-100 px-3 py-1 text-sm font-bold text-blue-800">
          Page {employeesQuery.data?.pagination.page ?? 1} of {totalPages}
        </p>
        <div className="flex items-center gap-2">
          <button className="btn-secondary px-3 py-2 font-bold" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1}>
            <ChevronLeft size={16} />
            Prev
          </button>
          <button
            className="btn-secondary px-3 py-2 font-bold"
            onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
            disabled={page >= totalPages}
          >
            Next
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {showCreate ? (
        <EmployeeFormModal
          onClose={() => setShowCreate(false)}
          onSubmit={async (payload) => {
            await createMutation.mutateAsync(payload);
          }}
        />
      ) : null}

      {editingEmployee ? (
        <EmployeeFormModal
          employee={editingEmployee}
          onClose={() => setEditingEmployee(null)}
          onSubmit={async (payload) => {
            await updateMutation.mutateAsync({ id: editingEmployee.id, payload });
          }}
        />
      ) : null}
    </section>
  );
};