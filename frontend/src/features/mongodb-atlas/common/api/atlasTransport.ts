import { ATLAS_API_BASE_PATH } from '../constants/atlas.constants';

import { API_BASE_URL } from '@/config/apiConfig';

export function apiUrl(path: string) {
  return API_BASE_URL + ATLAS_API_BASE_PATH + path;
}

export { isPrivateTransport } from './atlasOrigin';
