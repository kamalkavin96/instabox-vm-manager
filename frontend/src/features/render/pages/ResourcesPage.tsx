import AppPageHeader from '@/components/common/AppPageHeader';
import { Cloud } from 'lucide-react';
import { ResourceInventory } from '../components/ResourceInventory';
import { DashboardLink } from '../components/shared';
import type { Kind } from '../common/types';
type Mode='workspaces'|'projects'|'services'|'databases';
const settings:Record<Mode,{title:string;kinds:Kind[];create:Kind[];sync:string}>={
  workspaces:{title:'Workspaces',kinds:['WORKSPACE'],create:[],sync:'ALL'},
  projects:{title:'Projects',kinds:['PROJECT'],create:['PROJECT'],sync:'PROJECTS'},
  services:{title:'Services',kinds:['SERVICE','WORKFLOW'],create:['SERVICE','POSTGRES','KEY_VALUE','WORKFLOW'],sync:'SERVICES'},
  databases:{title:'Databases',kinds:['POSTGRES','KEY_VALUE'],create:['POSTGRES','KEY_VALUE'],sync:'SERVICES'},
};
export default function ResourcesPage({mode}:{mode:Mode}){
  const config=settings[mode];
  return <div className="space-y-4"><AppPageHeader title={config.title} breadcrumb={'Render / '+config.title} icon={<Cloud/>} actions={<DashboardLink/>}/><ResourceInventory resourceKinds={config.kinds} syncScope={config.sync}/></div>;
}
