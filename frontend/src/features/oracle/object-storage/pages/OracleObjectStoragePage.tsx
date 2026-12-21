import { useState } from 'react';

import { useSearchParams } from 'react-router-dom';

import {
  Database,
  HardDrive,
  Files,
  Plus,
  Search,
  RefreshCw,
} from 'lucide-react';

import AppPageHeader from '@/components/common/AppPageHeader';

import { Button } from '@/components/ui/button';

import { Input } from '@/components/ui/input';

import { Skeleton } from '@/components/ui/skeleton';

import { Card, CardContent } from '@/components/ui/card';

import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from '@/components/ui/select';

import { useGetOracleBucketsQuery } from '../api/oracleObjectStorageApi';

import { useGetOracleTenanciesQuery } from '../../tenancies';

import BucketCard from '../components/BucketCard';

import BucketFormModal from '../components/BucketFormModal';

import SyncBucketsButton from '../components/SyncBucketsButton';

import { formatBytes } from '../utils/storage.utils';

export default function OracleObjectStoragePage() {
  const [params, setParams] = useSearchParams();

  const tenancyId = params.get('tenancyId') ?? 'all';

  const [search, setSearch] = useState('');

  const [region, setRegion] = useState('all');

  const [createOpen, setCreateOpen] = useState(false);

  const {
    data: buckets = [],

    isLoading,

    isFetching,

    isError,

    refetch,
  } = useGetOracleBucketsQuery();

  const { data: tenancies = [] } = useGetOracleTenanciesQuery();

  const regions = [...new Set(buckets.map((bucket) => bucket.region))];

  const filtered = buckets.filter(
    (bucket) =>
      (tenancyId === 'all' || bucket.tenancyId === tenancyId) &&
      (region === 'all' || bucket.region === region) &&
      bucket.bucketName
        .toLowerCase()

        .includes(search.toLowerCase())
  );

  const totalSize = buckets.reduce(
    (total, bucket) => total + (bucket.approximateSize ?? 0),

    0
  );

  const totalObjects = buckets.reduce(
    (total, bucket) => total + (bucket.approximateCount ?? 0),

    0
  );

  return (
    <div className="oracle-density space-y-3">
      <AppPageHeader
        title="Object Storage"

        subtitle="Create and manage buckets across Oracle tenancies"

        actions={
          <div className="flex flex-wrap gap-2">
            <SyncBucketsButton />

            {tenancyId !== 'all' && <SyncBucketsButton tenancyId={tenancyId} />}

            <Button
              variant="outline"

              disabled={isFetching}

              onClick={() => void refetch()}
            >
              <RefreshCw className="size-4" />
              Refresh
            </Button>

            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="size-4" />
              Create Bucket
            </Button>
          </div>
        }
      />

      <div className="grid gap-3 md:grid-cols-3">
        {[
          {
            label: 'Total Buckets',

            value: buckets.length,

            icon: Database,
          },

          {
            label: 'Known Storage Usage',

            value: formatBytes(totalSize),

            icon: HardDrive,
          },

          {
            label: 'Known Object Count',

            value: totalObjects,

            icon: Files,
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

      <Card size="sm">
        <CardContent className="grid gap-3 p-3 md:grid-cols-3">
          <div className="relative">
            <Search
              className="text-muted-foreground absolute top-2.5 left-3 size-4"
            />

            <Input
              className="pl-9"

              placeholder="Search buckets..."

              value={search}

              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <Select
            value={tenancyId}

            onValueChange={(value) => {
              setParams((previous) => {
                const next = new URLSearchParams(previous);

                if (value === 'all') {
                  next.delete('tenancyId');
                } else {
                  next.set('tenancyId', value);
                }

                return next;
              });
            }}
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

          <Select
            value={region}

            onValueChange={setRegion}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>

            <SelectContent>
              <SelectItem value="all">All Regions</SelectItem>

              {regions.map((item) => (
                <SelectItem
                  key={item}

                  value={item}
                >
                  {item}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="oracle-resource-grid grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton
              key={index}

              className="h-40 rounded-lg"
            />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-lg border p-10 text-center">
          Unable to load buckets.
          <Button
            variant="outline"

            className="ml-3"

            onClick={() => void refetch()}
          >
            Retry
          </Button>
        </div>
      ) : filtered.length === 0 ? (
        <div
          className="space-y-4 rounded-lg border border-dashed p-3 text-center"
        >
          <Database className="text-muted-foreground mx-auto size-12" />

          <h3 className="text-lg font-semibold">No Buckets Found</h3>

          <p className="text-muted-foreground text-sm">
            Create your first bucket or synchronize existing buckets.
          </p>

          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="size-4" />
            Create Bucket
          </Button>
        </div>
      ) : (
        <div className="oracle-resource-grid grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
          {filtered.map((bucket) => (
            <BucketCard
              key={bucket.id}

              bucket={bucket}

              tenancyName={
                tenancies.find((item) => item.tenancyId === bucket.tenancyId)
                  ?.accountName
              }
            />
          ))}
        </div>
      )}

      {createOpen && (
        <BucketFormModal
          open={createOpen}

          initialTenancyId={tenancyId === 'all' ? undefined : tenancyId}

          onClose={() => setCreateOpen(false)}
        />
      )}
    </div>
  );
}
