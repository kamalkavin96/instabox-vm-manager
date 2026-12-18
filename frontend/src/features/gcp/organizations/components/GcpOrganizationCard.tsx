import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import {
  Building2,
  ArrowUpRight,
  Copy,
  Check,
  Clock3,
  Circle,
  Fingerprint,
  Hash,
  Network,
} from 'lucide-react';

import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from '@/components/ui/card';

import type { GcpOrganization } from '../types/gcpOrganization.types';

interface Props {
  organization: GcpOrganization;
  accountName?: string;
}

type CopyField = 'organizationId' | 'directoryCustomerId' | 'resourceName';

// ==========================================
// STATUS CONFIGURATION
// ==========================================

const getStatusConfig = (state?: string | null) => {
  switch (state) {
    case 'ACTIVE':
      return {
        label: 'Active',
        className:
          'border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
        dotClassName: 'fill-emerald-500 text-emerald-500',
      };

    case 'DELETE_REQUESTED':
      return {
        label: 'Deletion Requested',
        className:
          'border-red-500/20 bg-red-500/10 text-red-700 dark:text-red-400',
        dotClassName: 'fill-red-500 text-red-500',
      };

    default:
      return {
        label: state || 'Unknown',
        className: 'border-border bg-muted text-muted-foreground',
        dotClassName: 'fill-muted-foreground text-muted-foreground',
      };
  }
};

// ==========================================
// DATE FORMATTER
// ==========================================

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

// ==========================================
// ORGANIZATION CARD
// ==========================================

export default function GcpOrganizationCard({
  organization,
  accountName,
}: Props) {
  const navigate = useNavigate();

  const [copiedField, setCopiedField] = useState<CopyField | null>(null);

  const status = getStatusConfig(organization.state);

  const displayName = organization.displayName || organization.organizationId;

  const displayAccountName = accountName || `Account ${organization.accountId}`;

  // ==========================================
  // COPY TO CLIPBOARD
  // ==========================================

  const copyValue = async (field: CopyField, value?: string | null) => {
    if (!value) return;

    try {
      await navigator.clipboard.writeText(value);

      setCopiedField(field);

      const messages: Record<CopyField, string> = {
        organizationId: 'Organization ID copied',
        directoryCustomerId: 'Directory Customer ID copied',
        resourceName: 'Resource name copied',
      };

      toast.success(messages[field]);
    } catch {
      toast.error('Unable to copy value');
    }
  };

  // ==========================================
  // NAVIGATION
  // ==========================================

  const openOrganization = () => {
    navigate(
      `/gcp/organizations/${organization.accountId}/${organization.organizationId}`
    );
  };

  // ==========================================
  // METADATA CONFIGURATION
  // ==========================================

  const metadata = [
    {
      field: 'directoryCustomerId' as const,
      label: 'Customer ID',
      value: organization.directoryCustomerId,
      icon: Fingerprint,
    },
    {
      field: 'resourceName' as const,
      label: 'Resource',
      value: organization.resourceName,
      icon: Network,
    },
  ];

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <Card
      className="group border-border bg-card hover:border-primary/30 flex h-full
        min-w-0 flex-col gap-0 overflow-hidden rounded-xl border py-0 shadow-sm
        transition-all duration-200 hover:shadow-md"
    >
      {/* ==================================
                HEADER
            ================================== */}

      <CardHeader className="min-w-0 space-y-3 p-4">
        <div className="flex min-w-0 items-start gap-3">
          {/* ORGANIZATION ICON */}

          <div
            className="flex size-10 shrink-0 items-center justify-center
              rounded-lg border border-blue-500/15 bg-blue-500/10 text-blue-600
              dark:text-blue-400"
          >
            <Building2 className="size-5" />
          </div>

          {/* ORGANIZATION NAME */}

          <div className="min-w-0 flex-1">
            <button
              type="button"
              title={displayName}
              onClick={openOrganization}
              className="text-foreground hover:text-primary
                focus-visible:ring-ring block w-full truncate text-left text-sm
                leading-6 font-semibold transition-colors focus-visible:ring-2
                focus-visible:outline-none"
            >
              {displayName}
            </button>

            <p
              title={displayAccountName}
              className="text-muted-foreground truncate text-xs leading-5"
            >
              {displayAccountName}
            </p>
          </div>
        </div>

        {/* STATUS BADGES */}

        <div className="flex flex-wrap items-center gap-1.5">
          <Badge
            variant="outline"
            className={`gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-medium
              ${status.className} `}
          >
            <Circle className={`size-1.5 ${status.dotClassName} `} />

            {status.label}
          </Badge>

          <Badge
            variant="outline"
            className="gap-1 rounded-md border-blue-500/20 bg-blue-500/10 px-2
              py-0.5 text-[11px] font-medium text-blue-700 dark:text-blue-400"
          >
            <Building2 className="size-3" />
            Organization
          </Badge>
        </div>
      </CardHeader>

      {/* ==================================
                ORGANIZATION INFORMATION
            ================================== */}

      <CardContent className="min-w-0 flex-1 space-y-4 px-4 pb-4">
        <div
          className="divide-border/70 border-border/70 bg-muted/20 min-w-0
            divide-y rounded-lg border"
        >
          {/* ORGANIZATION ID */}

          <div className="min-w-0 space-y-1 px-3 py-2.5">
            <p className="text-muted-foreground text-[11px] font-medium">
              Organization ID
            </p>

            <div className="flex min-w-0 items-center gap-2">
              <span
                title={organization.organizationId}
                className="text-foreground min-w-0 flex-1 truncate font-mono
                  text-xs font-medium"
              >
                {organization.organizationId || '—'}
              </span>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                title="Copy organization ID"
                aria-label="Copy organization ID"
                disabled={!organization.organizationId}
                className="text-muted-foreground hover:text-foreground size-6
                  shrink-0"
                onClick={() =>
                  copyValue('organizationId', organization.organizationId)
                }
                onBlur={() => setCopiedField(null)}
              >
                {copiedField === 'organizationId' ? (
                  <Check className="size-3.5 text-emerald-500" />
                ) : (
                  <Copy className="size-3.5" />
                )}
              </Button>
            </div>
          </div>

          {/* CUSTOMER ID AND RESOURCE NAME */}

          {metadata.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.field}
                className="flex min-w-0 items-center gap-2 px-3 py-2.5"
              >
                <Icon className="text-muted-foreground size-3.5 shrink-0" />

                <span className="text-muted-foreground shrink-0 text-xs">
                  {item.label}
                </span>

                <span
                  title={item.value ?? ''}
                  className="min-w-0 flex-1 truncate text-right font-mono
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
                  className="text-muted-foreground hover:text-foreground size-6
                    shrink-0"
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
            );
          })}
        </div>

        {/* ==================================
                    ADDITIONAL INFORMATION
                ================================== */}

        <div className="min-w-0 space-y-2">
          <div className="flex items-center gap-1.5">
            <Network className="text-muted-foreground size-3.5" />

            <span className="text-muted-foreground text-xs font-medium">
              Resource Information
            </span>
          </div>

          <div className="flex min-h-6 min-w-0 flex-wrap items-center gap-1.5">
            <Badge
              variant="secondary"
              className="border-border/50 bg-muted gap-1 rounded-md border px-2
                py-0.5 text-[10px] font-normal"
            >
              <Network className="size-3" />
              Global Resource
            </Badge>

            <Badge
              variant="secondary"
              className="border-border/50 bg-muted gap-1 rounded-md border px-2
                py-0.5 text-[10px] font-normal"
            >
              <Hash className="size-3" />
              Account: {organization.accountId}
            </Badge>
          </div>
        </div>
      </CardContent>

      {/* ==================================
                FOOTER
            ================================== */}

      <CardFooter
        className="border-border bg-muted/25 mt-auto flex min-w-0 flex-wrap
          items-center justify-between gap-3 border-t px-4 py-3"
      >
        {/* LAST SYNCHRONIZED */}

        <div className="flex min-w-0 flex-1 items-center gap-2">
          <Clock3 className="text-muted-foreground size-3.5 shrink-0" />

          <div className="min-w-0">
            <p className="text-muted-foreground text-[10px]">
              Last synchronized
            </p>

            <p
              title={formatDate(organization.syncedAt)}
              className="text-muted-foreground truncate text-[11px] font-medium"
            >
              {formatDate(organization.syncedAt)}
            </p>
          </div>
        </div>

        {/* MANAGE BUTTON */}

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={openOrganization}
          className="bg-background hover:border-primary/30 hover:bg-primary/5
            hover:text-primary h-8 shrink-0 gap-1.5 rounded-md px-3 text-xs
            font-medium transition-colors"
        >
          Manage
          <ArrowUpRight className="size-3.5" />
        </Button>
      </CardFooter>
    </Card>
  );
}
