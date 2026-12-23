import {Triangle,KeyRound,Building2,FolderTree,Rocket,Globe,Activity} from 'lucide-react';
import type {NavigationGroup} from '@/components/layout/sidebar/sidebar.types';
export const vercelNavigation:NavigationGroup={
 id:'vercel',title:'Vercel',icon:Triangle,items:[
  {id:'accounts',title:'Accounts',path:'/vercel/accounts',icon:KeyRound},
  {id:'teams',title:'Teams',path:'/vercel/teams',icon:Building2},
  {id:'projects',title:'Projects',path:'/vercel/projects',icon:FolderTree},
  {id:'deployments',title:'Deployments',path:'/vercel/deployments',icon:Rocket},
  {id:'domains',title:'Domains',path:'/vercel/domains',icon:Globe},
  {id:'environment',title:'Environment variables',path:'/vercel/environment',icon:KeyRound},
  {id:'activity',title:'Sync Activity',path:'/vercel/activity',icon:Activity},
  {id:'monitoring',title:'Monitoring',path:'/vercel/monitoring',icon:Activity},
 ]
};
