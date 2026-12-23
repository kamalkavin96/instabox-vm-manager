import { baseApi } from '@/store/api/baseApi';

import type { MachinePort, AddPortRequest, DeletePortRequest, RenamePortRequest } from '../types/port.types';

type PortsResponse = MachinePort[] | { data: MachinePort[] };

export const portApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAllMachinePorts: builder.query<MachinePort[], void>({
      query: () => ({
        url: '/machines/ports',
        method: 'GET',
      }),

      transformResponse: (response: PortsResponse) => {
        const ports = Array.isArray(response) ? response : response?.data;

        if (!Array.isArray(ports)) {
          throw new Error('Invalid ports API response');
        }

        return ports;
      },

      providesTags: [{ type: 'Port', id: 'LIST' }],
    }),

    addMachinePort: builder.mutation<unknown, AddPortRequest>({
      query: ({ machineId, portNumber, name }) => ({
        url: `/machines/${encodeURIComponent(machineId)}/ports`,
        method: 'POST',
        body: { port: portNumber, name },
      }),
      invalidatesTags: (_result, error) =>
        error ? [] : [{ type: 'Port', id: 'LIST' }],
    }),

    deleteMachinePort: builder.mutation<void, DeletePortRequest>({
      query: ({ machineId, portId }) => ({
        url: `/machines/${encodeURIComponent(machineId)}/ports/${encodeURIComponent(portId)}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, error) =>
        error ? [] : [{ type: 'Port', id: 'LIST' }],
    }),

    renameMachinePort: builder.mutation<unknown, RenamePortRequest>({
      query: ({ machineId, portNumber, name, rotateToken }) => ({
        url: `/machines/${encodeURIComponent(machineId)}/ports`,
        method: 'PUT',
        body: {
          port: portNumber,
          name,
          rotateToken,
        },
      }),

      invalidatesTags: (_result, error) =>
        error ? [] : [{ type: 'Port', id: 'LIST' }],
    }),
  }),

  overrideExisting: false,
});

export const {
  useGetAllMachinePortsQuery,
  useAddMachinePortMutation,
  useDeleteMachinePortMutation,
  useRenameMachinePortMutation,
} = portApi;
