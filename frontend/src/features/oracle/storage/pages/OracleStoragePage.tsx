import { useMemo, useState } from 'react';

import { useSearchParams } from 'react-router-dom';

import {
  HardDrive,
  DatabaseBackup,
  Layers,
  RefreshCw,
  Search,
} from 'lucide-react';

import AppPageHeader from '@/components/common/AppPageHeader';

import { Button } from '@/components/ui/button';

import { Input } from '@/components/ui/input';

import { Skeleton } from '@/components/ui/skeleton';

import { Card, CardContent } from '@/components/ui/card';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import { useGetOracleStorageQuery } from '../api/oracleStorageApi';

import { useGetOracleTenanciesQuery } from '../../tenancies';

import StorageCard from '../components/StorageCard';

import SyncStorageButton from '../components/SyncStorageButton';

const STORAGE_TYPES = [
  'BLOCK_VOLUME',

  'BOOT_VOLUME',

  'BLOCK_VOLUME_BACKUP',

  'BOOT_VOLUME_BACKUP',

  'VOLUME_GROUP',

  'VOLUME_GROUP_BACKUP',
] as const;

export default function OracleStoragePage() {
  const [params, setParams] = useSearchParams();

  const tenancyId = params.get('tenancyId') ?? 'all';

  const compartmentId = params.get('compartmentId') ?? 'all';

  const type = params.get('type') ?? 'all';

  const [search, setSearch] = useState('');

  const [region, setRegion] = useState('all');

  const [status, setStatus] = useState('all');

  const {
    data: resources = [],
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useGetOracleStorageQuery();

  const { data: tenancies = [] } = useGetOracleTenanciesQuery();

  const regions = [
    ...new Set(resources.map((resource) => resource.region)),
  ].sort();

  const statuses = [
    ...new Set(
      resources
        .map((resource) => resource.lifecycleState)
        .filter((value): value is string => !!value)
    ),
  ];

  const filtered = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    return resources.filter((resource) => {
      if (tenancyId !== 'all' && resource.tenancyId !== tenancyId) return false;

      if (compartmentId !== 'all' && resource.compartmentId !== compartmentId)
        return false;

      if (type !== 'all' && resource.resourceType !== type) return false;

      if (region !== 'all' && resource.region !== region) return false;

      if (status !== 'all' && resource.lifecycleState !== status) return false;

      return [resource.displayName, resource.resourceId, resource.region].some(
        (value) => value?.toLowerCase().includes(keyword)
      );
    });
  }, [resources, tenancyId, compartmentId, type, region, status, search]);

  const volumes = resources.filter(
    (resource) =>
      ['BLOCK_VOLUME', 'BOOT_VOLUME'].includes(resource.resourceType) &&
      resource.lifecycleState !== 'TERMINATED'
  );

  const capacity = volumes.reduce(
    (total, resource) => total + (resource.sizeInGBs ?? 0),

    0
  );

  const backups = resources.filter(
    (resource) =>
      resource.resourceType.includes('BACKUP') &&
      resource.lifecycleState !== 'TERMINATED'
  );

  function updateParam(key: string, value: string) {
    setParams((previous) => {
      const next = new URLSearchParams(previous);

      if (value === 'all') {
        next.delete(key);
      } else {
        next.set(key, value);
      }

      if (key === 'tenancyId') {
        next.delete('compartmentId');
      }

      return next;
    });
  }

  return (
    <div className="oracle-density space-y-3">
      <AppPageHeader
        title="Block Storage"

        subtitle="Manage Oracle volumes, backups and storage resources"

        actions={
          <div className="flex flex-wrap gap-2">
            <SyncStorageButton />

            {tenancyId !== 'all' && <SyncStorageButton tenancyId={tenancyId} />}

            <Button
              variant="outline"

              disabled={isFetching}

              onClick={() => void refetch()}
            >
              <RefreshCw className="size-4" />
              Refresh
            </Button>
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: 'Total Resources',
            value: resources.length,
            icon: Layers,
          },
          {
            label: 'Volumes',
            value: volumes.length,
            icon: HardDrive,
          },
          {
            label: 'Total Capacity',
            value: `${capacity} GB`,
            icon: HardDrive,
          },
          {
            label: 'Backups',
            value: backups.length,
            icon: DatabaseBackup,
          },
        ].map((stat) => (
          <Card key={stat.label}>
            <CardContent className="oracle-metric-content flex items-center gap-2 p-2">
              <div className="oracle-metric-icon bg-sky-500/10 rounded-md p-2">
                <stat.icon className="size-4 text-sky-500" />
              </div>

              <div>
                <p className="text-muted-foreground text-sm">{stat.label}</p>

                <p className="text-lg font-semibold">{stat.value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-card p-2">
        <label className="flex items-center gap-2 text-xs font-medium">
          Resource type
          <select className="oracle-select min-w-44" value={type} onChange={event=>updateParam('type',event.target.value)}>
            <option value="all">All Resources</option>
            {STORAGE_TYPES.map(item=><option key={item} value={item}>{item.replaceAll('_',' ')}</option>)}
          </select>
        </label>
      </div>

      <Card size="sm">
        <CardContent className="grid gap-3 p-3 md:grid-cols-2 xl:grid-cols-4">
          <div className="relative">
            <Search
              className="text-muted-foreground absolute top-2.5 left-3 size-4"
            />

            <Input
              className="pl-9"

              placeholder="Search storage..."

              value={search}

              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <Select
            value={tenancyId}

            onValueChange={(value) => updateParam('tenancyId', value)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>

            <SelectContent>
              <SelectItem value="all">All Tenancies</SelectItem>

              {tenancies.map((tenancy) => (
                <SelectItem
                  key={tenancy.tenancyId}

                  value={tenancy.tenancyId}
                >
                  {tenancy.accountName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={region} onValueChange={setRegion}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>

            <SelectContent>
              <SelectItem value="all">All Regions</SelectItem>

              {regions.map((item) => (
                <SelectItem key={item} value={item}>
                  {item}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>

            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>

              {statuses.map((item) => (
                <SelectItem key={item} value={item}>
                  {item}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <p className="text-muted-foreground text-sm">
        Showing {filtered.length} of {resources.length} resources
      </p>

      {isLoading ? (
        <div className="oracle-resource-grid grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-40 rounded-lg" />
          ))}
        </div>
      ) : isError ? (
        <Card size="sm">
          <CardContent className="p-10 text-center">
            Unable to load storage resources.
            <Button
              className="ml-3"

              onClick={() => void refetch()}
            >
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed p-3 text-center">
          <HardDrive className="text-muted-foreground mx-auto size-12" />

          <h3 className="my-4 font-semibold">No Storage Resources Found</h3>

          <SyncStorageButton />
        </div>
      ) : (
        <div className="oracle-resource-grid grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
          {filtered.map((resource) => (
            <StorageCard
              key={`${resource.tenancyId}:${resource.resourceId}`}

              resource={resource}

              tenancyName={
                tenancies.find(
                  (tenancy) => tenancy.tenancyId === resource.tenancyId
                )?.accountName
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
