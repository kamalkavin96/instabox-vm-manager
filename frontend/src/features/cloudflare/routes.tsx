import type { RouteObject } from 'react-router-dom';

import { cloudflareAccountRoutes } from './accounts/routes';

import { cloudflareWorkerRoutes } from './workers/routes';

import { cloudflareTunnelRoutes } from '@/features/cloudflare/tunnels';

import { cloudflareZoneRoutes } from '@/features/cloudflare/zones';

import { cloudflareDnsRecordRoutes } from './dns-records';

import { cloudflareMeshRoutes } from './mesh';

import { cloudflareR2Routes } from './r2';

export const cloudflareRoutes: RouteObject[] = [
  ...cloudflareAccountRoutes,
  ...cloudflareWorkerRoutes,
  ...cloudflareTunnelRoutes,
  ...cloudflareZoneRoutes,
  ...cloudflareDnsRecordRoutes,
  ...cloudflareMeshRoutes,
  ...cloudflareR2Routes,
];
