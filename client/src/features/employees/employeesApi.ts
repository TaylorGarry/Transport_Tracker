
import { apiClient } from "../../api/client";

import type {
  TaskManagerEmployee,
  TaskManagerEmployeeSummary,
  PaginatedTaskManagerEmployees,
} from "../../types/api";

export interface ListEmployeesParams {
  search?: string;
  status?: "active" | "inactive" | "";
  page?: number;
  limit?: number;
}

const toQueryString = (params: ListEmployeesParams) => {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      query.set(key, String(value));
    }
  });

  const value = query.toString();
  return value ? `?${value}` : "";
};

export const employeesApi = {
  myProfile() {
    return apiClient<{ employee: TaskManagerEmployee }>("/employees/me");
  },
  // GET /employees
  // List employees from TaskManager_dev
  listTaskManager(params: ListEmployeesParams) {
    return apiClient<PaginatedTaskManagerEmployees>(
      `/employees${toQueryString(params)}`
    );
  },

  async listAllActiveTaskManagerEmployees() {
    const firstPage = await this.listTaskManager({
      page: 1,
      limit: 100,
      status: "active",
    });
    if (firstPage.pagination.pages <= 1) {
      return firstPage;
    }

    const remainingPages = await Promise.all(
      Array.from({ length: firstPage.pagination.pages - 1 }, (_, index) =>
        this.listTaskManager({
          page: index + 2,
          limit: 100,
          status: "active",
        }),
      ),
    );

    return {
      ...firstPage,
      items: [
        ...firstPage.items,
        ...remainingPages.flatMap((page) => page.items),
      ],
    };
  },

  // GET /employees/summary
  // Get TaskManager employee statistics
  taskManagerSummary() {
    return apiClient<TaskManagerEmployeeSummary>(
      "/employees/summary"
    );
  },

  // GET /employees/:id
  // Get a specific TaskManager employee by MongoDB _id
  getTaskManager(id: string) {
    return apiClient<{ employee: TaskManagerEmployee }>(
      `/employees/${encodeURIComponent(id)}`
    );
  },

  updateTaskManagerTransportFields(payload: { id: string; pickupLocation: string; transportOffice: "Yes" | "No" }) {
    return apiClient<{ employee: TaskManagerEmployee }>(
      `/employees/${encodeURIComponent(payload.id)}/transport-fields`,
      {
        method: "PATCH",
        body: JSON.stringify({ pickupLocation: payload.pickupLocation, transportOffice: payload.transportOffice }),
      },
    );
  },
};
