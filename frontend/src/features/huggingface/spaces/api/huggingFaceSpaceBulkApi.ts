import { baseApi } from '@/store/api/baseApi';
import { resourcePath, type Receipt } from '../../shared/hubManagementApi';
import { type HuggingFaceSpace, type HuggingFaceSpaceIdentifier } from '../types/space.types';
import type { LifecycleAction } from '../utils/spaceBulkOperations';

// Reuse existing backend contracts. A status check must sync, since the
// backend's /runtime GET reads persisted metadata rather than live runtime.
// No per-item tag invalidations: update the existing inventory cache instead.
export const huggingFaceSpaceBulkApi = baseApi.injectEndpoints({
  endpoints: b => ({
    bulkHfSpaceSync: b.mutation<HuggingFaceSpace, HuggingFaceSpaceIdentifier>({
      query: ({ accountId, owner, spaceName }) => ({
        url: '/huggingface/spaces/account/' + [accountId, owner, spaceName].map(encodeURIComponent).join('/') + '/sync',
        method: 'POST',
      }),
    }),
    bulkHfSpaceLifecycle: b.mutation<Receipt, HuggingFaceSpaceIdentifier & { action: LifecycleAction }>({
      query: ({ accountId, owner, spaceName, action }) => ({
        url: resourcePath({ kind: 'spaces', accountId, owner, name: spaceName }) + '/lifecycle/' + action,
        method: 'POST',
      }),
    }),
  }),
});
