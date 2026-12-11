import { baseApi } from "@/store/api/baseApi";

import type {
    Organization,
    CreateOrganizationRequest,
    UpdateOrganizationNameRequest,
    SyncOrganizationRequest,
} from "../types/organization.types";

const ORGANIZATIONS_URL = "instabox/organizations";

export const organizationApi = baseApi.injectEndpoints({

    endpoints: (builder) => ({

        getOrganizations: builder.query<Organization[], void>({
            query: () => ORGANIZATIONS_URL,
            transformResponse: (response: Organization[]) =>
                Array.isArray(response) ? response : [],
            providesTags: (result) => [
                { type: "Organization", id: "LIST" },
                ...(result ?? []).map((organization) => ({
                    type: "Organization" as const,
                    id: organization.id,
                })),
            ],
        }),

        syncOrganizations: builder.mutation<Organization[], void>({
            query: () => ({
                url: `${ORGANIZATIONS_URL}/sync-all`,
                method: "POST",
            }),

            transformResponse: (response: Organization[]) =>
                Array.isArray(response) ? response : [],

            invalidatesTags: ["Organization", "Machine"],
        }),

        createOrganization: builder.mutation<Organization, CreateOrganizationRequest>({
            query: (body) => ({ url: ORGANIZATIONS_URL, method: "POST", body, }),
            invalidatesTags: (_result, error) => error ? [] : ["Organization", "Machine"],
        }),

        updateOrganization: builder.mutation<Organization, UpdateOrganizationNameRequest>({
            query: ({ organizationId, organizationName }) => ({
                url: `${ORGANIZATIONS_URL}/name/${organizationId}`,
                method: "PUT",
                body: { organizationName },
            }),
            invalidatesTags: (_result, error, { organizationId }) =>
                error ? [] : [{ type: "Organization", organizationId }],
        }),

        syncOrganizationMachines: builder.mutation<Organization, SyncOrganizationRequest>({
            query: ({ id, apiKey }) => ({
                url: `${ORGANIZATIONS_URL}/${id}/sync`,
                method: "POST",
                body: { apiKey },
            }),
            invalidatesTags: (_result, error) => error ? [] : ["Organization", "Machine"],
        }),

        deleteOrganization: builder.mutation<void, string>({
            query: (orgId) => ({
                url: `${ORGANIZATIONS_URL}/${orgId}`,
                method: "DELETE",
            }),
            invalidatesTags: (_result, error) => error ? [] : ["Organization", "Machine"],
        }),
    }),
    overrideExisting: false,
});

export const {
    useGetOrganizationsQuery,
    useSyncOrganizationsMutation,
    useCreateOrganizationMutation,
    useUpdateOrganizationMutation,
    useSyncOrganizationMachinesMutation,
    useDeleteOrganizationMutation,
} = organizationApi;