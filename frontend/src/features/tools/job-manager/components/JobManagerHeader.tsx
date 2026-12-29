import type { ReactNode } from 'react';
import { ArrowLeft, CalendarClock, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import AppPageHeader from '@/components/common/AppPageHeader';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export default function JobManagerHeader({ title, subtitle, breadcrumb, icon, back, refreshing, refresh, metadata }: {
  title: string;
  subtitle?: string;
  breadcrumb: string;
  icon?: ReactNode;
  back?: string;
  refreshing?: boolean;
  refresh?: () => void;
  metadata?: ReactNode;
}) {
  return <AppPageHeader
    title={title}
    subtitle={subtitle}
    breadcrumb={breadcrumb}
    icon={icon ?? <CalendarClock size={22} className="text-blue-600 dark:text-blue-400" />}
    metadata={metadata}
    actions={<>
      {back && <Button asChild variant="outline"><Link to={back}><ArrowLeft /> Back</Link></Button>}
      {refresh && <Button variant="outline" onClick={refresh} disabled={refreshing}>
        <RefreshCw className={cn('size-4', refreshing && 'animate-spin')} /> Refresh
      </Button>}
    </>}
  />;
}
