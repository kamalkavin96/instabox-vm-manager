import {Cloud,KeyRound,Building2,FolderTree,Box,Server,Globe,Database,HardDrive,Layers,Activity} from 'lucide-react';
import type {NavigationGroup} from '@/components/layout/sidebar/sidebar.types';
import {labels,categories} from './types';
const icons:Record<string,typeof Cloud>={'virtual-machines':Server,'web-apps':Globe,'function-apps':Activity,'static-web-apps':Globe,'container-apps':Box,'kubernetes-registries':Layers,storage:HardDrive,'blob-containers':Box,databases:Database,networking:Globe,'key-vaults':KeyRound,compute:Server,'app-service-plans':Layers,other:Box};
export const azureNavigation:NavigationGroup={id:'azure',title:'Azure',icon:Cloud,basePath:'/azure',items:[
 {id:'azure-accounts',title:'Accounts',path:'/azure/accounts',icon:KeyRound},
 {id:'azure-subscriptions',title:'Subscriptions',path:'/azure/subscriptions',icon:Building2},
 {id:'azure-groups',title:'Resource groups',path:'/azure/resource-groups',icon:FolderTree},
 {id:'azure-resources',title:'All resources',path:'/azure/resources',icon:Box},
 ...categories.map(c=>({id:'azure-'+c,title:labels[c],path:'/azure/'+c,icon:icons[c]})),
 {id:'azure-deployments',title:'Deployments',path:'/azure/deployments',icon:Layers},
 {id:'azure-activity',title:'Operation activity',path:'/azure/activity',icon:Activity}
]};
