import { FolderTree, Server, Database, Layers, Cloud } from 'lucide-react';

import { Link } from 'react-router-dom';

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/card';

import { AtlasCompactStat } from '../../common/components/AtlasStatsCard';
import AtlasDetailField from '../../common/components/AtlasDetailField';
import AtlasCopyableId from '../../common/components/AtlasCopyableId';
import AtlasResourceStatusBadge from '../../common/components/AtlasResourceStatusBadge';
import AtlasSyncStatusBadge from '../../common/components/AtlasSyncStatusBadge';
import AtlasAccountStatusBadge from '../../common/components/AtlasAccountStatusBadge';

import { ATLAS_ROUTES } from '../../common/constants/atlas.routes';

import { formatAtlasDateTime } from '../../common/utils/atlasFormat.utils';

import type { AtlasAccountResponse } from '../../accounts/types/atlasAccount.types';

import type {
  AtlasOrganizationResponse,
  AtlasOrganizationSummaryResponse,
} from '../types/atlasOrganization.types';

interface AtlasOrganizationOverviewTabProps {
  organization: AtlasOrganizationResponse;
  account?: AtlasAccountResponse;
  summary?: AtlasOrganizationSummaryResponse;
  isLoading?: boolean;
}

export default function AtlasOrganizationOverviewTab({
  organization,
  account,
  summary,
  isLoading = false,
}: AtlasOrganizationOverviewTabProps) {
  return (
    <div className="space-y-6">
      <div className="grid gap-2 sm:grid-cols-3">
        <AtlasCompactStat
          title="Projects"
          value={summary?.totalProjects}
          icon={FolderTree}
          tone="info"
          isLoading={isLoading}
        />

        <AtlasCompactStat
          title="Clusters"
          value={summary?.totalClusters}
          icon={Server}
          tone="success"
          isLoading={isLoading}
        />

        <AtlasCompactStat
          title="Connections"
          value={summary?.totalConnections}
          icon={Database}
          tone="purple"
          isLoading={isLoading}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Organization Information</CardTitle>

            <CardDescription>
              Imported MongoDB Atlas organization.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <dl className="grid gap-5 sm:grid-cols-2">
              <AtlasDetailField label="Organization Name">
                {organization.organizationName}
              </AtlasDetailField>

              <AtlasDetailField label="Atlas Organization ID">
                <AtlasCopyableId
                  value={organization.organizationId}
                  maxLength={18}
                />
              </AtlasDetailField>

              <AtlasDetailField label="Local Organization ID">
                <AtlasCopyableId value={organization.id} maxLength={18} />
              </AtlasDetailField>

              <AtlasDetailField label="Resource Status">
                <AtlasResourceStatusBadge
                  status={organization.resourceStatus}
                />
              </AtlasDetailField>

              <AtlasDetailField label="Imported At">
                {formatAtlasDateTime(organization.createdAt)}
              </AtlasDetailField>

              <AtlasDetailField label="Updated At">
                {formatAtlasDateTime(organization.updatedAt)}
              </AtlasDetailField>

              <AtlasDetailField label="Description" className="sm:col-span-2">
                {organization.description || '—'}
              </AtlasDetailField>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Account & Synchronization</CardTitle>

            <CardDescription>
              Parent account and latest synchronization state.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <dl className="grid gap-5 sm:grid-cols-2">
              <AtlasDetailField label="Parent Account">
                <Link
                  className="text-primary hover:underline"
                  to={ATLAS_ROUTES.ACCOUNT_DETAILS(organization.accountId)}
                >
                  {account?.accountName || 'View Account'}
                </Link>
              </AtlasDetailField>

              <AtlasDetailField label="Account Status">
                {account ? (
                  <AtlasAccountStatusBadge
                    status={account.status}
                    enabled={account.enabled}
                  />
                ) : (
                  'Unavailable'
                )}
              </AtlasDetailField>

              <AtlasDetailField label="Synchronization Status">
                <AtlasSyncStatusBadge status={organization.syncStatus} />
              </AtlasDetailField>

              <AtlasDetailField label="Last Synchronized">
                {formatAtlasDateTime(organization.syncedAt)}
              </AtlasDetailField>

              {organization.syncError && (
                <p className="text-destructive text-xs sm:col-span-2">
                  The last synchronization reported an error. Retry
                  synchronization or inspect the backend logs securely.
                </p>
              )}
            </dl>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Cluster Distribution</CardTitle>

          <CardDescription>
            Imported clusters grouped by deployment type.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
            <AtlasCompactStat
              title="Free"
              value={summary?.freeClusters}
              icon={Layers}
              tone="success"
              isLoading={isLoading}
            />

            <AtlasCompactStat
              title="Flex"
              value={summary?.flexClusters}
              icon={Cloud}
              tone="info"
              isLoading={isLoading}
            />

            <AtlasCompactStat
              title="Dedicated"
              value={summary?.dedicatedClusters}
              icon={Server}
              tone="purple"
              isLoading={isLoading}
            />

            <AtlasCompactStat
              title="Unknown"
              value={summary?.unknownClusters}
              icon={Database}
              isLoading={isLoading}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
