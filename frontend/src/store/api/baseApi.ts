import {
  createApi,
  fetchBaseQuery,
} from "@reduxjs/toolkit/query/react";

import { API_BASE_URL } from "@/config/apiConfig";
import { authFetch } from "@/features/auth/api/authTransport";

export const baseApi = createApi({

  reducerPath: "api",

  baseQuery: fetchBaseQuery({
    baseUrl: API_BASE_URL,
    fetchFn: authFetch,
  }),

  tagTypes: [
    "Machine",
    "Organization",
    "Port",
    "Docker",
    "CloudflareAccount",
    "CloudflareWorker",
    "HuggingFaceBucket",
    "FileManager",
    "DashboardInventory",
  ],

  endpoints: () => ({}),

});