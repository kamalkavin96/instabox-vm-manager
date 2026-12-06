import { baseApi } from "@/store/api/baseApi";

import type {
    HuggingFaceSpace,
    HuggingFaceSpaceIdentifier,
    SpaceMetadata,
} from "../types/space.types";

const BASE_URL = "/huggingface/spaces";

const accountPath = (accountId: string) =>
    `${BASE_URL}/account/${encodeURIComponent(accountId)}`;

const spacePath = ({
    accountId,
    owner,
    spaceName,
}: HuggingFaceSpaceIdentifier) =>
    `${accountPath(accountId)}/${encodeURIComponent(owner)}/${encodeURIComponent(spaceName)}`;

const accountTag = (accountId: string) =>
    `ACCOUNT:${accountId}`;

const spaceTag = ({
    accountId,
    owner,
    spaceName,
}: HuggingFaceSpaceIdentifier) =>
    `SPACE:${accountId}:${owner}/${spaceName}`;

export const huggingFaceSpaceApi = baseApi
    .enhanceEndpoints({
        addTagTypes: ["HuggingFaceSpace"],
    })
    .injectEndpoints({
        endpoints: (builder) => ({

            // Get all Spaces from PostgreSQL

            getHuggingFaceSpaces: builder.query<
                HuggingFaceSpace[],
                void
            >({
                query: () => BASE_URL,

                providesTags: [
                    {
                        type: "HuggingFaceSpace",
                        id: "LIST",
                    },
                ],
            }),

            // Get Spaces belonging to an account

            getHuggingFaceSpacesByAccount: builder.query<
                HuggingFaceSpace[],
                string
            >({
                query: (accountId) => accountPath(accountId),

                providesTags: (_result, _error, accountId) => [
                    {
                        type: "HuggingFaceSpace",
                        id: accountTag(accountId),
                    },
                ],
            }),

            // Get individual Space

            getHuggingFaceSpace: builder.query<
                HuggingFaceSpace,
                HuggingFaceSpaceIdentifier
            >({
                query: spacePath,

                providesTags: (_result, _error, args) => [
                    {
                        type: "HuggingFaceSpace",
                        id: spaceTag(args),
                    },
                    {
                        type: "HuggingFaceSpace",
                        id: accountTag(args.accountId),
                    },
                ],
            }),

            // Synchronize all account Spaces from source

            syncHuggingFaceSpaces: builder.mutation<
                HuggingFaceSpace[],
                string
            >({
                query: (accountId) => ({
                    url: `${accountPath(accountId)}/sync`,
                    method: "POST",
                }),

                invalidatesTags: (_result, error, accountId) =>
                    error
                        ? []
                        : [
                              {
                                  type: "HuggingFaceSpace",
                                  id: "LIST",
                              },
                              {
                                  type: "HuggingFaceSpace",
                                  id: accountTag(accountId),
                              },
                          ],
            }),

            // Synchronize individual Space from source

            syncHuggingFaceSpace: builder.mutation<
                HuggingFaceSpace,
                HuggingFaceSpaceIdentifier
            >({
                query: (args) => ({
                    url: `${spacePath(args)}/sync`,
                    method: "POST",
                }),

                invalidatesTags: (_result, error, args) =>
                    error
                        ? []
                        : [
                              {
                                  type: "HuggingFaceSpace",
                                  id: "LIST",
                              },
                              {
                                  type: "HuggingFaceSpace",
                                  id: accountTag(args.accountId),
                              },
                              {
                                  type: "HuggingFaceSpace",
                                  id: spaceTag(args),
                              },
                          ],
            }),

            // Complete repository metadata

            getHuggingFaceSpaceMetadata: builder.query<
                SpaceMetadata | null,
                HuggingFaceSpaceIdentifier
            >({
                query: (args) => `${spacePath(args)}/details`,

                providesTags: (_result, _error, args) => [
                    {
                        type: "HuggingFaceSpace",
                        id: spaceTag(args),
                    },
                    {
                        type: "HuggingFaceSpace",
                        id: accountTag(args.accountId),
                    },
                ],
            }),

            // Complete runtime metadata

            getHuggingFaceSpaceRuntime: builder.query<
                SpaceMetadata | null,
                HuggingFaceSpaceIdentifier
            >({
                query: (args) => `${spacePath(args)}/runtime`,

                providesTags: (_result, _error, args) => [
                    {
                        type: "HuggingFaceSpace",
                        id: spaceTag(args),
                    },
                    {
                        type: "HuggingFaceSpace",
                        id: accountTag(args.accountId),
                    },
                ],
            }),
        }),

        overrideExisting: false,
    });

export const {
    useGetHuggingFaceSpacesQuery,
    useGetHuggingFaceSpacesByAccountQuery,
    useGetHuggingFaceSpaceQuery,
    useSyncHuggingFaceSpacesMutation,
    useSyncHuggingFaceSpaceMutation,
    useGetHuggingFaceSpaceMetadataQuery,
    useGetHuggingFaceSpaceRuntimeQuery,
} = huggingFaceSpaceApi;