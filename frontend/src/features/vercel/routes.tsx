import {lazy,type ReactNode} from 'react';
import {Navigate,type RouteObject} from 'react-router-dom';
import ProviderMonitoringFrame from '@/components/common/ProviderMonitoringFrame';
import {kinds,paths} from './api/types';
import {SyncMonitor} from './components/shared';
const Accounts=lazy(()=>import('./pages/AccountsPage'));
const Account=lazy(()=>import('./pages/AccountDetailsPage'));
const Resources=lazy(()=>import('./pages/ResourcesPage'));
const Details=lazy(()=>import('./pages/ResourceDetailsPage'));
const Activity=lazy(()=>import('./pages/ActivityPage'));
function Layout({children}:{children:ReactNode}){return <><SyncMonitor/>{children}</>;}
const within=(element:ReactNode)=><Layout>{element}</Layout>;
export const vercelRoutes:RouteObject[]=[
 {path:'vercel',element:<Navigate to="/vercel/accounts" replace/>},
 {path:'vercel/accounts',element:within(<Accounts/>)},
 {path:'vercel/accounts/:id',element:within(<Account/>)},
 ...kinds.flatMap(kind=>[
  {path:'vercel/'+paths[kind],element:within(<Resources key={kind} kind={kind}/>)},
  {path:'vercel/'+paths[kind]+'/:id',element:within(<Details key={kind} kind={kind}/>)},
 ]),
 {path:'vercel/activity',element:within(<Activity/>)},
 {path:'vercel/monitoring',element:<ProviderMonitoringFrame title="Vercel Monitoring" url={import.meta.env.VITE_VERCEL_MONITORING_URL} envKey="VITE_VERCEL_MONITORING_URL"/>},
];
