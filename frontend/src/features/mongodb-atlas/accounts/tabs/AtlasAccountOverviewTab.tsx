import type { ReactNode } from 'react';

import {
  Building2,
  FolderTree,
  Server,
  Database,
  Layers,
  Cloud,
} from 'lucide-react';

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/card';

import { AtlasCompactStat } from '../../common/components/AtlasStatsCard';
import AtlasCopyableId from '../../common/components/AtlasCopyableId';
import AtlasAuthTypeBadge from '../../common/components/AtlasAuthTypeBadge';
import AtlasAccountStatusBadge from '../../common/components/AtlasAccountStatusBadge';
import AtlasSyncStatusBadge from '../../common/components/AtlasSyncStatusBadge';

import {
  formatAtlasDateTime,
  formatAtlasBoolean,
} from '../../common/utils/atlasFormat.utils';

import type {
  AtlasAccountResponse,
  AtlasAccountSummaryResponse,
} from '../types/atlasAccount.types';

interface DetailFieldProps {
  label: string;
  children: ReactNode;
}

function DetailField({ label, children }: DetailFieldProps) {
  return (
    <div className="space-y-1">
      <dt className="text-muted-foreground text-xs">{label}</dt>

      <dd className="text-sm font-medium break-words">{children}</dd>
    </div>
  );
}

interface AtlasAccountOverviewTabProps {
  account: AtlasAccountResponse;
  summary?: AtlasAccountSummaryResponse;
  isLoading?: boolean;
}

export default function AtlasAccountOverviewTab({
  account,
  summary,
  isLoading = false,
}: AtlasAccountOverviewTabProps) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <AtlasCompactStat
          title="Organizations"
          value={summary?.totalOrganizations}
          icon={Building2}
          tone="info"
          isLoading={isLoading}
        />

        <AtlasCompactStat
          title="Projects"
          value={summary?.totalProjects}
          icon={FolderTree}
          tone="purple"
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
          isLoading={isLoading}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Account Information</CardTitle>
            <CardDescription>Locally registered Atlas account.</CardDescription>
          </CardHeader>

          <CardContent>
            <dl className="grid gap-5 sm:grid-cols-2">
              <DetailField label="Account Name">
                {account.accountName}
              </DetailField>

              <DetailField label="Account ID">
                <AtlasCopyableId value={account.id} maxLength={18} />
              </DetailField>

              <DetailField label="Authentication Type">
                <AtlasAuthTypeBadge authType={account.authType} />
              </DetailField>

              <DetailField label="Account Status">
                <AtlasAccountStatusBadge
                  status={account.status}
                  enabled={account.enabled}
                />
              </DetailField>

              <DetailField label="Enabled">
                {formatAtlasBoolean(account.enabled)}
              </DetailField>

              <DetailField label="Created At">
                {formatAtlasDateTime(account.createdAt)}
              </DetailField>

              <DetailField label="Updated At">
                {formatAtlasDateTime(account.updatedAt)}
              </DetailField>

              <DetailField label="Description">
                {account.description || '—'}
              </DetailField>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Synchronization & Authentication</CardTitle>

            <CardDescription>
              Last recorded account operation status.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <dl className="grid gap-5 sm:grid-cols-2">
              <DetailField label="Synchronization Status">
                <AtlasSyncStatusBadge status={account.syncStatus} />
              </DetailField>

              <DetailField label="Last Synchronized">
                {formatAtlasDateTime(account.syncedAt)}
              </DetailField>

              <DetailField label="Last Validated">
                {formatAtlasDateTime(account.lastValidatedAt)}
              </DetailField>

              <DetailField label="Credentials Configured">
                {account.authType === 'API_KEY'
                  ? account.publicKey && account.privateKeyConfigured
                    ? 'Configured'
                    : 'Incomplete'
                  : account.clientId && account.clientSecretConfigured
                    ? 'Configured'
                    : 'Incomplete'}
              </DetailField>

              {account.syncError && (
                <div className="sm:col-span-2">
                  <p className="text-destructive text-xs">
                    The last synchronization reported an error. Synchronize
                    again or inspect the backend logs securely.
                  </p>
                </div>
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
