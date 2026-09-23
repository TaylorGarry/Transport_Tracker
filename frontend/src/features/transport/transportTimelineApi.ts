import { apiClient } from "../../api/client";
import type { Paginated, TransportTimelineRow } from "../../types/api";

export const transportTimelineApi = {
  list(params: { rosterDate?: string; page?: number; limit?: number }) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== "") query.set(key, String(value));
    });
    return apiClient<Paginated<TransportTimelineRow>>(`/transport/timeline?${query.toString()}`);
  },
};
