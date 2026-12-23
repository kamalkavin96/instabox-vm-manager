import { useNavigate } from 'react-router-dom';
import { Folder, Building2, ArrowUpRight, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import CompartmentStatusBadge from './CompartmentStatusBadge';
import type { OracleCompartment } from '../types/compartment.types';
import {
  shortenOcid,
  copyToClipboard,
  getCompartmentRoute,
} from '../utils/compartment.utils';

interface Props {
  compartments: OracleCompartment[];
  childCounts: Map<string, number>;
  tenancyNames?: Map<string, string>;
}

export default function CompartmentTable({
  compartments,
  childCounts,
  tenancyNames,
}: Props) {
  const navigate = useNavigate();

  return (
    <div className="rounded-md border bg-card">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-muted-foreground text-xs uppercase tracking-wider">
            <tr>
              <th className="px-3 py-2 font-medium">Compartment Name</th>
              <th className="px-3 py-2 font-medium">Type</th>
              <th className="px-3 py-2 font-medium">Status</th>
              <th className="px-3 py-2 font-medium">Description</th>
              <th className="px-3 py-2 font-medium">Children</th>
              <th className="px-3 py-2 font-medium">Tenancy</th>
              <th className="px-3 py-2 font-medium">Compartment OCID</th>
              <th className="px-3 py-2 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-sm">
            {compartments.map((compartment) => {
              const Icon = compartment.rootCompartment ? Building2 : Folder;
              const tenancyName = tenancyNames?.get(compartment.tenancyId) ?? 'Oracle Cloud';
              const childCount = childCounts.get(compartment.compartmentId) ?? 0;

              return (
                <tr
                  key={`${compartment.tenancyId}:${compartment.compartmentId}`}
                  className="hover:bg-muted/30 transition-colors"
                >
                  <td className="px-3 py-2 font-medium">
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-indigo-500/10 p-1.5 text-indigo-500 shrink-0">
                        <Icon className="size-4" />
                      </span>
                      <button
                        onClick={() =>
                          navigate(
                            getCompartmentRoute(
                              compartment.tenancyId,
                              compartment.compartmentId
                            )
                          )
                        }
                        className="truncate text-left font-semibold hover:underline"
                      >
                        {compartment.name}
                      </button>
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    {compartment.rootCompartment ? (
                      <Badge variant="secondary" className="text-xs">Root</Badge>
                    ) : (
                      <Badge variant="outline" className="text-xs">Standard</Badge>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <CompartmentStatusBadge status={compartment.lifecycleState} />
                  </td>
                  <td className="px-3 py-2 text-muted-foreground text-xs truncate max-w-[200px]" title={compartment.description || ''}>
                    {compartment.description || '—'}
                  </td>
                  <td className="px-3 py-2 tabular-nums font-semibold">
                    {childCount}
                  </td>
                  <td className="px-3 py-2 text-muted-foreground text-xs truncate max-w-[140px]" title={tenancyName}>
                    {tenancyName}
                  </td>
                  <td className="px-3 py-2 font-mono text-xs">
                    <div className="flex items-center gap-1">
                      <span className="truncate max-w-[100px]" title={compartment.compartmentId}>
                        {shortenOcid(compartment.compartmentId)}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-6"
                        onClick={() =>
                          void copyToClipboard(
                            compartment.compartmentId,
                            'Compartment OCID'
                          )
                        }
                      >
                        <Copy className="size-3" />
                      </Button>
                    </div>
                  </td>
                  <td className="px-3 py-2 text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        navigate(
                          getCompartmentRoute(
                            compartment.tenancyId,
                            compartment.compartmentId
                          )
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
