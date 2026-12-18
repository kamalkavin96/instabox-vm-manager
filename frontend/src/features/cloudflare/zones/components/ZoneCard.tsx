import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import {
  Globe,
  MoreVertical,
  ArrowUpRight,
  Copy,
  Settings2,
  Trash2,
  RefreshCw,
  Clock,
  ShieldCheck,
} from 'lucide-react';

import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

import { Card, CardContent, CardFooter } from '@/components/ui/card';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

import { ZoneStatusBadge } from './ZoneStatusBadge';
import { UpdateZoneModal } from './UpdateZoneModal';
import { DeleteZoneModal } from './DeleteZoneModal';

import { useSyncCloudflareZoneMutation } from '../api/cloudflareZoneApi';

import {
  copyToClipboard,
  formatDate,
  formatZoneType,
  getErrorMessage,
} from '../utils/zone.utils';

import type { CloudflareZone } from '../types/zone.types';

interface ZoneCardProps {
  zone: CloudflareZone;
  accountName?: string;
}

export function ZoneCard({ zone, accountName }: ZoneCardProps) {
  const navigate = useNavigate();

  const [updateOpen, setUpdateOpen] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);

  const [syncZone, { isLoading: syncing }] = useSyncCloudflareZoneMutation();

  const openZone = () => {
    navigate(
      `/cloudflare/zones/` +
        `${encodeURIComponent(zone.accountId)}/` +
        encodeURIComponent(zone.zoneId)
    );
  };

  const handleSync = async () => {
    try {
      await syncZone({
        accountId: zone.accountId,

        zoneId: zone.zoneId,
      }).unwrap();

      toast.success('Zone synchronized');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Unable to synchronize zone'));
    }
  };

  return (
    <>
      <Card
        className="hover:border-primary/40 gap-0 overflow-hidden py-0
          transition-all hover:shadow-sm"
      >
        <CardContent className="space-y-4 p-4">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-orange-500/10 p-3">
              <Globe className="size-6 text-orange-500" />
            </div>

            <div className="min-w-0 flex-1">
              <button
                className="hover:text-primary max-w-full truncate text-left
                  font-semibold"
                onClick={openZone}
              >
                {zone.name}
              </button>

              <p className="text-muted-foreground truncate text-xs">
                {accountName ?? zone.accountName ?? zone.accountId}
              </p>

              <div className="mt-2">
                <ZoneStatusBadge status={zone.status} paused={zone.paused} />
              </div>
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Zone actions">
                  <MoreVertical className="size-4" />
                </Button>
              </DropdownMenuTrigger>

              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={openZone}>
                  <ArrowUpRight className="size-4" />
                  View Details
                </DropdownMenuItem>

                <DropdownMenuItem disabled={syncing} onClick={handleSync}>
                  <RefreshCw className="size-4" />
                  Synchronize
                </DropdownMenuItem>

                <DropdownMenuItem onClick={() => setUpdateOpen(true)}>
                  <Settings2 className="size-4" />
                  Update Zone
                </DropdownMenuItem>

                <DropdownMenuItem
                  onClick={() => copyToClipboard(zone.zoneId, 'Zone ID')}
                >
                  <Copy className="size-4" />
                  Copy Zone ID
                </DropdownMenuItem>

                <DropdownMenuSeparator />

                <DropdownMenuItem
                  className="text-destructive"
                  onClick={() => setDeleteOpen(true)}
                >
                  <Trash2 className="size-4" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <div className="bg-muted/30 rounded-lg border p-3">
            <p className="text-muted-foreground text-xs">Zone ID</p>

            <div className="mt-1 flex items-center gap-2">
              <code className="min-w-0 flex-1 truncate text-xs">
                {zone.zoneId}
              </code>

              <Button
                variant="ghost"
                size="icon"
                className="size-6"
                aria-label="Copy zone ID"
                onClick={() => copyToClipboard(zone.zoneId, 'Zone ID')}
              >
                <Copy className="size-3" />
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary">
              <ShieldCheck className="mr-1 size-3" />

              {zone.planName ?? 'Unknown Plan'}
            </Badge>

            <Badge variant="outline">{formatZoneType(zone.type)}</Badge>
          </div>

          <div className="text-muted-foreground space-y-1 text-xs">
            <p>Nameservers: {zone.nameServers?.length ?? 0}</p>

            <div className="flex items-center gap-2">
              <Clock className="size-3.5" />
              Synced: {formatDate(zone.syncedAt)}
            </div>
          </div>
        </CardContent>

        <CardFooter className="bg-muted/20 border-t p-3">
          <Button
            variant="outline"
            size="sm"
            className="w-full"
            onClick={openZone}
          >
            Manage Zone
            <ArrowUpRight className="size-4" />
          </Button>
        </CardFooter>
      </Card>

      <UpdateZoneModal
        zone={zone}
        open={updateOpen}
        onOpenChange={setUpdateOpen}
      />

      <DeleteZoneModal
        zone={zone}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
      />
    </>
  );
}
