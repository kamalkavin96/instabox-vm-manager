import { Cloud, KeyRound, Building2, FolderTree, Server, Database, Activity } from 'lucide-react';
import type { NavigationGroup } from '@/components/layout/sidebar/sidebar.types';
export const renderNavigation: NavigationGroup = {
  id:'render',title:'Render',icon:Cloud,items:[
    {id:'accounts',title:'Accounts',path:'/render/accounts',icon:KeyRound},
    {id:'workspaces',title:'Workspaces',path:'/render/workspaces',icon:Building2},
    {id:'projects',title:'Projects',path:'/render/projects',icon:FolderTree},
    {id:'services',title:'Services',path:'/render/services',icon:Server},
    {id:'databases',title:'Databases',path:'/render/databases',icon:Database},
    {id:'activity',title:'Sync Activity',path:'/render/activity',icon:Activity},
    {id:'monitoring',title:'Monitoring',path:'/render/monitoring',icon:Activity},
  ],
};
