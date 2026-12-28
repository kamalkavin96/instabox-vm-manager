import { useGetApplicationJobSchedulerHeartbeatQuery } from '@/features/application/services/applicationApi';
import { formatTime } from '../utils/schedule';

export default function JobSchedulerHeartbeatIndicator() {
  const { data, isLoading, isError } = useGetApplicationJobSchedulerHeartbeatQuery(undefined, {
    pollingInterval: 5000,
    refetchOnMountOrArgChange: true,
  });

  const message = isError ? 'Could not check job scheduler heartbeat'
    : isLoading || !data ? 'Checking job scheduler heartbeat…'
    : data.healthy ? 'Job scheduler heartbeat active'
    : 'No heartbeat from job scheduler';

  const color = isError || (data && !data.healthy)
    ? 'text-red-600 dark:text-red-400'
    : data?.healthy ? 'text-emerald-600 dark:text-emerald-400'
    : 'text-muted-foreground';

  return (
    <div className="border-t pt-2 space-y-1">
      <p className={`text-xs font-semibold ${color}`} role="status">{message}</p>
      <div className="flex justify-between gap-2 text-[11px]">
        <span className="text-muted-foreground">Scheduler last heartbeat</span>
        <span className="text-right">{formatTime(data?.lastHeartbeatAt)}</span>
      </div>
    </div>
  );
}
