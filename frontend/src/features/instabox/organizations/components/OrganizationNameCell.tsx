import { Building2 } from 'lucide-react';

import CompactIdentityCell from '../../components/CompactIdentityCell';
import { organizationDetailPath } from '../../utils/parentNavigation';

import type { Organization } from '../types/organization.types';

import { getOrganizationAccent } from '../utils/organization.utils';

interface OrganizationNameCellProps {
  organization: Organization;
}

export default function OrganizationNameCell({
  organization,
}: Readonly<OrganizationNameCellProps>) {
  return <CompactIdentityCell name={organization.organizationName} id={organization.organizationId}
    fallbackName="Unnamed Organization" label="Organization" icon={Building2}
    accent={getOrganizationAccent(organization.id)} to={organizationDetailPath(organization.id)} />;
}
