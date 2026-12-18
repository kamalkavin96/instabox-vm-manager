import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import {
  Cloud,
  Building2,
  FolderKanban,
  Mail,
  Copy,
  Check,
  ShieldCheck,
  ShieldAlert,
  ArrowUpRight,
  Clock3,
} from 'lucide-react';

import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import {
  Card,
  CardHeader,
  CardContent,
  CardFooter,
} from '@/components/ui/card';

import type { GcpAccount } from '../types/gcpOrganization.types';

import SyncGcpOrganizationsButton from './SyncGcpOrganizationsButton';

interface Props {
  account: GcpAccount;
}

type CopyField = 'email' | 'projectId';

const formatDate = (value?: string | null) => {
  if (!value) return 'Not synchronized';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Unknown';
  }

  return date.toLocaleString(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export default function GcpAccountCard({ account }: Props) {
  const navigate = useNavigate();

  const [copiedField, setCopiedField] = useState<CopyField | null>(null);

  const verified = account.credentialsVerified;

  const StatusIcon = verified ? ShieldCheck : ShieldAlert;

  const openAccount = () => {
    navigate(`/gcp/organizations/accounts/${account.id}`);
  };

  const copyValue = async (field: CopyField, value?: string | null) => {
    if (!value) return;

    try {
      await navigator.clipboard.writeText(value);

      setCopiedField(field);

      toast.success(
        field === 'email'
          ? 'Service account email copied'
          : 'Home project ID copied'
      );
    } catch {
      toast.error('Unable to copy value');
    }
  };

  const metadata = [
    {
      field: 'email' as const,
      label: 'Service Account Email',
      value: account.clientEmail,
      icon: Mail,
    },
    {
      field: 'projectId' as const,
      label: 'Home Project ID',
      value: account.homeProjectId,
      icon: FolderKanban,
    },
  ];

  return (
    <Card
      className="group border-border bg-card hover:border-primary/30 flex h-full
        min-w-0 flex-col gap-0 overflow-hidden rounded-xl border py-0 shadow-sm
        transition-all duration-200 hover:shadow-md"
    >
      {/* HEADER */}

      <CardHeader className="min-w-0 space-y-3 p-4">
        <div className="flex min-w-0 items-start gap-3">
          <div
            className="flex size-10 shrink-0 items-center justify-center
              rounded-lg border border-blue-500/15 bg-blue-500/10 text-blue-600
              dark:text-blue-400"
          >
            <Cloud className="size-5" />
          </div>

          <div className="min-w-0 flex-1">
            <button
              type="button"
              title={account.accountName}
              onClick={openAccount}
              className="text-foreground hover:text-primary
                focus-visible:ring-ring block w-full truncate text-left text-sm
                leading-6 font-semibold transition-colors focus-visible:ring-2
                focus-visible:outline-none"
            >
              {account.accountName}
            </button>

            <p className="text-muted-foreground truncate text-xs leading-5">
              Google Cloud Account
            </p>
          </div>
        </div>

        {/* STATUS BADGES */}

        <div className="flex flex-wrap items-center gap-1.5">
          <Badge
            variant="outline"
            className={`gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-medium
              ${
                verified
                  ? `border-emerald-500/20 bg-emerald-500/10 text-emerald-700
                    dark:text-emerald-400`
                  : `border-amber-500/20 bg-amber-500/10 text-amber-700
                    dark:text-amber-400`
              } `}
          >
            <StatusIcon className="size-3" />

            {verified ? 'Verified' : 'Unverified'}
          </Badge>

          <Badge
            variant="outline"
            className="gap-1 rounded-md border-blue-500/20 bg-blue-500/10 px-2
              py-0.5 text-[11px] font-medium text-blue-700 dark:text-blue-400"
          >
            <Cloud className="size-3" />
            Service Account
          </Badge>
        </div>
      </CardHeader>

      {/* ACCOUNT INFORMATION */}

      <CardContent className="min-w-0 flex-1 space-y-4 px-4 pb-4">
        <div
          className="divide-border/70 border-border/70 bg-muted/20 min-w-0
            divide-y rounded-lg border"
        >
          {metadata.map((item) => {
            const Icon = item.icon;

            return (
              <div key={item.field} className="min-w-0 space-y-1 px-3 py-2.5">
                <div className="flex items-center gap-1.5">
                  <Icon className="text-muted-foreground size-3" />

                  <p className="text-muted-foreground text-[11px] font-medium">
                    {item.label}
                  </p>
                </div>

                <div className="flex min-w-0 items-center gap-2">
                  <span
                    title={item.value ?? ''}
                    className="text-foreground min-w-0 flex-1 truncate font-mono
                      text-xs font-medium"
                  >
                    {item.value || '—'}
                  </span>

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    title={`Copy ${item.label}`}
                    aria-label={`Copy ${item.label}`}
                    disabled={!item.value}
                    className="text-muted-foreground hover:text-foreground
                      size-6 shrink-0"
                    onClick={() => copyValue(item.field, item.value)}
                    onBlur={() => setCopiedField(null)}
                  >
                    {copiedField === item.field ? (
                      <Check className="size-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="size-3.5" />
                    )}
                  </Button>
                </div>
              </div>
            );
          })}

          {/* ORGANIZATION COUNT */}

          <div className="flex min-w-0 items-center gap-2 px-3 py-3">
            <Building2 className="text-muted-foreground size-3.5 shrink-0" />

            <span className="text-muted-foreground flex-1 text-xs">
              Organizations
            </span>

            <span className="text-sm font-semibold tabular-nums">
              {account.organizationCount ?? '—'}
            </span>
          </div>
        </div>

        {/* RESOURCE INFORMATION */}

        <div className="space-y-2">
          <p className="text-muted-foreground text-xs font-medium">
            Account Information
          </p>

          <div className="flex min-h-6 flex-wrap items-center gap-1.5">
            <Badge
              variant="secondary"
              className="border-border/50 bg-muted rounded-md border px-2 py-0.5
                text-[10px] font-normal"
            >
              Account: {account.id}
            </Badge>

            {account.organizationCount === 0 && (
              <Badge
                variant="outline"
                className="rounded-md border-violet-500/20 bg-violet-500/10 px-2
                  py-0.5 text-[10px] font-medium text-violet-700
                  dark:text-violet-400"
              >
                No Visible Organizations
              </Badge>
            )}
          </div>
        </div>

        {/* LAST SYNCHRONIZED */}

        <div className="flex min-w-0 items-center gap-2">
          <Clock3 className="text-muted-foreground size-3.5 shrink-0" />

          <div className="min-w-0">
            <p className="text-muted-foreground text-[10px]">
              Last synchronized
            </p>

            <p
              title={formatDate(account.syncedAt)}
              className="text-muted-foreground truncate text-[11px] font-medium"
            >
              {formatDate(account.syncedAt)}
            </p>
          </div>
        </div>
      </CardContent>

      {/* FOOTER */}

      <CardFooter
        className="border-border bg-muted/25 mt-auto flex min-w-0 flex-wrap
          items-center justify-between gap-2 border-t px-4 py-3"
      >
        <SyncGcpOrganizationsButton
          accountId={account.id}
          label="Sync"
          className="h-8 gap-1.5 text-xs"
        />

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={openAccount}
          className="bg-background hover:border-primary/30 hover:bg-primary/5
            hover:text-primary h-8 shrink-0 gap-1.5 rounded-md px-3 text-xs
            font-medium"
        >
          Manage
          <ArrowUpRight className="size-3.5" />
        </Button>
      </CardFooter>
    </Card>
  );
}
