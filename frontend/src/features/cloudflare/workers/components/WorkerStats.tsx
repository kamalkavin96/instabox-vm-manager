import { Stat } from '../../common/shared';
import type { CloudflareWorker } from '../types/worker.types';

interface WorkerStatsProps {
  workers: CloudflareWorker[];
}

export function WorkerStats({ workers }: WorkerStatsProps) {
  const deployedCount = workers.filter((worker) => worker.workerDeployedAt).length;
  const observabilityCount = workers.filter((worker) => worker.observabilityEnabled).length;
  const subdomainCount = workers.filter((worker) => worker.subdomainEnabled).length;

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Stat label="Total Workers" value={workers.length} />
      <Stat label="Deployed" value={deployedCount} />
      <Stat label="Observability Enabled" value={observabilityCount} />
      <Stat label="Subdomain Enabled" value={subdomainCount} />
    </div>
  );
}
