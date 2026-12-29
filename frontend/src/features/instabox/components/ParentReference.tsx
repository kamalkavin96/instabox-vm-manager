import { Building2, Server } from 'lucide-react';
import CompactIdentityCell from './CompactIdentityCell';
import { useGetMachinesQuery } from '../machines/services/machineApi';
import { useGetOrganizationsQuery } from '../organizations/services/organizationApi';
import { getOrganizationAccent } from '../organizations/utils/organization.utils';
import { machineDetailPath, organizationDetailPath, resolveMachine, resolveOrganization } from '../utils/parentNavigation';

const MACHINE_ACCENT = 'border-blue-200 bg-blue-50 text-blue-600 dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-400';
const ORGANIZATION_ACCENT = 'border-violet-200 bg-violet-50 text-violet-600 dark:border-violet-900 dark:bg-violet-950/50 dark:text-violet-400';

interface CommonProps {
  disabled?: boolean;
  className?: string;
  showCopy?: boolean;
  beforeNavigate?: () => boolean;
}
interface MachineProps extends CommonProps {
  id?: string | null;
  name?: string | null;
}

export function MachineParentLink({ id, name, disabled, className, showCopy, beforeNavigate }: Readonly<MachineProps>) {
  // Only subscribe to the shared inventory when the existing API omitted the name.
  const { machine } = useGetMachinesQuery(undefined, {
    skip: !id || Boolean(name?.trim()),
    selectFromResult: ({ data }) => ({ machine: resolveMachine(data, id) }),
  });
  return <CompactIdentityCell name={name?.trim() ? name : machine?.name} id={id}
    fallbackName={id ? 'Virtual machine' : 'Machine unavailable'} label="Machine"
    icon={Server} accent={MACHINE_ACCENT} to={disabled ? undefined : machineDetailPath(id)}
    className={className} showCopy={showCopy} beforeNavigate={beforeNavigate} />;
}

interface OrganizationProps extends CommonProps {
  organizationId?: string | null;
}

export function OrganizationParentLink({ organizationId, disabled, className, showCopy, beforeNavigate }: Readonly<OrganizationProps>) {
  // RTK Query shares this list across all rows and detail views, not one request per row.
  const { organization, isLoading, isFetching } = useGetOrganizationsQuery(undefined, {
    skip: !organizationId,
    selectFromResult: ({ data, isLoading, isFetching }) => ({
      organization: resolveOrganization(data, organizationId), isLoading, isFetching,
    }),
  });
  return <CompactIdentityCell name={organization?.organizationName} id={organization?.organizationId || organizationId}
    fallbackName={!organizationId ? 'No organization' : isLoading || isFetching ? 'Loading organization…' : organization ? 'Organization' : 'Organization unavailable'}
    label="Organization" icon={Building2}
    accent={organization ? getOrganizationAccent(organization.id) : ORGANIZATION_ACCENT}
    to={disabled ? undefined : organizationDetailPath(organization?.id)}
    className={className} showCopy={showCopy} beforeNavigate={beforeNavigate} />;
}
