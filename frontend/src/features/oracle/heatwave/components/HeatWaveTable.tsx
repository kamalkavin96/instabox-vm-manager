import { useNavigate } from 'react-router-dom';
import { Database, Zap, ShieldCheck, ArrowUpRight, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import HeatWaveStatusBadge from './HeatWaveStatusBadge';
import type { OracleHeatWave } from '../types/heatwave.types';
import { copyToClipboard } from '../../tenancies/utils/tenancy.utils';

interface Props {
  systems: OracleHeatWave[];
  tenancyNames?: Map<string, string>;
}

export default function HeatWaveTable({ systems, tenancyNames }: Props) {
  const navigate = useNavigate();

  return (
    <div className="rounded-md border bg-card">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-muted-foreground text-xs uppercase tracking-wider">
            <tr>
              <th className="px-3 py-2 font-medium">DB System Name</th>
              <th className="px-3 py-2 font-medium">Version</th>
              <th className="px-3 py-2 font-medium">Status</th>
              <th className="px-3 py-2 font-medium">Shape & Clusters</th>
              <th className="px-3 py-2 font-medium">Storage</th>
              <th className="px-3 py-2 font-medium">IP Address</th>
              <th className="px-3 py-2 font-medium">Region / Tenancy</th>
              <th className="px-3 py-2 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-sm">
            {systems.map((db) => {
              const tenancyLabel = tenancyNames?.get(db.tenancyId) ?? db.region;

              return (
                <tr
                  key={`${db.tenancyId}:${db.dbSystemId}`}
                  className="hover:bg-muted/30 transition-colors"
                >
                  <td className="px-3 py-2 font-medium">
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-blue-500/10 p-1.5 text-blue-600 shrink-0">
                        <Database className="size-4" />
                      </span>
                      <button
                        onClick={() =>
                          navigate(
                            `/oracle/heatwave/${encodeURIComponent(db.tenancyId)}/${encodeURIComponent(db.dbSystemId)}`
                          )
                        }
                        className="truncate text-left font-semibold hover:underline"
                      >
                        {db.displayName}
                      </button>
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    <Badge variant="secondary" className="text-xs">
                      MySQL {db.mysqlVersion || '—'}
                    </Badge>
                  </td>
                  <td className="px-3 py-2">
                    <HeatWaveStatusBadge status={db.lifecycleState} />
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="font-mono text-xs">{db.shapeName || '—'}</span>
                      {db.highlyAvailable && (
                        <Badge variant="outline" className="text-[10px] px-1 py-0">
                          <ShieldCheck className="mr-0.5 size-3" />
                          HA
                        </Badge>
                      )}
                      {db.heatWaveClusterAttached && (
                        <Badge className="bg-orange-500/10 text-orange-600 text-[10px] px-1 py-0">
                          <Zap className="mr-0.5 size-3" />
                          HeatWave
                        </Badge>
                      )}
                    </div>
                  </td>
                  <td className="px-3 py-2 tabular-nums font-semibold">
                    {db.dataStorageSizeInGBs == null ? '—' : `${db.dataStorageSizeInGBs} GB`}
                  </td>
                  <td className="px-3 py-2 font-mono text-xs">
                    {db.ipAddress ? (
                      <div className="flex items-center gap-1">
                        <span>{db.ipAddress}</span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-6"
                          onClick={() => void copyToClipboard(db.ipAddress!, 'Private IP')}
                        >
                          <Copy className="size-3" />
                        </Button>
                      </div>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="px-3 py-2 text-muted-foreground text-xs">
                    <div>{db.region}</div>
                    <div className="truncate max-w-[140px]" title={tenancyLabel}>
                      {tenancyLabel}
                    </div>
                  </td>
                  <td className="px-3 py-2 text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        navigate(
                          `/oracle/heatwave/${encodeURIComponent(db.tenancyId)}/${encodeURIComponent(db.dbSystemId)}`
                        )
                      }
                    >
                      Manage
                      <ArrowUpRight className="size-3.5" />
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
