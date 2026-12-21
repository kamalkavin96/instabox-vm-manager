import { useNavigate } from 'react-router-dom';

import { Folder, Building2, ArrowUpRight, Copy } from 'lucide-react';

import {
  Card,
  CardHeader,
  CardContent,
  CardFooter,
} from '@/components/ui/card';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

import type { OracleCompartment } from '../types/compartment.types';

import {
  formatDate,
  shortenOcid,
  copyToClipboard,
  getCompartmentRoute,
} from '../utils/compartment.utils';

import CompartmentStatusBadge from './CompartmentStatusBadge';

interface Props {
  compartment: OracleCompartment;
  childCount: number;
  tenancyName?: string;
  path?: string;
}

export default function CompartmentCard({
  compartment,
  childCount,
  tenancyName,
  path,
}: Props) {
  const navigate = useNavigate();

  const Icon = compartment.rootCompartment ? Building2 : Folder;

  return (
    <Card size="sm" className="oracle-resource-card flex min-w-0 flex-col transition-shadow hover:shadow-md">
      <CardHeader>
        <div className="flex items-start gap-2">
          <div className="rounded-lg bg-indigo-500/10 p-2 text-indigo-500">
            <Icon className="size-5" />
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="truncate font-semibold">{compartment.name}</h3>

            <p className="text-muted-foreground truncate text-xs">
              {tenancyName ?? 'Oracle Cloud'}
            </p>

            <div className="mt-1 flex flex-wrap gap-1">
              <CompartmentStatusBadge status={compartment.lifecycleState} />

              {compartment.rootCompartment && (
                <Badge variant="secondary">Root</Badge>
              )}
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex-1 space-y-2">
        <p className="text-muted-foreground line-clamp-2 text-sm">
          {compartment.description || 'No description'}
        </p>

        {path && (
          <p className="text-muted-foreground text-xs break-all">{path}</p>
        )}

        <div className="bg-muted/50 flex items-center gap-2 rounded-md p-2">
          <code className="min-w-0 flex-1 truncate text-xs">
            {shortenOcid(compartment.compartmentId)}
          </code>

          <Button
            variant="ghost"
            size="icon"
            className="size-7"
            aria-label="Copy compartment OCID"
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

        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Child Compartments</span>

          <span className="font-semibold">{childCount}</span>
        </div>
      </CardContent>

      <CardFooter className="justify-between gap-2 border-t pt-2">
        <div className="text-muted-foreground text-xs">
          <p>Last synchronized</p>
          <p>{formatDate(compartment.syncedAt)}</p>
        </div>

        <Button
          size="sm"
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
          <ArrowUpRight className="size-4" />
        </Button>
      </CardFooter>
    </Card>
  );
}
