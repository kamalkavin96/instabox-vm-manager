import {
  Database,
  HardDrive,
  Cpu,
  Globe2,
  Network,
  ShieldCheck,
  Zap,
  Copy,
  ArrowRight,
} from 'lucide-react';

import { useNavigate } from 'react-router-dom';

import { Card, CardContent, CardFooter } from '@/components/ui/card';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

import HeatWaveStatusBadge from './HeatWaveStatusBadge';

import type { OracleHeatWave } from '../types/heatwave.types';

import {
  copyToClipboard,
  formatDate,
  getRegionLabel,
} from '../../tenancies/utils/tenancy.utils';

interface Props {
  db: OracleHeatWave;
  tenancyName?: string;
}

export default function HeatWaveCard({ db, tenancyName }: Props) {
  const navigate = useNavigate();

  const detailsPath = `/oracle/heatwave/${encodeURIComponent(db.tenancyId)}/${encodeURIComponent(db.dbSystemId)}`;

  return (
    <Card size="sm" className="oracle-resource-card flex h-full min-w-0 flex-col transition-shadow hover:shadow-md">
      <CardContent className="flex-1 space-y-2 p-2">
        <div className="flex items-start gap-2">
          <div className="rounded-lg bg-blue-500/10 p-2 text-blue-500 text-blue-600">
            <Database className="size-5" />
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="truncate font-semibold">{db.displayName}</h3>

            <p className="text-muted-foreground truncate text-xs">
              {tenancyName ?? db.region}
            </p>
          </div>

          <HeatWaveStatusBadge status={db.lifecycleState} />
        </div>

        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary">MySQL {db.mysqlVersion || '—'}</Badge>

          {db.highlyAvailable && (
            <Badge variant="outline">
              <ShieldCheck className="mr-1 size-3" />
              HA
            </Badge>
          )}

          {db.heatWaveClusterAttached && (
            <Badge className="bg-orange-500/10 text-orange-600">
              <Zap className="mr-1 size-3" />
              HeatWave
            </Badge>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 text-sm">
          <div className="space-y-1">
            <p className="text-muted-foreground flex items-center gap-1">
              <Cpu className="size-3.5" />
              Shape
            </p>

            <p className="font-medium break-all">{db.shapeName || '—'}</p>
          </div>

          <div className="space-y-1">
            <p className="text-muted-foreground flex items-center gap-1">
              <HardDrive className="size-3.5" />
              Storage
            </p>

            <p className="font-medium">{db.dataStorageSizeInGBs ?? '—'} GB</p>
          </div>

          <div className="space-y-1">
            <p className="text-muted-foreground flex items-center gap-1">
              <Globe2 className="size-3.5" />
              Region
            </p>

            <p className="font-medium">{getRegionLabel(db.region)}</p>
          </div>

          <div className="space-y-1">
            <p className="text-muted-foreground flex items-center gap-1">
              <Network className="size-3.5" />
              MySQL Port
            </p>

            <p className="font-medium">{db.port ?? '—'}</p>
          </div>
        </div>

        <div className="bg-muted/50 rounded-lg p-2">
          <p className="text-muted-foreground text-xs">Private IP</p>

          <div className="mt-1 flex items-center justify-between gap-2">
            <code className="text-sm break-all">
              {db.ipAddress || 'Not assigned'}
            </code>

            {db.ipAddress && (
              <Button
                variant="ghost"

                size="icon"

                className="size-7"

                onClick={() =>
                  void copyToClipboard(db.ipAddress!, 'Private IP')
                }
              >
                <Copy className="size-3.5" />
              </Button>
            )}
          </div>
        </div>

        <p className="text-muted-foreground text-xs">
          Last synced: {formatDate(db.syncedAt)}
        </p>
      </CardContent>

      <CardFooter className="oracle-resource-footer border-t p-2">
        <Button
          variant="outline"

          className="ml-auto"

          onClick={() => navigate(detailsPath)}
        >
          Manage Database
          <ArrowRight className="size-4" />
        </Button>
      </CardFooter>
    </Card>
  );
}
