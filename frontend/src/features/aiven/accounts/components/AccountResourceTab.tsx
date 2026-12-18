import { Building2, FolderKanban, Server, type LucideIcon } from 'lucide-react';

import { AccountOrganizationsTab } from './AccountOrganizationsTab';

type ResourceType = 'organizations' | 'projects' | 'services';

interface AccountResourceTabProps {
  resource: ResourceType;
  userId?: string;
}

const RESOURCE_CONFIG: Record<
  ResourceType,
  {
    title: string;
    icon: LucideIcon;
    description: string;
  }
> = {
  organizations: {
    title: 'Organizations',
    icon: Building2,
    description: 'Organizations associated with this account.',
  },

  projects: {
    title: 'Projects',
    icon: FolderKanban,
    description: 'Projects accessible through this account.',
  },

  services: {
    title: 'Services',
    icon: Server,
    description: 'Cloud services associated with this account.',
  },
};

export function AccountResourceTab({
  resource,
  userId,
}: Readonly<AccountResourceTabProps>) {
  if (resource === 'organizations' && userId) {
    return <AccountOrganizationsTab userId={userId} />;
  }

  const config = RESOURCE_CONFIG[resource];

  const Icon = config.icon;

  return (
    <section className="bg-card rounded-lg border">
      <div className="flex items-center gap-2 border-b px-4 py-3">
        <Icon className="text-muted-foreground size-4" />

        <h3 className="text-sm font-semibold">{config.title}</h3>
      </div>

      <div
        className="flex min-h-56 flex-col items-center justify-center gap-3 p-6
          text-center"
      >
        <div
          className="bg-muted flex size-12 items-center justify-center
            rounded-lg"
        >
          <Icon className="text-muted-foreground size-6" />
        </div>

        <div className="space-y-1">
          <p className="text-sm font-medium">{config.title}</p>

          <p className="text-muted-foreground text-xs">{config.description}</p>

          <p className="text-muted-foreground pt-1 text-xs">
            Resource retrieval API is not connected yet.
          </p>
        </div>
      </div>
    </section>
  );
}
