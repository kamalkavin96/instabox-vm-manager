import type { ReactNode } from 'react';

import {
  FolderKanban,
  Building2,
  Clock3,
  Copy,
  type LucideIcon,
} from 'lucide-react';

import { Link } from 'react-router-dom';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';

import { aivenPaths } from '../../constants/aiven.paths';

import { formatProjectDate } from '../utils/project.utils';

import type { AivenProject } from '../types/aivenProject.types';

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
        aria-label="Copy value"
        onClick={handleCopy}
      >
        <Copy className="text-muted-foreground size-3.5" />
      </Button>
    </div>
  );
}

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

      <dd className="text-sm font-medium">{formatProjectDate(value)}</dd>
    </div>
  );
}

export function ProjectOverview({ project }: { project: AivenProject }) {
  return (
    <div
      className="grid grid-cols-1 items-start gap-4
        xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"
    >
      {/* PROJECT INFORMATION */}

      <InformationCard title="Project Information" icon={FolderKanban}>
        <dl className="divide-border divide-y">
          <InformationField label="Project Name">
            {project.projectId}
          </InformationField>

          <InformationField label="Project ID">
            <CopyableValue value={project.projectId} />
          </InformationField>

          <InformationField label="Account ID">
            <CopyableValue value={project.accountId} />
          </InformationField>

          <InformationField label="Billing Group ID">
            <CopyableValue value={project.billingGroupId} />
          </InformationField>

          <InformationField label="Parent ID">
            <CopyableValue value={project.parentId} />
          </InformationField>

          <InformationField label="Base Port">
            <span className="font-mono text-xs">{project.basePort ?? '—'}</span>
          </InformationField>

          <InformationField label="Database ID">
            <CopyableValue value={project.id} />
          </InformationField>
        </dl>
      </InformationCard>

      <div className="space-y-4">
        {/* PARENT ORGANIZATION */}

        <InformationCard title="Organization" icon={Building2}>
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div
                className="flex size-10 shrink-0 items-center justify-center
                  rounded-md bg-blue-500/10 text-blue-700 dark:text-blue-400"
              >
                <Building2 className="size-5" />
              </div>

              <div className="min-w-0">
                <Link
                  to={aivenPaths.organizationDetails(project.organizationId)}
                  className="text-primary text-sm font-medium break-words
                    hover:underline"
                >
                  {project.organizationName || project.organizationId}
                </Link>

                <p className="text-muted-foreground text-xs">
                  Parent organization
                </p>
              </div>
            </div>

            <CopyableValue value={project.organizationId} />
          </div>
        </InformationCard>

        {/* TIMESTAMPS */}

        <InformationCard title="Timestamps" icon={Clock3}>
          <dl className="space-y-4">
            <TimestampField
              label="Last Synchronized"
              value={project.syncedAt}
            />

            <TimestampField
              label="Registered Locally"
              value={project.createdAt}
            />

            <TimestampField
              label="Last Updated Locally"
              value={project.updatedAt}
            />
          </dl>
        </InformationCard>
      </div>
    </div>
  );
}
