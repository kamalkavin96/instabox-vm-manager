import {
  Cloud,
  Fingerprint,
  Globe2,
  KeyRound,
  ShieldCheck,
  ShieldAlert,
  Copy,
  ArrowUpRight,
  Clock3,
} from 'lucide-react';

import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import {
  Card,
  CardHeader,
  CardContent,
  CardFooter,
} from '@/components/ui/card';

import type { AwsAccount } from '../types/awsAccount.types';

import SyncAwsAccountsButton from './SyncAwsAccountsButton';

interface Props {
  account: AwsAccount;
}

export default function AwsAccountCard({ account }: Props) {
  const navigate = useNavigate();

  const expired = Boolean(
    account.credentialExpiresAt &&
    new Date(account.credentialExpiresAt).getTime() <= Date.now()
  );

  const verified = account.credentialsVerified && !expired;

  const openAccount = () => navigate(`/aws/accounts/${account.id}`);

  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);

      toast.success('Account number copied');
    } catch {
      toast.error('Unable to copy account number');
    }
  };

  return (
    <Card
      className="group border-border bg-card hover:border-primary/30 flex h-full
        min-w-0 flex-col gap-0 overflow-hidden rounded-xl py-0 shadow-sm
        transition-all duration-200 hover:shadow-md"
    >
      <CardHeader className="min-w-0 space-y-3 p-4">
        <div className="flex min-w-0 items-start gap-3">
          <div
            className="flex size-10 shrink-0 items-center justify-center
              rounded-lg border border-orange-500/15 bg-orange-500/10
              text-orange-600 dark:text-orange-400"
          >
            <Cloud className="size-5" />
          </div>

          <div className="min-w-0 flex-1">
            <button
              type="button"
              title={account.accountName}
              onClick={openAccount}
              className="hover:text-primary block w-full truncate text-left
                text-sm leading-6 font-semibold"
            >
              {account.accountName}
            </button>

            <p className="text-muted-foreground text-xs">Amazon Web Services</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <Badge
            variant="outline"
            className={`gap-1 rounded-md text-[11px] ${
              verified
                ? `border-emerald-500/20 bg-emerald-500/10 text-emerald-700
                  dark:text-emerald-400`
                : `border-amber-500/20 bg-amber-500/10 text-amber-700
                  dark:text-amber-400`
              }`}
          >
            {verified ? (
              <ShieldCheck className="size-3" />
            ) : (
              <ShieldAlert className="size-3" />
            )}

            {expired ? 'Expired' : verified ? 'Verified' : 'Unverified'}
          </Badge>

          <Badge
            variant="outline"
            className="gap-1 rounded-md border-orange-500/20 bg-orange-500/10
              text-[11px] text-orange-700 dark:text-orange-400"
          >
            <KeyRound className="size-3" />

            {account.authenticationType.replaceAll('_', ' ')}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="min-w-0 flex-1 space-y-4 px-4 pb-4">
        <div
          className="divide-border/70 border-border/70 bg-muted/20 min-w-0
            divide-y rounded-lg border"
        >
          <div className="space-y-1 p-3">
            <p className="text-muted-foreground text-[11px]">
              AWS Account Number
            </p>

            <div className="flex items-center gap-2">
              <Fingerprint className="text-muted-foreground size-3.5" />

              <span className="flex-1 font-mono text-xs">
                {account.accountNumber}
              </span>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-6"
                aria-label="Copy account number"
                onClick={() => copy(account.accountNumber)}
              >
                <Copy className="size-3.5" />
              </Button>
            </div>
          </div>

          <div className="flex items-center gap-2 p-3">
            <Globe2 className="text-muted-foreground size-3.5" />

            <span className="text-muted-foreground flex-1 text-xs">
              Default Region
            </span>

            <span className="font-mono text-xs">{account.defaultRegion}</span>
          </div>

          <div className="min-w-0 space-y-1 p-3">
            <p className="text-muted-foreground text-[11px]">Principal ARN</p>

            <p
              title={account.principalArn}
              className="truncate font-mono text-xs"
            >
              {account.principalArn}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Clock3 className="text-muted-foreground size-3.5" />

          <div>
            <p className="text-muted-foreground text-[10px]">
              Last synchronized
            </p>

            <p className="text-[11px] font-medium">
              {account.syncedAt
                ? new Date(account.syncedAt).toLocaleString()
                : 'Not synchronized'}
            </p>
          </div>
        </div>
      </CardContent>

      <CardFooter
        className="bg-muted/25 mt-auto flex flex-wrap justify-between gap-2
          border-t px-4 py-3"
      >
        <SyncAwsAccountsButton
          accountId={account.id}
          label="Sync"
          className="h-8 text-xs"
        />

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={openAccount}
          className="bg-background hover:border-primary/30 hover:bg-primary/5
            hover:text-primary h-8 gap-1.5 rounded-md px-3 text-xs"
        >
          Manage
          <ArrowUpRight className="size-3.5" />
        </Button>
      </CardFooter>
    </Card>
  );
}
