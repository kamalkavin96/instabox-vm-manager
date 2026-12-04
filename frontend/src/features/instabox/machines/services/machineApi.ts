import { baseApi } from "@/store/api/baseApi";

import type { Machine } from "../types/machine.types";

export const machineApi = baseApi.injectEndpoints({

    endpoints: (builder) => ({

        getMachines: builder.query<Machine[], void>({

            query: () => "instabox/machines",

            providesTags: (result) =>
                result
                    ? [
                        ...result.map(({ id }) => ({
                            type: "Machine" as const,
                            id,
                        })),
                        {
                            type: "Machine" as const,
                            id: "LIST",
                        },
                    ]
                    : [
                        {
                            type: "Machine" as const,
                            id: "LIST",
                        },
                    ],
        }),

        getMachineById: builder.query<Machine, number>({

            query: (id) => `instabox/machines/${id}`,

            providesTags: (_result, _error, id) => [
                {
                    type: "Machine",
                    id,
                },
            ],
        }),

    }),
});

export const {
    useGetMachinesQuery,
    useGetMachineByIdQuery,
} = machineApi;