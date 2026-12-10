import { baseApi } from "@/store/api/baseApi";

interface MachineLifecycleRequest {
    machineId: string;
    body?: Record<string, unknown>;
}

type MachineLifecycleResponse = Record<string, unknown>;

export const machineLifecycleApi = baseApi.injectEndpoints({

    endpoints: (builder) => ({

        // Start Machine

        startMachine: builder.mutation<
            MachineLifecycleResponse,
            MachineLifecycleRequest
        >({
            query: ({ machineId, body }) => ({
                url: `instabox/machines/${machineId}/start`,
                method: "POST",
                body: body ?? {},
            }),

            invalidatesTags: (_result, error, { machineId }) =>
                error ? [] : [
                    { type: "Machine", id: machineId },
                    { type: "Machine", id: "LIST" },
                ],
        }),

        // Stop Machine

        stopMachine: builder.mutation<
            MachineLifecycleResponse,
            MachineLifecycleRequest
        >({
            query: ({ machineId, body }) => ({
                url: `instabox/machines/${machineId}/stop`,
                method: "POST",
                body: body ?? {},
            }),

            invalidatesTags: (_result, error, { machineId }) =>
                error ? [] : [
                    { type: "Machine", id: machineId },
                    { type: "Machine", id: "LIST" },
                ],
        }),

        // Suspend Machine

        suspendMachine: builder.mutation<
            MachineLifecycleResponse,
            string
        >({
            query: (machineId) => ({
                url: `instabox/machines/${machineId}/suspend`,
                method: "POST",
            }),

            invalidatesTags: (_result, error, machineId) =>
                error ? [] : [
                    { type: "Machine", id: machineId },
                    { type: "Machine", id: "LIST" },
                ],
        }),

        // Resume Machine

        resumeMachine: builder.mutation<
            MachineLifecycleResponse,
            string
        >({
            query: (machineId) => ({
                url: `instabox/machines/${machineId}/resume`,
                method: "POST",
            }),

            invalidatesTags: (_result, error, machineId) =>
                error ? [] : [
                    { type: "Machine", id: machineId },
                    { type: "Machine", id: "LIST" },
                ],
        }),

    }),

});

export const {
    useStartMachineMutation,
    useStopMachineMutation,
    useSuspendMachineMutation,
    useResumeMachineMutation,
} = machineLifecycleApi;