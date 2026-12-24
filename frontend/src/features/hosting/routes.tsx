import {lazy,type ReactNode} from 'react';
import type {RouteObject} from 'react-router-dom';
import {Navigate} from 'react-router-dom';
import {kinds,type Provider} from './types';
import {kindPath,scopePath} from './navigation';
const Accounts=lazy(()=>import('./Pages').then(m=>({default:m.AccountsPage})));
const Account=lazy(()=>import('./Pages').then(m=>({default:m.AccountDetails})));
const Scopes=lazy(()=>import('./Pages').then(m=>({default:m.ScopesPage})));
const Scope=lazy(()=>import('./Pages').then(m=>({default:m.ScopeDetails})));
const Resources=lazy(()=>import('./Pages').then(m=>({default:m.ResourcesPage})));
const Resource=lazy(()=>import('./Pages').then(m=>({default:m.ResourceDetails})));
const Activity=lazy(()=>import('./Pages').then(m=>({default:m.ActivityPage})));
const Frame=lazy(()=>import('./Pages').then(m=>({default:m.HostingFrame})));
export function makeRoutes(p:Provider):RouteObject[]{
 const wrap=(child:ReactNode)=><Frame key={p} provider={p}>{child}</Frame>;
 return [{path:p,element:<Navigate to={'/'+p+'/accounts'} replace/>},{path:p+'/accounts',element:wrap(<Accounts provider={p}/>)},{path:p+'/accounts/:id',element:wrap(<Account provider={p}/>)},{path:p+'/'+scopePath(p),element:wrap(<Scopes provider={p}/>)},{path:p+'/'+scopePath(p)+'/:id',element:wrap(<Scope provider={p}/>)},{path:p+'/resources/:id',element:wrap(<Resource provider={p}/>)},...kinds(p).map(k=>({path:p+'/'+kindPath(k),element:wrap(<Resources key={k} provider={p} kind={k}/>)})),{path:p+'/activity',element:wrap(<Activity provider={p}/>)}];
}
