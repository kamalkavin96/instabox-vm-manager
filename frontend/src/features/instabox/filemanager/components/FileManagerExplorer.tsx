import { useMemo, useState } from 'react';

import { useDispatch, useSelector } from 'react-redux';

import { FolderOpen, RefreshCw, Loader2, Wifi, WifiOff, Globe, Cable } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

import { useGetMachinesQuery } from '../../machines/services/machineApi';

import { useGetFileConnectionQuery } from '../services/fileManagerApi';

import {
  setSelectedFileMachine,
  type FileManagerState,
} from '../store/fileManagerSlice';

import type { FileManagerExplorerProps, FileTransport } from '../types/fileManager.types';

import { getFileManagerError } from '../utils/fileManager.utils';

import FileManagerWorkspace from './FileManagerWorkspace';

import FileManagerMachineSelector, {
  type FileManagerMachineOption,
} from './FileManagerMachineSelector';

import FileManagerConnectionState from './FileManagerConnectionState';

import FileTransferIndicator from './transfers/FileTransferIndicator';
import { FileTransportContext, loadFileTransport, saveFileTransport } from '../hooks/useFileTransport';

interface FileManagerRootState {
  fileManager: FileManagerState;
}

export default function FileManagerExplorer({
  machineId,
  showMachineSelector = !machineId,
  embedded = false,
  initialPath,
}: FileManagerExplorerProps) {
  // ========================================================
  // REDUX
  // ========================================================

  const dispatch = useDispatch();
  const [transport, setTransport] = useState<FileTransport>(loadFileTransport);
  const transportLabel = transport === 'api' ? 'REST API' : 'SSH / SFTP';
  const handleTransportChange = (next: FileTransport) => {
    setTransport(next);
    saveFileTransport(next);
  };

  const selectedMachineId = useSelector(
    (state: FileManagerRootState) => state.fileManager.selectedMachineId
  );

  const activeMachineId = machineId || selectedMachineId || '';

  // ========================================================
  // MACHINES
  // ========================================================

  const machinesQuery = useGetMachinesQuery(undefined, {
    skip: !showMachineSelector,
    refetchOnMountOrArgChange: true,
  });

  const machines = useMemo<FileManagerMachineOption[]>(
    () =>
      (machinesQuery.data ?? []).map((machine) => ({
        machineId: machine.machineId,
        name: machine.name || machine.machineId,
        state: machine.state ?? undefined,
      })),
    [machinesQuery.data]
  );

  // ========================================================
  // SFTP CONNECTION
  // ========================================================

  const connectionQuery = useGetFileConnectionQuery({ machineId: activeMachineId, transport }, {
    skip: !activeMachineId,
    refetchOnMountOrArgChange: true,
    refetchOnFocus: false,
    refetchOnReconnect: true,
  });

  const connection = connectionQuery.currentData;

  const connected =
    Boolean(activeMachineId) &&
    Boolean(connection?.configured) &&
    Boolean(connection?.connected) &&
    !connectionQuery.isError;

  const checkingConnection =
    Boolean(activeMachineId) && connectionQuery.isFetching;

  const connectionError = connectionQuery.isError
    ? getFileManagerError(
        connectionQuery.error,
        `Unable to verify ${transportLabel} connection`
      )
    : undefined;

  // ========================================================
  // MACHINE SELECTION
  // ========================================================

  const handleMachineChange = (nextMachineId: string) => {
    if (machineId || nextMachineId === activeMachineId) {
      return;
    }

    dispatch(setSelectedFileMachine(nextMachineId));
  };

  // ========================================================
  // RECONNECT
  // ========================================================

  const handleReconnect = () => {
    if (!activeMachineId || connectionQuery.isFetching) {
      return;
    }

    void connectionQuery.refetch();
  };

  // ========================================================
  // CONNECTION BADGE
  // ========================================================

  const renderConnectionBadge = () => {
    if (!activeMachineId) {
      return null;
    }

    if (checkingConnection) {
      return (
        <Badge variant="outline" className="gap-1.5">
          <Loader2 className="size-3 animate-spin" />
          Checking {transportLabel}
        </Badge>
      );
    }

    if (connected) {
      return (
        <Badge
          variant="outline"
          className={cn(
            'gap-1.5',
            'border-emerald-500/30',
            'bg-emerald-500/10',
            'text-emerald-700',
            'dark:text-emerald-400'
          )}
        >
          <Wifi className="size-3" />
          {transport === 'api' ? 'API ready' : 'Connected'}
        </Badge>
      );
    }

    return (
      <Badge
        variant="outline"
        className={cn(
          'gap-1.5',
          'border-amber-500/30',
          'bg-amber-500/10',
          'text-amber-700',
          'dark:text-amber-400'
        )}
      >
        <WifiOff className="size-3" />

        {connection?.configured === false ? 'Not configured' : 'Disconnected'}
      </Badge>
    );
  };

  // ========================================================
  // EXPLORER
  // ========================================================

  return (
    <FileTransportContext.Provider value={transport}>
    <section
      className={cn(
        'flex min-h-0 min-w-0 flex-1 flex-col',
        'bg-background overflow-hidden',
        !embedded && 'rounded-lg border'
      )}
    >
      {/* Explorer header */}

      <div
        className="flex flex-wrap items-center justify-between gap-3 border-b
          px-3 py-2.5"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <div
            className="bg-muted/30 flex size-9 shrink-0 items-center
              justify-center rounded-lg border"
          >
            <FolderOpen className="text-primary size-5" />
          </div>

          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold">File Manager</h2>

            <p className="text-muted-foreground truncate text-[11px]">
              Browse and manage remote files
            </p>
          </div>
        </div>

        {/* Header actions */}

        <div className="flex flex-wrap items-center gap-2">
          {showMachineSelector && (
            <FileManagerMachineSelector
              machines={machines}
              selectedMachineId={activeMachineId || null}
              loading={machinesQuery.isFetching}
              disabled={Boolean(machineId)}
              onChange={handleMachineChange}
            />
          )}

          <div className="flex shrink-0 items-center gap-0.5 rounded-md border bg-muted/30 p-0.5" role="group" aria-label="File system transport">
            <Button size="sm" variant={transport === 'api' ? 'secondary' : 'ghost'} className="h-7 gap-1.5 whitespace-nowrap px-2 text-xs" aria-pressed={transport === 'api'} onClick={() => handleTransportChange('api')}>
              <Globe className="size-3.5" /> REST API
            </Button>
            <Button size="sm" variant={transport === 'sftp' ? 'secondary' : 'ghost'} className="h-7 gap-1.5 whitespace-nowrap px-2 text-xs" aria-pressed={transport === 'sftp'} onClick={() => handleTransportChange('sftp')}>
              <Cable className="size-3.5" /> SSH / SFTP
            </Button>
          </div>
          {renderConnectionBadge()}

          <FileTransferIndicator />

          <Button
            variant="outline"
            size="icon"
            className="size-8"
            disabled={!activeMachineId || checkingConnection}
            title={`Reconnect ${transportLabel}`}
            aria-label={`Reconnect ${transportLabel}`}
            onClick={handleReconnect}
          >
            <RefreshCw
              className={cn('size-3.5', checkingConnection && 'animate-spin')}
            />
          </Button>
        </div>
      </div>

      {/* Machine API error */}

      {showMachineSelector && machinesQuery.isError && (
        <div
          className="bg-destructive/5 flex items-center justify-between gap-2
            border-b px-3 py-2"
        >
          <p className="text-destructive text-xs">
            {getFileManagerError(
              machinesQuery.error,
              'Unable to load machines'
            )}
          </p>

          <Button
            variant="outline"
            size="sm"
            className="h-7 text-xs"
            onClick={() => {
              void machinesQuery.refetch();
            }}
          >
            Retry
          </Button>
        </div>
      )}

      {/* Explorer content */}

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        {connected ? (
          <FileManagerWorkspace
            key={`${activeMachineId}:${transport}`}
            machineId={activeMachineId}
            homePath={connection?.homePath || '/'}
            rootPath="/"
            initialPath={initialPath}
            embedded={embedded}
          />
        ) : (
          <FileManagerConnectionState
            transport={transport}
            machineId={activeMachineId || undefined}
            connection={connection}
            loading={checkingConnection && !connection}
            error={connectionError}
            onRetry={handleReconnect}
          />
        )}
      </div>
    </section>
    </FileTransportContext.Provider>
  );
}
