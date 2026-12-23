import { lazy, Suspense } from 'react';
import type { RouteObject } from 'react-router-dom';
import { Skeleton } from '@/components/ui/skeleton';

const CloudflareR2Page = lazy(() => import('./pages/CloudflareR2Page'));
const CloudflareR2DetailsPage = lazy(() => import('./pages/CloudflareR2DetailsPage'));

function PageLoading() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-20" />
      <Skeleton className="h-64" />
    </div>
  );
}

export const cloudflareR2Routes: RouteObject[] = [
  {
    path: '/cloudflare/r2',
    element: (
      <Suspense fallback={<PageLoading />}>
        <CloudflareR2Page />
      </Suspense>
    ),
  },
  {
    path: '/cloudflare/r2/:accountId/:bucketName',
    element: (
      <Suspense fallback={<PageLoading />}>
        <CloudflareR2DetailsPage />
      </Suspense>
    ),
  },
];
