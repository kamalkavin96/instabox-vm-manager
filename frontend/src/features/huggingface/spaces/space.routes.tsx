import { lazy } from 'react';
import { huggingFaceRepositoryRoutes } from '../repositories/repository.routes';

const HuggingFaceSpacesPage = lazy(
  () => import('./pages/HuggingFaceSpacesPage')
);

const HuggingFaceSpaceDetailsPage = lazy(
  () => import('./pages/HuggingFaceSpaceDetailsPage')
);

export const huggingFaceSpaceRoutes = [
  ...huggingFaceRepositoryRoutes,
  {
    path: '/huggingface/spaces',
    element: <HuggingFaceSpacesPage />,
  },
  {
    path: '/huggingface/spaces/:accountId/:owner/:spaceName',
    element: <HuggingFaceSpaceDetailsPage />,
  },
];
