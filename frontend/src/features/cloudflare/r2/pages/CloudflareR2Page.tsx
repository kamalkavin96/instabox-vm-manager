import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, RefreshCw, Search, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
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
import { useGetCloudflareAccountsQuery } from '../../accounts/api/cloudflareAccountApi';
import {
  useGetCloudflareR2BucketsQuery,
  useGetCloudflareR2BucketsByAccountQuery,
  useSyncCloudflareR2BucketsMutation,
} from '../api/cloudflareR2Api';
import { BucketTable } from '../components/BucketTable';
import { BucketStats } from '../components/BucketStats';
import { CreateBucketModal } from '../components/CreateBucketModal';
import { SyncBucketsButton } from '../components/SyncBucketsButton';

export default function CloudflareR2Page() {
  const [searchParams, setSearchParams] = useSearchParams();
  const accountId = searchParams.get('accountId') ?? 'all';
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [syncingAll, setSyncingAll] = useState(false);

  const accountsQuery = useGetCloudflareAccountsQuery();
  const accounts = accountsQuery.currentData ?? [];

  const allQuery = useGetCloudflareR2BucketsQuery(undefined, {
    skip: accountId !== 'all',
  });

  const accountQuery = useGetCloudflareR2BucketsByAccountQuery(accountId, {
    skip: accountId === 'all',
  });

  const activeQuery = accountId === 'all' ? allQuery : accountQuery;
  const buckets = activeQuery.currentData ?? [];

  const [syncBuckets] = useSyncCloudflareR2BucketsMutation();

  const filteredBuckets = buckets.filter((bucket) => {
    const keyword = search.toLowerCase().trim();
    return (
      bucket.bucketName.toLowerCase().includes(keyword) ||
      (bucket.location && bucket.location.toLowerCase().includes(keyword)) ||
      (bucket.jurisdiction && bucket.jurisdiction.toLowerCase().includes(keyword))
    );
  });

  const handleSyncAll = async () => {
    setSyncingAll(true);
    let successful = 0;
    let failed = 0;
    try {
      for (const account of accounts) {
        try {
          await syncBuckets({
            accountId: account.accountId,
            removeMissing: false,
          }).unwrap();
          successful++;
        } catch {
          failed++;
        }
      }
      if (failed) {
        toast.warning(`${successful} accounts synced, ${failed} failed`);
      } else {
        toast.success(`${successful} accounts synchronized`);
      }
    } finally {
      setSyncingAll(false);
    }
  };

  return (
    <div className="space-y-6">
      <AppPageHeader
        title="Cloudflare R2 Storage"
        subtitle="Manage S3-compatible object storage buckets and data"
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              disabled={activeQuery.isFetching}
              onClick={() => activeQuery.refetch()}
            >
              <RefreshCw className="size-4" />
              Refresh
            </Button>

            {accountId !== 'all' ? (
              <SyncBucketsButton accountId={accountId} />
            ) : (
              <Button
                variant="outline"
                disabled={syncingAll || accounts.length === 0}
                onClick={handleSyncAll}
              >
                {syncingAll ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <RefreshCw className="size-4" />
                )}
                Sync All Accounts
              </Button>
            )}

            <Button
              disabled={
                accountId === 'all' ||
                !accounts.some((account) => account.accountId === accountId)
              }
              onClick={() => setCreateOpen(true)}
            >
              <Plus className="size-4" />
              Create Bucket
            </Button>
          </div>
        }
      />

      <BucketStats buckets={buckets} />

      <div className="flex flex-wrap gap-3">
        <Select
          value={accountId}
          onValueChange={(value) => {
            setCreateOpen(false);
            setSearchParams(value === 'all' ? {} : { accountId: value });
          }}
        >
          <SelectTrigger className="w-[240px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Accounts</SelectItem>
            {accounts.map((account) => (
              <SelectItem key={account.accountId} value={account.accountId}>
                {account.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="relative min-w-[200px] flex-1">
          <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <Input
            className="pl-9"
            placeholder="Search R2 buckets by name, location, or jurisdiction..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {accountsQuery.isError && (
        <p className="text-destructive text-sm">Unable to load Cloudflare accounts.</p>
      )}

      {accountId === 'all' && (
        <p className="text-muted-foreground text-xs">
          Select a Cloudflare account above to create an R2 bucket.
        </p>
      )}

      {activeQuery.isFetching && !activeQuery.currentData ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : activeQuery.isError ? (
        <Card>
          <CardContent className="space-y-4 py-8 text-center">
            <p>Unable to load R2 buckets.</p>
            <Button variant="outline" onClick={() => activeQuery.refetch()}>
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : (
        <BucketTable buckets={filteredBuckets} isLoading={activeQuery.isFetching} />
      )}

      {accountId !== 'all' && (
        <CreateBucketModal
          isOpen={createOpen}
          onClose={() => setCreateOpen(false)}
          accountId={accountId}
        />
      )}
    </div>
  );
}
