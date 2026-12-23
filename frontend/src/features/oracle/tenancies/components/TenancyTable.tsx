import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Cloud, Globe2, MoreVertical, Pencil, ShieldCheck, Copy, Trash2, ArrowUpRight } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { OracleTenancy } from '../types/tenancy.types';
import { useVerifyOracleTenancyMutation } from '../api/oracleTenancyApi';
import { copyToClipboard, formatDate, getRegionLabel, getTenancyRoute, getErrorMessage, shortenOcid } from '../utils/tenancy.utils';
import TenancyStatusBadge from './TenancyStatusBadge';
import TenancyFormModal from './TenancyFormModal';
import DeleteTenancyModal from './DeleteTenancyModal';
import SyncTenancyButton from './SyncTenancyButton';

interface TenancyTableProps {
  readonly tenancies: OracleTenancy[];
}

export default function TenancyTable({ tenancies }: TenancyTableProps) {
  const navigate = useNavigate();
  const [activeTenancy, setActiveTenancy] = useState<OracleTenancy | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [verify, { isLoading: verifying }] = useVerifyOracleTenancyMutation();

  async function handleVerify(tenancy: OracleTenancy) {
    try {
      const result = await verify(tenancy.tenancyId).unwrap();
      if (result.verified) {
        toast.success(result.message);
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      toast.error(getErrorMessage(error, 'Verification failed'));
    }
  }

  return (
    <>
      <div className="rounded-lg border overflow-x-auto bg-card">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-muted-foreground text-xs uppercase tracking-wider">
            <tr>
              <th className="px-4 py-3 font-medium">Tenancy / Account</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Tenancy OCID</th>
              <th className="px-4 py-3 font-medium">Regions (Default / Home)</th>
              <th className="px-4 py-3 font-medium">Last Synced</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {tenancies.map((tenancy) => (
              <tr key={tenancy.tenancyId} className="hover:bg-muted/20 transition-colors">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-red-500/10 text-red-600">
                      <Cloud className="size-5" />
                    </div>
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => navigate(getTenancyRoute(tenancy.tenancyId))}
                        className="font-semibold text-foreground hover:text-red-600 truncate text-left block bg-transparent border-0 p-0 cursor-pointer"
                      >
                        {tenancy.accountName}
                      </button>
                      <span className="text-muted-foreground text-xs">{tenancy.tenancyName ?? 'Oracle Cloud'}</span>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <TenancyStatusBadge verified={tenancy.credentialsVerified} />
                </td>
                <td className="px-4 py-3 font-mono text-xs">
                  <div className="flex items-center gap-1.5">
                    <span>{shortenOcid(tenancy.tenancyId)}</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-5"
                      onClick={() => void copyToClipboard(tenancy.tenancyId, 'Tenancy OCID')}
                    >
                      <Copy className="size-3" />
                    </Button>
                  </div>
                </td>
                <td className="px-4 py-3 text-xs">
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Globe2 className="size-3.5 text-blue-500 shrink-0" />
                    <span>{getRegionLabel(tenancy.region)} / {getRegionLabel(tenancy.homeRegionName)}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                  {formatDate(tenancy.syncedAt)}
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-2">
                    <SyncTenancyButton tenancyId={tenancy.tenancyId} />
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => navigate(getTenancyRoute(tenancy.tenancyId))}
                    >
                      Manage
                      <ArrowUpRight className="size-3.5 ml-1" />
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" aria-label="Tenancy actions">
                          <MoreVertical className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => { setActiveTenancy(tenancy); setEditOpen(true); }}>
                          <Pencil className="size-4" />
                          Edit Credentials
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          disabled={verifying}
                          onClick={() => void handleVerify(tenancy)}
                        >
                          <ShieldCheck className="size-4" />
                          Verify Credentials
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => void copyToClipboard(tenancy.tenancyId, 'Tenancy OCID')}
                        >
                          <Copy className="size-4" />
                          Copy Tenancy OCID
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-destructive"
                          onClick={() => { setActiveTenancy(tenancy); setDeleteOpen(true); }}
                        >
                          <Trash2 className="size-4" />
                          Remove Tenancy
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {activeTenancy && (
        <>
          <TenancyFormModal
            open={editOpen}
            onOpenChange={setEditOpen}
            tenancy={activeTenancy}
          />
          <DeleteTenancyModal
            open={deleteOpen}
            onOpenChange={setDeleteOpen}
            tenancy={activeTenancy}
          />
        </>
      )}
    </>
  );
}
