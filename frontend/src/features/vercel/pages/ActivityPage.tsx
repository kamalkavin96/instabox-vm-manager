import {Activity} from 'lucide-react';
import AppPageHeader from '@/components/common/AppPageHeader';
import {SyncButton,SyncHistory} from '../components/shared';
export default function ActivityPage(){return <div className="space-y-4"><AppPageHeader title="Sync activity" breadcrumb="Vercel / Sync activity" icon={<Activity/>} actions={<SyncButton label="Sync all"/>}/><SyncHistory/></div>;}
