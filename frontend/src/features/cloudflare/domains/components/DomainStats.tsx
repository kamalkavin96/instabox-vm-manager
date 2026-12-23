import { Stat } from '../../common/shared';
import type { CloudflareDomain } from '../types/domain.types';
import { isExpiringSoon } from '../utils/domain.utils';

export function DomainStats({ domains }: { domains: CloudflareDomain[] }) {
  const activeCount = domains.filter((domain) => domain.status === 'active').length;
  const expiringCount = domains.filter((domain) => isExpiringSoon(domain)).length;
  const autoRenewCount = domains.filter((domain) => domain.autoRenew === true).length;
  const expiredCount = domains.filter((domain) => domain.status === 'expired').length;

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      <Stat label="Total Domains" value={domains.length} />
      <Stat label="Active" value={activeCount} />
      <Stat label="Expiring in 30 Days" value={expiringCount} />
      <Stat label="Auto Renewal" value={autoRenewCount} />
      <Stat label="Expired" value={expiredCount} />
    </div>
  );
}
