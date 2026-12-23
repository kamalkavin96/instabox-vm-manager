import { useMemo, useState } from 'react';

import {
  Cloud,
  Plus,
  RefreshCw,
  Search,
  AlertCircle,
} from 'lucide-react';

import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';

import { Card, CardContent } from '@/components/ui/card';



import AppPageHeader from '@/components/common/AppPageHeader';

import {
  useGetCloudflareAccountsQuery,
  useSyncCloudflareAccountMutation,
} from '../api/cloudflareAccountApi';

import AccountTable from '../components/AccountTable';
import { AccountStats } from '../components/AccountStats';
import { AddAccountModal } from '../components/AddAccountModal';

export default function CloudflareAccountsPage() {
  const [search, setSearch] = useState('');

  const [addOpen, setAddOpen] = useState(false);

  const [syncingAll, setSyncingAll] = useState(false);

  const {
    data: accounts = [],
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useGetCloudflareAccountsQuery();

  const [syncAccount] = useSyncCloudflareAccountMutation();

  const filteredAccounts = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) return accounts;

    return accounts.filter((account) =>
      [account.name, account.accountId, account.type].some((value) =>
        value?.toLowerCase().includes(keyword)
      )
    );
  }, [accounts, search]);

  const handleSyncAll = async () => {
    if (syncingAll || accounts.length === 0) {
      return;
    }

    setSyncingAll(true);

    let successful = 0;
    let failed = 0;

    try {
      for (const account of accounts) {
        try {
          await syncAccount(account.accountId).unwrap();

          successful++;
        } catch {
          failed++;
        }
      }

      if (failed === 0) {
        toast.success(`${successful} accounts synchronized`);
      } else {
        toast.warning(`${successful} synchronized, ${failed} failed`);
      }
    } finally {
      setSyncingAll(false);
    }
  };

  return (
    <div className="space-y-6">
      <AppPageHeader
        title="Cloudflare Accounts"
        subtitle="Manage your registered Cloudflare accounts"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              disabled={isFetching}
              onClick={() => refetch()}
            >
              <RefreshCw
                className={`size-4 ${isFetching ? 'animate-spin' : ''}`}
              />
              Refresh
            </Button>

            <Button
              variant="outline"
              disabled={syncingAll || isLoading || accounts.length === 0}
              onClick={handleSyncAll}
            >
              <RefreshCw
                className={`size-4 ${syncingAll ? 'animate-spin' : ''}`}
              />

              {syncingAll ? 'Syncing...' : 'Sync All'}
            </Button>

            <Button onClick={() => setAddOpen(true)}>
              <Plus className="size-4" />
              Add Account
            </Button>
          </div>
        }
      />

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-28 rounded-xl" />
          ))}
        </div>
      ) : (
        <AccountStats accounts={accounts} />
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-sm">
          <Search
            className="text-muted-foreground absolute top-1/2 left-3 size-4
              -translate-y-1/2"
          />

          <Input
            placeholder="Search accounts..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="pl-9"
          />
        </div>

        <div className="flex items-center gap-3">
          <span className="text-muted-foreground text-sm">
            {filteredAccounts.length} of {accounts.length} accounts
          </span>
        </div>
      </div>

      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : isError ? (
        <Card>
          <CardContent className="flex flex-col items-center py-12">
            <AlertCircle className="text-destructive size-10" />

            <h3 className="mt-4 font-semibold">Unable to load accounts</h3>

            <p className="text-muted-foreground mt-1 text-sm">
              Check the backend connection and try again.
            </p>

            <Button
              variant="outline"
              className="mt-4"
              onClick={() => refetch()}
            >
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : filteredAccounts.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center py-16">
            <div className="rounded-full bg-orange-500/10 p-5">
              <Cloud className="size-10 text-orange-500" />
            </div>

            <h3 className="mt-4 text-lg font-semibold">
              {accounts.length === 0
                ? 'No Cloudflare accounts'
                : 'No matching accounts'}
            </h3>

            <p className="text-muted-foreground mt-1 text-sm">
              {accounts.length === 0
                ? 'Register your first Cloudflare account.'
                : 'Try a different search keyword.'}
            </p>

            <Button
              className="mt-5"
              onClick={() => {
                if (accounts.length === 0) {
                  setAddOpen(true);
                } else {
                  setSearch('');
                }
              }}
            >
              {accounts.length === 0 ? 'Add Account' : 'Clear Search'}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <AccountTable accounts={filteredAccounts} />
      )}

      <AddAccountModal
        open={addOpen}
        onOpenChange={setAddOpen}
        registeredAccountIds={accounts.map((account) => account.accountId)}
      />
    </div>
  );
}
