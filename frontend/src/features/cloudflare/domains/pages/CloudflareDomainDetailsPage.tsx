import { useState } from 'react';

import { useNavigate, useParams } from 'react-router-dom';

import {
  ArrowLeft,
  Globe,
  RefreshCw,
  Copy,
  Trash2,
  Server,
  Lock,
  CalendarClock,
} from 'lucide-react';

import { toast } from 'sonner';

import { AppJsonViewer } from '@/components/common/AppJsonViewer';
import AppPageHeader from '@/components/common/AppPageHeader';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';

import {
  useGetCloudflareDomainQuery,
  useGetCloudflareDomainDetailsQuery,
  useGetCloudflareDomainTransferStatusQuery,
  useSyncCloudflareDomainMutation,
} from '../api/cloudflareDomainApi';

import { useGetCloudflareZonesByAccountQuery } from '../../zones/api/cloudflareZoneApi';

import { DetailRow, LabelIcon, tabListClass, tabClass, CopyText } from '../../common/shared';

import {
  formatDate,
  copyToClipboard,
  getErrorMessage,
  getDaysUntilExpiry,
} from '../utils/domain.utils';

import { DomainStatusBadge } from '../components/DomainStatusBadge';
import { DomainAutoRenewModal } from '../components/DomainAutoRenewModal';
import { DeleteLocalDomainModal } from '../components/DeleteLocalDomainModal';
import { DomainWorkflowPanel } from '../components/DomainWorkflowPanel';

export default function CloudflareDomainDetailsPage() {
  const navigate = useNavigate();

  const {
    accountId = '',

    domainName = '',
  } = useParams<{
    accountId: string;

    domainName?: string;
  }>();

  const params = {
    accountId,

    domainName,
  };

  const valid = Boolean(accountId && domainName);

  const [tab, setTab] = useState('overview');

  const [action, setAction] = useState<'renewal' | 'delete' | null>(null);

  const [workflowType, setWorkflowType] = useState<
    'registration' | 'update' | null
  >(null);

  const domainQuery = useGetCloudflareDomainQuery(params, {
    skip: !valid,
  });

  const detailsQuery = useGetCloudflareDomainDetailsQuery(params, {
    skip: !valid || tab !== 'jsonb',
  });

  const zonesQuery = useGetCloudflareZonesByAccountQuery(accountId, {
    skip: !valid,
  });

  const transferQuery = useGetCloudflareDomainTransferStatusQuery(params, {
    skip: !valid || tab !== 'transfer',
  });

  const [syncDomain, { isLoading: syncing }] =
    useSyncCloudflareDomainMutation();

  const domain = domainQuery.currentData;

  const matchingZone = zonesQuery.currentData?.find(
    (zone) => zone.name.toLowerCase() === domainName.toLowerCase()
  );

  const backToDomains = () => {
    navigate(`/cloudflare/domains?accountId=${encodeURIComponent(accountId)}`);
  };

  const handleSync = async () => {
    try {
      await syncDomain(params).unwrap();

      toast.success('Domain synchronized');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Synchronization failed'));
    }
  };

  if (!valid) {
    return <p>Invalid domain identifier.</p>;
  }

  if (domainQuery.isFetching && !domain) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-20" />

        <Skeleton className="h-64" />
      </div>
    );
  }

  if (!domain || domainQuery.isError) {
    return (
      <div className="space-y-4">
        <p>Unable to load domain.</p>

        <Button variant="outline" onClick={backToDomains}>
          Back to Domains
        </Button>
      </div>
    );
  }

  const remaining = getDaysUntilExpiry(domain.domainExpiresAt);

  const rows = [
    ['Domain Name', domain.domainName],

    ['Account ID', domain.accountId],

    ['Registered On', formatDate(domain.domainCreatedAt)],

    ['Expires On', formatDate(domain.domainExpiresAt)],

    ['Privacy Mode', domain.privacyMode ?? 'Unknown'],

    [
      'Registrar Lock',
      domain.locked === null
        ? 'Unknown'
        : domain.locked
          ? 'Locked'
          : 'Unlocked',
    ],

    [
      'Automatic Renewal',
      domain.autoRenew === null
        ? 'Unknown'
        : domain.autoRenew
          ? 'Enabled'
          : 'Disabled',
    ],

    ['Last Synchronized', formatDate(domain.syncedAt)],
  ];

  return (
    <div className="space-y-6">
      <Button variant="ghost" onClick={backToDomains}>
        <ArrowLeft className="size-4" />
        Domains
      </Button>

      <AppPageHeader
        title={domain.domainName}
        subtitle="Cloudflare Registrar management"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <DomainStatusBadge status={domain.status} />

            <Button variant="outline" disabled={syncing} onClick={handleSync}>
              <RefreshCw
                className={`size-4 ${syncing ? 'animate-spin' : ''}`}
              />
              Sync
            </Button>

            <Button variant="outline" onClick={() => setAction('renewal')}>
              Auto Renewal
            </Button>

            <Button variant="destructive" onClick={() => setAction('delete')}>
              <Trash2 className="size-4" />
              Remove Local
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-4">
            <CalendarClock className="size-8 text-orange-500" />

            <div>
              <p className="text-muted-foreground text-xs">
                Days Until Expiration
              </p>

              <p className="text-2xl font-semibold">{remaining ?? '—'}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center gap-4">
            <RefreshCw className="size-8 text-green-500" />

            <div>
              <p className="text-muted-foreground text-xs">Auto Renewal</p>

              <p className="text-lg font-semibold">
                {domain.autoRenew === null
                  ? 'Unknown'
                  : domain.autoRenew
                    ? 'Enabled'
                    : 'Disabled'}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center gap-4">
            <Lock className="size-8 text-blue-500" />

            <div>
              <p className="text-muted-foreground text-xs">Registrar Lock</p>

              <p className="text-lg font-semibold">
                {domain.locked === null
                  ? 'Unknown'
                  : domain.locked
                    ? 'Locked'
                    : 'Unlocked'}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
      <div className="border-border shrink-0 overflow-x-auto border-b">
        <TabsList className={tabListClass}>
          <TabsTrigger value="overview" className={tabClass}><LabelIcon label="Overview" />Overview</TabsTrigger>

          <TabsTrigger value="zone" className={tabClass}><LabelIcon label="Zone & DNS" />Zone & DNS</TabsTrigger>

          <TabsTrigger value="renewal" className={tabClass}><LabelIcon label="Renewal" />Renewal</TabsTrigger>

          <TabsTrigger value="workflows" className={tabClass}><LabelIcon label="Workflows" />Workflows</TabsTrigger>

          <TabsTrigger value="transfer" className={tabClass}><LabelIcon label="Transfer Status" />Transfer Status</TabsTrigger>

          <TabsTrigger value="jsonb" className={tabClass}><LabelIcon label="Raw JSON" />Raw JSON</TabsTrigger>
        </TabsList>
      </div>

        <TabsContent value="overview">
          <div className="rounded-md border bg-card">
            {rows.map(([label, value]) => (
              <DetailRow key={label} label={label}>
                {label === 'Domain Name' ? <CopyText value={domain.domainName} /> : (value ?? '—')}
              </DetailRow>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="zone">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="size-5" />
                Associated Cloudflare Zone
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-4">
              {zonesQuery.isFetching && !matchingZone ? (
                <Skeleton className="h-24" />
              ) : zonesQuery.isError ? (
                <p className="text-destructive text-sm">
                  Unable to load zones.
                </p>
              ) : matchingZone ? (
                <>
                  <div className="rounded-lg border p-4">
                    <p className="font-medium">{matchingZone.name}</p>

                    <p className="mt-1 font-mono text-xs break-all">
                      {matchingZone.zoneId}
                    </p>

                    <Badge variant="outline" className="mt-2">
                      {matchingZone.status}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      onClick={() =>
                        navigate(
                          `/cloudflare/zones/${encodeURIComponent(accountId)}/${encodeURIComponent(matchingZone.zoneId)}`
                        )
                      }
                    >
                      <Globe className="size-4" />
                      Manage Zone
                    </Button>

                    <Button
                      onClick={() =>
                        navigate(
                          `/cloudflare/dns-records/${encodeURIComponent(accountId)}/${encodeURIComponent(matchingZone.zoneId)}`
                        )
                      }
                    >
                      <Server className="size-4" />
                      Manage DNS
                    </Button>
                  </div>
                </>
              ) : (
                <div className="space-y-3">
                  <p className="text-muted-foreground text-sm">
                    No matching zone found in local inventory. Synchronize
                    Cloudflare Zones.
                  </p>

                  <Button
                    variant="outline"
                    onClick={() =>
                      navigate(
                        `/cloudflare/zones?accountId=${encodeURIComponent(accountId)}`
                      )
                    }
                  >
                    View Zones
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="renewal">
          <Card>
            <CardHeader>
              <CardTitle>Renewal Settings</CardTitle>
            </CardHeader>

            <CardContent className="space-y-4">
              <p>Expiration: {formatDate(domain.domainExpiresAt)}</p>

              <p>
                Automatic renewal:{' '}
                {domain.autoRenew === null
                  ? 'Unknown'
                  : domain.autoRenew
                    ? 'Enabled'
                    : 'Disabled'}
              </p>

              <Button onClick={() => setAction('renewal')}>
                Change Renewal Settings
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="workflows">
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                onClick={() => setWorkflowType('registration')}
              >
                Registration Status
              </Button>

              <Button
                variant="outline"
                onClick={() => setWorkflowType('update')}
              >
                Update Status
              </Button>
            </div>

            {workflowType && (
              <DomainWorkflowPanel
                key={workflowType}
                params={params}
                operation={workflowType}
                onSucceeded={handleSync}
              />
            )}
          </div>
        </TabsContent>

        <TabsContent value="transfer">
          <Card>
            <CardHeader>
              <CardTitle>Transfer Workflow</CardTitle>
            </CardHeader>

            <CardContent>
              {transferQuery.isFetching ? (
                <Skeleton className="h-32" />
              ) : transferQuery.isError ? (
                <p className="text-muted-foreground text-sm">
                  Transfer status unavailable. There may be no transfer workflow
                  for this domain.
                </p>
              ) : (
                <pre
                  className="bg-muted max-h-96 overflow-auto rounded-lg p-4
                    text-xs"
                >
                  {JSON.stringify(transferQuery.currentData, null, 2)}
                </pre>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="jsonb">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Domain Metadata</CardTitle>

                <Button
                  variant="outline"
                  size="sm"
                  disabled={!detailsQuery.currentData}
                  onClick={() =>
                    copyToClipboard(
                      JSON.stringify(detailsQuery.currentData, null, 2),

                      'Domain JSON'
                    )
                  }
                >
                  <Copy className="size-4" />
                  Copy JSON
                </Button>
              </div>
            </CardHeader>

            <CardContent>
              {detailsQuery.isFetching ? (
                <Skeleton className="h-48" />
              ) : detailsQuery.isError ? (
                <p className="text-destructive">
                  Unable to load domain details.
                </p>
              ) : (
                <AppJsonViewer data={detailsQuery.currentData} title="Domain JSON" copyable />
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {action === 'renewal' && (
        <DomainAutoRenewModal
          domain={domain}
          open
          onOpenChange={(open) => {
            if (!open) setAction(null);
          }}
        />
      )}

      {action === 'delete' && (
        <DeleteLocalDomainModal
          domain={domain}
          open
          onOpenChange={(open) => {
            if (!open) setAction(null);
          }}
          onDeleted={backToDomains}
        />
      )}
    </div>
  );
}
