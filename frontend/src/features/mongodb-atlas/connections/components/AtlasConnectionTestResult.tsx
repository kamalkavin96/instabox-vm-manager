import {
  CircleCheck,
  CircleX,
  Activity,
  Clock,
  Database,
  Calendar,
} from 'lucide-react';

import { Alert, AlertDescription } from '@/components/ui/alert';

import AtlasConnectionStatusBadge from '../../common/components/AtlasConnectionStatusBadge';

import AtlasDetailField from '../../common/components/AtlasDetailField';

import {
  formatAtlasDateTime,
  formatAtlasLatency,
  formatAtlasDuration,
} from '../../common/utils/atlasFormat.utils';

import type { AtlasConnectionTestResponse } from '../types/atlasConnection.types';

interface Props {
  result: AtlasConnectionTestResponse;
}

function getStatusMessage(result: AtlasConnectionTestResponse): string {
  if (result.success) {
    return 'The database connection test completed successfully.';
  }

  switch (result.status) {
    case 'AUTHENTICATION_FAILED':
      return 'Database authentication failed. Verify the saved credentials.';

    case 'CONNECTION_TIMEOUT':
      return 'The database connection test timed out.';

    case 'NETWORK_ERROR':
      return 'Unable to reach the database. Verify network access and DNS configuration.';

    default:
      return 'The database connection test failed.';
  }
}

export default function AtlasConnectionTestResult({ result }: Props) {
  return (
    <div className="space-y-5">
      {/* RESULT HEADER */}

      <div
        className={
          result.success
            ? `rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-6
              text-center`
            : `border-destructive/30 bg-destructive/5 rounded-xl border p-6
              text-center`
        }
      >
        {result.success ? (
          <CircleCheck className="mx-auto mb-3 size-12 text-emerald-500" />
        ) : (
          <CircleX className="text-destructive mx-auto mb-3 size-12" />
        )}

        <h3 className="text-lg font-semibold">
          {result.success ? 'Connection Successful' : 'Connection Failed'}
        </h3>

        <p className="text-muted-foreground mt-2 text-sm">
          {getStatusMessage(result)}
        </p>
      </div>

      {/* TEST METRICS */}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2 rounded-lg border p-4">
          <div className="text-muted-foreground flex items-center gap-2 text-sm">
            <Activity className="size-4" />
            Latency
          </div>

          <p className="text-2xl font-semibold">
            {formatAtlasLatency(result.latencyMs)}
          </p>
        </div>

        <div className="space-y-2 rounded-lg border p-4">
          <div className="text-muted-foreground flex items-center gap-2 text-sm">
            <Clock className="size-4" />
            Duration
          </div>

          <p className="text-2xl font-semibold">
            {formatAtlasDuration(result.durationMs)}
          </p>
        </div>

        <div className="space-y-2 rounded-lg border p-4">
          <div className="text-muted-foreground flex items-center gap-2 text-sm">
            <Database className="size-4" />
            MongoDB Version
          </div>

          <p className="text-xl font-semibold">
            {result.serverVersion || 'Unavailable'}
          </p>
        </div>

        <div className="space-y-2 rounded-lg border p-4">
          <div className="text-muted-foreground flex items-center gap-2 text-sm">
            <Calendar className="size-4" />
            Tested At
          </div>

          <p className="text-sm font-medium">
            {formatAtlasDateTime(result.testedAt)}
          </p>
        </div>
      </div>

      {/* CONNECTION INFORMATION */}

      <dl className="grid gap-4 rounded-lg border p-4 sm:grid-cols-2">
        <AtlasDetailField label="Connection Name">
          {result.connectionName}
        </AtlasDetailField>

        <AtlasDetailField label="Connection Status">
          <AtlasConnectionStatusBadge status={result.status} />
        </AtlasDetailField>

        <AtlasDetailField label="Connection ID">
          <span className="font-mono text-xs break-all">
            {result.connectionId}
          </span>
        </AtlasDetailField>

        <AtlasDetailField label="Cluster ID">
          <span className="font-mono text-xs break-all">
            {result.clusterId}
          </span>
        </AtlasDetailField>
      </dl>

      <Alert>
        <AlertDescription>
          This result represents a point-in-time connection test. It does not
          guarantee continuous database availability or permission to perform
          every database operation.
        </AlertDescription>
      </Alert>
    </div>
  );
}
