import { lazy, Suspense, useEffect, useRef } from 'react';
import { Navigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import type { RouteObject } from 'react-router-dom';
import { useAppDispatch } from '@/store/hooks';
import { renderApi, useGetRenderSyncRunsQuery } from './common/api';
import { Loading, SyncMonitor } from './components/shared';
const Accounts = lazy(()=>import('./pages/AccountsPage'));
const Account = lazy(()=>import('./pages/AccountDetailsPage'));
const Resources = lazy(()=>import('./pages/ResourcesPage'));
const Details = lazy(()=>import('./pages/ResourceDetailsPage'));
const Activity = lazy(()=>import('./pages/ActivityPage'));

function SyncRefresh(){
  const dispatch=useAppDispatch();
  const {data}=useGetRenderSyncRunsQuery(undefined,{pollingInterval:2500});
  const completed=useRef('');
  useEffect(()=>{const latest=data?.find(r=>r.completedAt);if(latest&&completed.current!==latest.id){completed.current=latest.id;dispatch(renderApi.util.invalidateTags(['RenderInventory','RenderSync']));}},[data,dispatch]);
  return <SyncMonitor/>;
}
function RenderLayout({children}:{children:ReactNode}){
  return <div className="space-y-3"><SyncRefresh/><Suspense fallback={<Loading/>}>{children}</Suspense></div>;
}
const within=(element:ReactNode)=><RenderLayout>{element}</RenderLayout>;
export const renderRoutes:RouteObject[]=[
  {path:'render',element:<Navigate to="/render/accounts" replace/>},
  {path:'render/accounts',element:within(<Accounts/>)},
  {path:'render/accounts/:id',element:within(<Account/>)},
  {path:'render/workspaces',element:within(<Resources key="workspaces" mode="workspaces"/>)},
  {path:'render/workspaces/:id',element:within(<Details/>)},
  {path:'render/projects',element:within(<Resources key="projects" mode="projects"/>)},
  {path:'render/projects/:id',element:within(<Details/>)},
  {path:'render/environments/:id',element:within(<Details/>)},
  {path:'render/services',element:within(<Resources key="services" mode="services"/>)},
  {path:'render/services/:id',element:within(<Details/>)},
  {path:'render/databases',element:within(<Resources key="databases" mode="databases"/>)},
  {path:'render/activity',element:within(<Activity/>)},
];
