import { Tags, Mail, type LucideIcon } from 'lucide-react';

import { hasProjectMetadata } from '../utils/project.utils';

function formatValue(value: unknown): string {
  if (value === null || value === undefined) {
    return '—';
  }

  if (typeof value === 'object') {
    return JSON.stringify(value, null, 2);
  }

  return String(value);
}

function MetadataValue({ value }: { value: unknown }) {
  if (typeof value === 'object' && value !== null) {
    return (
      <pre
        className="bg-muted max-w-full overflow-auto rounded-md p-3 font-mono
          text-xs break-all whitespace-pre-wrap"
      >
        {formatValue(value)}
      </pre>
    );
  }

  return <span className="text-sm break-all">{formatValue(value)}</span>;
}

interface MetadataPanelProps {
  title: string;
  icon: LucideIcon;
  value: unknown;
  emptyMessage: string;
}

function MetadataPanel({
  title,
  icon: Icon,
  value,
  emptyMessage,
}: MetadataPanelProps) {
  return (
    <section className="bg-card rounded-lg border">
      <div className="flex items-center gap-2 border-b px-4 py-3">
        <Icon className="text-muted-foreground size-4" />

        <h3 className="text-sm font-semibold">{title}</h3>
      </div>

      {!hasProjectMetadata(value) ? (
        <div
          className="flex min-h-48 flex-col items-center justify-center gap-3
            p-6"
        >
          <div
            className="bg-muted flex size-10 items-center justify-center
              rounded-md"
          >
            <Icon className="text-muted-foreground size-5" />
          </div>

          <p className="text-muted-foreground text-sm">{emptyMessage}</p>
        </div>
      ) : Array.isArray(value) ? (
        <div className="divide-y">
          {value.map((item, index) => (
            <div key={index} className="px-4 py-3">
              <MetadataValue value={item} />
            </div>
          ))}
        </div>
      ) : typeof value === 'object' && value !== null ? (
        <dl className="divide-y">
          {Object.entries(value).map(([key, item]) => (
            <div
              key={key}
              className="grid grid-cols-1 gap-2 px-4 py-3
                sm:grid-cols-[180px_minmax(0,1fr)]"
            >
              <dt
                className="text-muted-foreground text-xs font-medium break-all"
              >
                {key}
              </dt>

              <dd className="min-w-0">
                <MetadataValue value={item} />
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <div className="p-4">
          <MetadataValue value={value} />
        </div>
      )}
    </section>
  );
}

export function ProjectTags({ tags }: { tags: unknown }) {
  return (
    <MetadataPanel
      title="Project Tags"
      icon={Tags}
      value={tags}
      emptyMessage="No tags configured for this project."
    />
  );
}

export function ProjectTechnicalContacts({ contacts }: { contacts: unknown }) {
  return (
    <MetadataPanel
      title="Technical Contacts"
      icon={Mail}
      value={contacts}
      emptyMessage="No technical contacts configured."
    />
  );
}
