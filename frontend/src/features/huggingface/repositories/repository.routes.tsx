import { lazy } from 'react';
const List = lazy(() => import('./pages/HuggingFaceRepositoriesPage'));
const Details = lazy(() => import('./pages/HuggingFaceRepositoryDetailsPage'));
export const huggingFaceRepositoryRoutes = [
  { path: '/huggingface/models', element: <List kind="models" /> },
  { path: '/huggingface/models/:accountId/:owner/:name', element: <Details kind="models" /> },
  { path: '/huggingface/datasets', element: <List kind="datasets" /> },
  { path: '/huggingface/datasets/:accountId/:owner/:name', element: <Details kind="datasets" /> },
];
