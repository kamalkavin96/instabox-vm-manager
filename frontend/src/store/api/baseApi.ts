import {
  createApi,
  fetchBaseQuery,
} from "@reduxjs/toolkit/query/react";

import { API_BASE_URL } from "@/config/apiConfig";

export const baseApi = createApi({

  reducerPath: "api",

  baseQuery: fetchBaseQuery({
    baseUrl: API_BASE_URL,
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
  ],

  endpoints: () => ({}),

});