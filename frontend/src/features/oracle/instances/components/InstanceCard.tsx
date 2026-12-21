import { useNavigate } from 'react-router-dom';

import {
  Server,
  Cpu,
  MemoryStick,
  Globe2,
  Copy,
  ArrowUpRight,
} from 'lucide-react';

import {
  Card,
  CardHeader,
  CardContent,
  CardFooter,
} from '@/components/ui/card';

import { Button } from '@/components/ui/button';

import type { OracleInstance } from '../types/instance.types';

import { copyToClipboard } from '../../tenancies/utils/tenancy.utils';

import InstanceActions from './InstanceActions';
import InstanceStatusBadge from './InstanceStatusBadge';

export default function InstanceCard({
  instance,
}: {
  instance: OracleInstance;
}) {
  const navigate = useNavigate();

  return (
    <Card size="sm" className="oracle-resource-card flex h-full min-w-0 flex-col transition-shadow hover:shadow-md">
      <CardHeader>
        <div className="flex items-start gap-2">
          <div className="rounded-lg bg-sky-500/10 p-2 text-sky-500">
            <Server className="size-5" />
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="truncate font-semibold">{instance.displayName}</h3>

            <p className="text-muted-foreground text-xs">{instance.shape}</p>
          </div>

          <InstanceStatusBadge status={instance.lifecycleState} />
        </div>
      </CardHeader>

      <CardContent className="flex-1 space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-lg border p-2">
            <Cpu className="text-muted-foreground mb-1 size-4" />

            <p className="text-lg font-semibold">{instance.ocpus ?? '—'}</p>

            <p className="text-muted-foreground text-xs">OCPUs</p>
          </div>

          <div className="rounded-lg border p-2">
            <MemoryStick className="text-muted-foreground mb-1 size-4" />

            <p className="text-lg font-semibold">
              {instance.memoryInGBs ?? '—'} GB
            </p>

            <p className="text-muted-foreground text-xs">Memory</p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-sm">
          <Globe2 className="text-muted-foreground size-4" />

          {instance.region}
        </div>

        <IpField label="Public IP" value={instance.publicIp} />

        <IpField label="Private IP" value={instance.privateIp} />

        {!instance.networkDetailsAvailable && (
          <p className="text-xs text-amber-600">
            Network information may be unavailable or stale.
          </p>
        )}
      </CardContent>

      <CardFooter className="flex gap-2 border-t pt-2">
        <Button
          className="flex-1"
          variant="outline"
          onClick={() =>
            navigate(
              `/oracle/instances/${encodeURIComponent(instance.tenancyId)}/${encodeURIComponent(instance.instanceId)}`
            )
          }
        >
          Manage Instance
          <ArrowUpRight className="size-4" />
        </Button>
        <InstanceActions instance={instance} compact/>
      </CardFooter>
    </Card>
  );
}

function IpField({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-muted-foreground text-xs">{label}</span>

      <div className="flex items-center gap-1">
        <code className="text-xs">{value ?? 'Not available'}</code>

        {value && (
          <Button
            variant="ghost"
            size="icon"
            className="size-7"
            onClick={() => void copyToClipboard(value, label)}
          >
            <Copy className="size-3" />
          </Button>
        )}
      </div>
    </div>
  );
}
