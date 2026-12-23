import { Stat } from '../../common/shared';
import type { CloudflareTunnel } from '../types/tunnel.types';

export function TunnelStats({ tunnels }: { readonly tunnels: CloudflareTunnel[] }) {
  const activeCount = tunnels.filter((t) => t.status === 'active' || t.status === 'healthy').length;
  const inactiveCount = tunnels.filter((t) => t.status !== 'active' && t.status !== 'healthy').length;
  const remoteCount = tunnels.filter((t) => t.configSource === 'cloudflare').length;

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Stat label="Total Tunnels" value={tunnels.length} />
      <Stat label="Active" value={activeCount} />
      <Stat label="Inactive" value={inactiveCount} />
      <Stat label="Remote Config" value={remoteCount} />
    </div>
  );
}
