import { baseApi } from '@/store/api/baseApi';

export interface MachineNote {
  machineId: string;
  notes: string;
  revision: number | null;
  updatedAt: string | null;
}

const noteTag = (machineId: string) => ({ type: 'InstaboxMachineNote' as const, id: 'note:' + machineId });
const summaryTag = { type: 'InstaboxMachineNote' as const, id: 'summary' };
const notePath = (id: string) => 'instabox/machines/' + encodeURIComponent(id) + '/notes';

export const machineNotesApi = baseApi
  .enhanceEndpoints({ addTagTypes: ['InstaboxMachineNote'] })
  .injectEndpoints({
    endpoints: (builder) => ({
      getInstaboxMachineNote: builder.query<MachineNote, string>({
        query: (id) => notePath(id),
        providesTags: (_result, _error, id) => [noteTag(id)],
        keepUnusedDataFor: 0,
      }),
      getInstaboxMachineNotesSummary: builder.query<string[], void>({
        query: () => 'instabox/machine-notes/summary',
        providesTags: [summaryTag],
      }),
      saveInstaboxMachineNote: builder.mutation<MachineNote, {
        machineId: string;
        notes: string;
        expectedRevision: number | null;
      }>({
        query: ({ machineId, ...body }) => ({ url: notePath(machineId), method: 'PUT', body }),
        invalidatesTags: (result, _error, { machineId }) => result ? [noteTag(machineId), summaryTag] : [],
      }),
    }),
  });

export const {
  useGetInstaboxMachineNoteQuery,
  useGetInstaboxMachineNotesSummaryQuery,
  useSaveInstaboxMachineNoteMutation,
} = machineNotesApi;
