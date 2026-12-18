import type { ReactNode } from 'react';
import { Building2, Clock3, Copy, type LucideIcon } from 'lucide-react';

import { toast } from 'sonner';
import { Button } from '@/components/ui/button';

import type { AivenOrganization } from '../types/aivenOrganization.types';

function formatDateTime(value?: string | null): string {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  }).format(date);
}

// =============================================================
// INFORMATION CARD
// =============================================================

function InformationCard({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <section className="bg-card rounded-lg border">
      <div className="flex items-center gap-2 border-b px-4 py-3">
        <Icon className="text-muted-foreground size-4" />

        <h3 className="text-sm font-semibold">{title}</h3>
      </div>

      <div className="p-4">{children}</div>
    </section>
  );
}

// =============================================================
// INFORMATION FIELD
// =============================================================

function InformationField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div
      className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-[150px_minmax(0,1fr)]
        sm:gap-3"
    >
      <dt className="text-muted-foreground text-xs font-medium">{label}</dt>

      <dd className="min-w-0 text-sm break-words">{children ?? '—'}</dd>
    </div>
  );
}

// =============================================================
// COPYABLE VALUE
// =============================================================

function CopyableValue({ value }: { value?: string | null }) {
  if (!value) return <span>—</span>;

  async function handleCopy() {
    if (!value) return;

    try {
      await navigator.clipboard.writeText(value);
      toast.success('Copied to clipboard');
    } catch {
      toast.error('Unable to copy value');
    }
  }

  return (
    <div className="flex min-w-0 items-center gap-2">
      <span className="font-mono text-xs break-all">{value}</span>

      <Button
        variant="ghost"
        size="icon"
        className="size-6 shrink-0"
        title="Copy value"
        aria-label="Copy value"
        onClick={handleCopy}
      >
        <Copy className="text-muted-foreground size-3.5" />
      </Button>
    </div>
  );
}

// =============================================================
// TIMESTAMP FIELD
// =============================================================

function TimestampField({
  label,
  value,
}: {
  label: string;
  value?: string | null;
}) {
  return (
    <div className="space-y-1">
      <dt className="text-muted-foreground text-xs">{label}</dt>

      <dd className="text-sm font-medium">{formatDateTime(value)}</dd>
    </div>
  );
}

// =============================================================
// ORGANIZATION TIER
// =============================================================

export function OrganizationTierBadge({ tier }: { tier?: string | null }) {
  const normalized = tier?.trim().toLowerCase();

  return (
    <span
      className={`inline-flex items-center rounded px-2 py-0.5 text-[11px]
        font-semibold uppercase ${
          normalized === 'free'
            ? 'bg-green-500/10 text-green-700 dark:text-green-400'
            : normalized
              ? 'bg-violet-500/10 text-violet-700 dark:text-violet-400'
              : 'bg-muted text-muted-foreground'
        } `}
    >
      {tier || 'Unknown'}
    </span>
  );
}

// =============================================================
// ORGANIZATION OVERVIEW
// =============================================================

export function OrganizationOverview({
  organization,
}: {
  organization: AivenOrganization;
}) {
  return (
    <div
      className="grid grid-cols-1 items-start gap-4
        xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"
    >
      {/* ORGANIZATION INFORMATION */}

      <InformationCard title="Organization Information" icon={Building2}>
        <dl className="divide-border divide-y">
          <InformationField label="Organization Name">
            {organization.organizationName || '—'}
          </InformationField>

          <InformationField label="Organization ID">
            <CopyableValue value={organization.organizationId} />
          </InformationField>

          <InformationField label="Account ID">
            <CopyableValue value={organization.accountId} />
          </InformationField>

          <InformationField label="Tier">
            <OrganizationTierBadge tier={organization.tier} />
          </InformationField>

          <InformationField label="Database ID">
            <CopyableValue value={organization.id} />
          </InformationField>
        </dl>
      </InformationCard>

      {/* TIMESTAMPS */}

      <InformationCard title="Timestamps" icon={Clock3}>
        <dl className="space-y-4">
          <TimestampField
            label="Created in Aiven"
            value={organization.createTime}
          />

          <TimestampField
            label="Updated in Aiven"
            value={organization.updateTime}
          />

          <TimestampField
            label="Last Synchronized"
            value={organization.syncedAt}
          />

          <TimestampField
            label="Registered Locally"
            value={organization.createdAt}
          />

          <TimestampField
            label="Last Updated Locally"
            value={organization.updatedAt}
          />
        </dl>
      </InformationCard>
    </div>
  );
}
