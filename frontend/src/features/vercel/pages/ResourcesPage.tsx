import AppPageHeader from '@/components/common/AppPageHeader';
import {labels,type Kind} from '../api/types';
import {Dashboard,KindIcon,SummaryCards} from '../components/shared';
import InventoryTable from '../components/InventoryTable';
export default function ResourcesPage({kind}:{kind:Kind}){
  return <div className="space-y-4"><AppPageHeader title={labels[kind]} breadcrumb={'Vercel / '+labels[kind]} icon={<KindIcon kind={kind}/>} actions={<Dashboard/>}/><SummaryCards/><InventoryTable key={kind} kind={kind}/></div>;
}
