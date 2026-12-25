import { API_BASE_URL } from '@/config/apiConfig';
import type { ToolApp } from '../api/types';

export type LogoCatalog='apps'|'useful-apps';

export function appLogoUrl(app:Pick<ToolApp,'id'|'logoVersion'>,catalog:LogoCatalog='apps'):string|undefined {
  if(!app.logoVersion)return undefined;
  return API_BASE_URL+'/tools/'+catalog+'/'+encodeURIComponent(app.id)+'/logo/'+encodeURIComponent(app.logoVersion);
}
