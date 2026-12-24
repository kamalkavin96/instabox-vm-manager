import {lazy,type ReactNode} from 'react';
import {Navigate,type RouteObject} from 'react-router-dom';
import {categories} from './types';
const Accounts=lazy(()=>import('./Pages').then(m=>({default:m.AccountsPage})));
const Account=lazy(()=>import('./Pages').then(m=>({default:m.AccountDetail})));
const Inventory=lazy(()=>import('./Pages').then(m=>({default:m.InventoryPage})));
const Node=lazy(()=>import('./Pages').then(m=>({default:m.NodeDetail})));
const Activity=lazy(()=>import('./Pages').then(m=>({default:m.ActivityPage})));
const Frame=lazy(()=>import('./Pages').then(m=>({default:m.AzureFrame})));
const wrap=(child:ReactNode)=><Frame>{child}</Frame>;
export const azureRoutes:RouteObject[]=[
 {path:'azure',element:<Navigate to="/azure/accounts" replace/>},
 {path:'azure/accounts',element:wrap(<Accounts/>)},
 {path:'azure/accounts/:id',element:wrap(<Account/>)},
 {path:'azure/subscriptions',element:wrap(<Inventory key="subscriptions" kind="subscription"/>)},
 {path:'azure/resource-groups',element:wrap(<Inventory key="groups" kind="group"/>)},
 {path:'azure/resources',element:wrap(<Inventory key="resources" kind="resource"/>)},
 {path:'azure/deployments',element:wrap(<Inventory key="deployments" kind="deployment"/>)},
 {path:'azure/nodes/:id',element:wrap(<Node/>)},
 ...categories.map(c=>({path:'azure/'+c,element:wrap(<Inventory key={c} kind="resource" category={c}/>)})),
 {path:'azure/activity',element:wrap(<Activity/>)},
];
