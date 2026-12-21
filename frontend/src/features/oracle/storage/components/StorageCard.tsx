import {
  HardDrive,
  DatabaseBackup,
  ArrowRight,
  Zap,
  Globe2,
} from 'lucide-react';

import { useNavigate } from 'react-router-dom';

import { Card, CardContent, CardFooter } from '@/components/ui/card';

import { Button } from '@/components/ui/button';

import { Badge } from '@/components/ui/badge';

import StorageStatusBadge from './StorageStatusBadge';

import type { OracleStorage } from '../types/storage.types';

import { formatDate } from '../../tenancies/utils/tenancy.utils';

interface Props {
  resource: OracleStorage;
  tenancyName?: string;
}

export default function StorageCard({ resource, tenancyName }: Props) {
  const navigate = useNavigate();

  const Icon = resource.resourceType.includes('BACKUP')
    ? DatabaseBackup
    : HardDrive;

  return (
    <Card size="sm" className="oracle-resource-card flex h-full min-w-0 flex-col transition-shadow hover:shadow-md">
      <CardContent className="flex-1 space-y-2 p-2">
        <div className="flex items-start gap-2">
          <div className="rounded-lg bg-violet-500/10 p-2 text-violet-500">
            <Icon className="size-5" />
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="truncate font-semibold">{resource.displayName}</h3>

            <p className="text-muted-foreground truncate text-xs">
              {tenancyName ?? resource.region}
            </p>
          </div>

          <StorageStatusBadge status={resource.lifecycleState} />
        </div>

        <Badge variant="secondary">
          {resource.resourceType.replaceAll('_', ' ')}
        </Badge>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <p className="text-muted-foreground text-xs">Capacity</p>

            <p className="text-lg font-semibold">
              {resource.sizeInGBs == null ? '—' : `${resource.sizeInGBs} GB`}
            </p>
          </div>

          <div>
            <p className="text-muted-foreground flex items-center gap-1 text-xs">
              <Zap className="size-3" />
              Performance
            </p>

            <p className="font-semibold">
              {resource.vpusPerGB == null
                ? '—'
                : `${resource.vpusPerGB} VPU/GB`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-sm">
          <Globe2 className="text-muted-foreground size-4" />

          {resource.region}
        </div>

        <p className="text-muted-foreground text-xs break-all">
          {resource.availabilityDomain ?? 'Regional resource'}
        </p>

        <p className="text-muted-foreground text-xs">
          Last synced: {formatDate(resource.syncedAt)}
        </p>
      </CardContent>

      <CardFooter className="oracle-resource-footer border-t p-2">
        <Button
          variant="outline"

          className="ml-auto"

          onClick={() =>
            navigate(
              `/oracle/storage/${encodeURIComponent(resource.tenancyId)}/${encodeURIComponent(resource.resourceId)}`
            )
          }
        >
          Manage
          <ArrowRight className="size-4" />
        </Button>
      </CardFooter>
    </Card>
  );
}
