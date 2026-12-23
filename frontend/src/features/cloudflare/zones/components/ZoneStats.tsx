import { Stat } from '../../common/shared';
import type { CloudflareZone } from '../types/zone.types';

export function ZoneStats({ zones }: { zones: CloudflareZone[] }) {
  const activeCount = zones.filter((z) => z.status === 'active').length;
  const pausedCount = zones.filter((z) => z.paused === true).length;
  const devModeCount = zones.filter((z) => Boolean(z.developmentMode)).length;

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Stat label="Total Zones" value={zones.length} />
      <Stat label="Active" value={activeCount} />
      <Stat label="Paused" value={pausedCount} />
      <Stat label="Development Mode" value={devModeCount} />
    </div>
  );
}
