import {
  Server,
  Cable,
  WifiOff,
  Loader2,
  RefreshCw,
  Settings,
} from 'lucide-react';

import { Button } from '@/components/ui/button';

import type { FileConnectionResponse, FileTransport } from '../types/fileManager.types';

interface FileManagerConnectionStateProps {
  transport?: FileTransport;
  machineId?: string;

  connection?: FileConnectionResponse;

  loading?: boolean;

  error?: string;

  onRetry?: () => void;

  onConfigure?: () => void;
}

export default function FileManagerConnectionState({
  machineId,
  transport = 'api',
  connection,
  loading = false,
  error,
  onRetry,
  onConfigure,
}: FileManagerConnectionStateProps) {
  const state = !machineId
    ? {
        icon: Server,
        title: 'Select a machine',
        description: 'Choose a machine to browse and manage its remote files.',
      }
    : loading
      ? {
          icon: Loader2,
          title: 'Connecting to machine',
          description: transport === 'api' ? 'Checking organization API credentials.' : 'Checking the configured SFTP connection.',
        }
      : connection?.configured === false
        ? {
            icon: Cable,
            title: transport === 'api' ? 'API credentials not configured' : 'SFTP is not configured',
            description:
              transport === 'api' ? 'Configure an organization API key to access files.' : 'Configure an SFTP connection in the machine settings to access its files.',
          }
        : {
            icon: WifiOff,
            title: transport === 'api' ? 'REST API unavailable' : 'SFTP connection unavailable',
            description:
              error ||
              connection?.message ||
              'Unable to connect to the remote machine.',
          };

  const Icon = state.icon;

  return (
    <div className="flex min-h-80 flex-1 items-center justify-center p-6">
      <div className="max-w-sm text-center">
        <div
          className="bg-muted/40 mx-auto mb-4 flex size-16 items-center
            justify-center rounded-xl border"
        >
          <Icon
            className={
              loading
                ? 'text-primary size-7 animate-spin'
                : 'text-muted-foreground size-7'
            }
          />
        </div>

        <h3 className="text-sm font-semibold">{state.title}</h3>

        <p className="text-muted-foreground mt-2 text-xs leading-relaxed">
          {state.description}
        </p>

        {!loading && machineId && (
          <div className="mt-4 flex justify-center gap-2">
            {onRetry && (
              <Button variant="outline" size="sm" onClick={onRetry}>
                <RefreshCw className="mr-1.5 size-4" />
                Retry
              </Button>
            )}

            {onConfigure && (
              <Button size="sm" onClick={onConfigure}>
                <Settings className="mr-1.5 size-4" />
                SFTP settings
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
