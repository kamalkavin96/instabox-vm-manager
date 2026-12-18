import { useEffect, useId, useMemo, useRef, useState } from 'react';

import { Loader2, Power, PowerOff, RefreshCw, TriangleAlert } from 'lucide-react';
import { skipToken } from '@reduxjs/toolkit/query';
import { toast } from 'sonner';

import AppModal from '@/components/common/AppModal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { useGetAivenAccountsQuery } from '../../accounts/services/aivenAccountApi';
import { useGetAivenAccountOrganizationMappingsQuery } from '../services/aivenServiceApi';
import {
  useGetAivenServicePowerStatusQuery,
  usePowerOnAivenServiceMutation,
  usePowerOffAivenServiceMutation,
} from '../services/aivenServiceLifecycleApi';
import { getServiceErrorMessage } from '../utils/service.utils';
import {
  isPowerTargetReached,
  isStablePowerState,
  type AivenPowerAction,
  type AivenServicePowerResponse,
} from '../types/aivenServiceLifecycle.types';
import type { AivenService } from '../types/aivenService.types';
import { ServiceStatusBadge } from './ServiceStatusBadge';

const POLL_INTERVAL_MS = 10_000;
const POLL_TIMEOUT_MS = 5 * 60_000;

interface ServicePowerDialogProps {
  service: AivenService;
  action: AivenPowerAction;
  onClose: () => void;
}

function powerErrorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'data' in error) {
    const data = error.data;
    if (typeof data === 'object' && data !== null && 'detail' in data &&
        typeof data.detail === 'string' && data.detail) {
      return data.detail;
    }
  }

  return getServiceErrorMessage(error);
}

export function ServicePowerDialog({
  service,
  action,
  onClose,
}: ServicePowerDialogProps) {
  const accountId = useId();
  const confirmationId = useId();
  const submitting = useRef(false);

  const isPowerOff = action === 'power-off';
  const title = isPowerOff ? 'Power Off' : 'Power On';
  const Icon = isPowerOff ? PowerOff : Power;

  const [selectedUserId, setSelectedUserId] = useState('');
  const [lockedUserId, setLockedUserId] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [latestResult, setLatestResult] =
    useState<AivenServicePowerResponse | null>(null);
  const [monitoring, setMonitoring] = useState(false);
  const [monitorNotice, setMonitorNotice] = useState<string | null>(null);
  const [operationError, setOperationError] = useState<string | null>(null);
  const [requiresRecheck, setRequiresRecheck] = useState(false);

  const accountsQuery = useGetAivenAccountsQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const mappingsQuery = useGetAivenAccountOrganizationMappingsQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });

  // Only active accounts with a configured token and a mapping to this
  // service's organization may be offered to the user.
  const eligibleAccounts = useMemo(() => {
    const mappedUserIds = new Set(
      (mappingsQuery.currentData ?? [])
        .filter((mapping) => mapping.organizationId === service.organizationId)
        .map((mapping) => mapping.userId)
    );

    return (accountsQuery.currentData ?? [])
      .filter(
        (account) =>
          mappedUserIds.has(account.userId) &&
          account.tokenConfigured &&
          account.state?.trim().toLowerCase() === 'active'
      )
      .sort((a, b) =>
        (a.realName || a.email || a.userId).localeCompare(
          b.realName || b.email || b.userId
        )
      );
  }, [accountsQuery.currentData, mappingsQuery.currentData, service.organizationId]);

  const accountsLoading = accountsQuery.isFetching || mappingsQuery.isFetching;
  const accountsError = accountsQuery.isError || mappingsQuery.isError;

  // Automatically select only when there is exactly one eligible account.
  // With multiple accounts, require an explicit choice.
  const userId =
    lockedUserId ||
    (!accountsLoading && !accountsError
      ? eligibleAccounts.some((account) => account.userId === selectedUserId)
        ? selectedUserId
        : eligibleAccounts.length === 1
          ? eligibleAccounts[0].userId
          : ''
      : '');

  const statusQuery = useGetAivenServicePowerStatusQuery(
    userId
      ? { projectId: service.projectId, serviceName: service.serviceName, userId }
      : skipToken,
    { refetchOnMountOrArgChange: true }
  );

  const [powerOn, powerOnState] = usePowerOnAivenServiceMutation();
  const [powerOff, powerOffState] = usePowerOffAivenServiceMutation();

  const busy = powerOnState.isLoading || powerOffState.isLoading;
  const accepted = latestResult !== null;
  const live = latestResult ?? statusQuery.currentData;
  const reached = isPowerTargetReached(live?.state, action);
  const protectedService = isPowerOff && live?.terminationProtection === true;
  const stable = isStablePowerState(live?.state);
  const refetchStatus = statusQuery.refetch;

  const canSubmit =
    Boolean(userId && live && !accepted && !busy && !accountsLoading &&
      !accountsError && !statusQuery.isFetching && !statusQuery.isError &&
      !requiresRecheck && stable && !reached && !protectedService) &&
    (!isPowerOff || confirmation === 'POWER OFF');

  // Poll only after the provider accepted a command. Wait for each request
  // to finish, stop on errors or after a bounded interval, and clean up on close.
  useEffect(() => {
    if (!monitoring || !lockedUserId) return;

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const deadline = Date.now() + POLL_TIMEOUT_MS;

    async function poll() {
      if (cancelled) return;

      if (Date.now() >= deadline) {
        setMonitoring(false);
        setMonitorNotice(
          'Automatic monitoring paused. The operation may still be running. Check status to continue.'
        );
        return;
      }

      try {
        const status = await refetchStatus().unwrap();
        if (cancelled) return;

        setLatestResult(status);

        if (isPowerTargetReached(status.state, action)) {
          setMonitoring(false);
          setMonitorNotice(null);
          toast.success(
            action === 'power-on' ? 'Service is running' : 'Service is powered off'
          );
          return;
        }

        timer = setTimeout(poll, POLL_INTERVAL_MS);
      } catch (error) {
        if (cancelled) return;

        setMonitoring(false);
        setMonitorNotice(
          `Monitoring paused: ${powerErrorMessage(error)}. Check status to continue.`
        );
      }
    }

    timer = setTimeout(poll, POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [monitoring, lockedUserId, action, refetchStatus]);

  function handleClose() {
    if (submitting.current || busy) return;
    // Closing only stops local monitoring; it does not cancel the provider operation.
    onClose();
  }

  function handleAccountChange(value: string) {
    setSelectedUserId(value);
    setConfirmation('');
    setOperationError(null);
    setRequiresRecheck(false);
  }

  async function handleCheckStatus() {
    if (!userId || busy || submitting.current || monitoring || statusQuery.isFetching) return;

    try {
      const result = await refetchStatus().unwrap();

      if (accepted) {
        setLatestResult(result);
        setMonitorNotice(null);
        if (!isPowerTargetReached(result.state, action)) {
          setMonitoring(true);
        }
      }

      setRequiresRecheck(false);
      setOperationError(null);
    } catch (error) {
      setOperationError(powerErrorMessage(error));
    }
  }

  async function handleSubmit() {
    if (!canSubmit || submitting.current) return;

    submitting.current = true;
    setOperationError(null);

    const request = {
      projectId: service.projectId,
      serviceName: service.serviceName,
      userId,
    };

    try {
      const result = isPowerOff
        ? await powerOff({ ...request, confirmDataLoss: true }).unwrap()
        : await powerOn(request).unwrap();

      setLockedUserId(userId);
      setLatestResult(result);
      setConfirmation('');

      if (isPowerTargetReached(result.state, action)) {
        toast.success(result.message);
      } else {
        setMonitoring(true);
        toast.info(result.message);
      }

      if (!result.localStateUpdated) {
        toast.warning('Aiven responded, but the local state could not be saved.');
      }
    } catch (error) {
      // A timeout or gateway failure does not prove that the provider
      // rejected the command. Force a fresh status check before another attempt.
      setRequiresRecheck(true);
      setOperationError(powerErrorMessage(error));
      toast.error(powerErrorMessage(error));
    } finally {
      submitting.current = false;
    }
  }

  return (
    <AppModal
      open={true}
      onClose={handleClose}
      title={`${title} Service`}
      description={service.serviceName}
      icon={
        <Icon className={`size-5 ${isPowerOff ? 'text-destructive' : 'text-green-600 dark:text-green-400'}`} />
      }
      busy={busy}
      width={540}
      height={540}
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="outline" disabled={busy} onClick={handleClose}>
            {accepted || reached ? 'Close' : 'Cancel'}
          </Button>

          {!accepted && !reached && (
            <Button
              variant={isPowerOff ? 'destructive' : 'default'}
              disabled={!canSubmit}
              onClick={() => void handleSubmit()}
            >
              {busy ? <Loader2 className="size-4 animate-spin" /> : <Icon className="size-4" />}
              {busy ? 'Submitting...' : title}
            </Button>
          )}
        </div>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
          <span className="text-muted-foreground">Project</span>
          <span className="break-all font-medium">{service.projectId}</span>
          <span className="text-muted-foreground">Organization</span>
          <span className="break-all font-medium">{service.organizationId}</span>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={accountId}>Aiven account</Label>
          <select
            id={accountId}
            className="border-input bg-background h-9 w-full rounded-md border px-3 text-sm disabled:opacity-60"
            value={userId}
            disabled={accountsLoading || accountsError || busy || accepted}
            onChange={(event) => handleAccountChange(event.target.value)}
          >
            <option value="">
              {accountsLoading ? 'Loading accounts...' : 'Select an account'}
            </option>
            {lockedUserId && !eligibleAccounts.some((account) => account.userId === lockedUserId) && (
              <option value={lockedUserId}>{lockedUserId}</option>
            )}
            {eligibleAccounts.map((account) => (
              <option key={account.userId} value={account.userId}>
                {account.realName
                  ? `${account.realName} — ${account.email || account.userId}`
                  : account.email || account.userId}
              </option>
            ))}
          </select>
          {accountsError ? (
            <div className="flex items-center justify-between gap-2 text-xs text-destructive">
              Unable to load account access.
              <Button
                variant="outline"
                size="sm"
                disabled={accountsLoading}
                onClick={() => {
                  void Promise.allSettled([accountsQuery.refetch(), mappingsQuery.refetch()]);
                }}
              >
                Retry
              </Button>
            </div>
          ) : !accountsLoading && eligibleAccounts.length === 0 && !accepted ? (
            <p role="alert" className="text-xs text-destructive">
              No active account with a configured token is mapped to this organization.
            </p>
          ) : null}
        </div>

        <div className="space-y-2 rounded-md border p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium">Live state</span>
              {live ? (
                <ServiceStatusBadge state={live.state} />
              ) : (
                <span className="text-muted-foreground text-xs">
                  {statusQuery.isFetching ? 'Checking...' : 'Not checked'}
                </span>
              )}
              {(statusQuery.isFetching || monitoring) && (
                <Loader2 className="text-muted-foreground size-3.5 animate-spin" />
              )}
            </div>
            <Button
              variant="outline"
              size="sm"
              className="h-7 text-xs"
              disabled={!userId || busy || monitoring || statusQuery.isFetching}
              onClick={() => void handleCheckStatus()}
            >
              <RefreshCw className="size-3" />
              Check status
            </Button>
          </div>

          {!accepted && statusQuery.isError && (
            <p role="alert" className="text-xs text-destructive">
              {powerErrorMessage(statusQuery.error)}
            </p>
          )}
          {live && !live.localStateUpdated && (
            <p className="text-xs text-amber-700 dark:text-amber-400">
              Live state is available, but the local cache could not be saved.
            </p>
          )}
          {live && reached && (
            <p role="status" className="text-xs text-green-700 dark:text-green-400">
              {isPowerOff ? 'Service is powered off.' : 'Service is running.'}
            </p>
          )}
          {!accepted && live && !stable && !reached && (
            <p className="text-xs text-muted-foreground">
              Wait until the current provider operation finishes before changing power state.
            </p>
          )}
          {!accepted && protectedService && !reached && (
            <p role="alert" className="text-xs text-destructive">
              Termination protection is enabled in Aiven. Power off is not permitted.
            </p>
          )}
          {accepted && !reached && (
            <p role="status" className="text-xs text-muted-foreground">
              {monitoring
                ? 'Request accepted. Checking every 10 seconds. Closing this dialog will not cancel the operation.'
                : 'Request accepted. Check the live state before taking another action.'}
            </p>
          )}
          {monitorNotice && (
            <p role="status" className="text-xs text-amber-700 dark:text-amber-400">
              {monitorNotice}
            </p>
          )}
        </div>

        {operationError && (
          <div role="alert" className="space-y-1 rounded-md border border-destructive/20 bg-destructive/5 p-3 text-xs text-destructive">
            <p>{operationError}</p>
            {requiresRecheck && (
              <p>Check the live state before attempting another power operation.</p>
            )}
          </div>
        )}

        {isPowerOff && !accepted && !reached && (
          <>
            <div className="flex items-start gap-2.5 rounded-md border border-amber-500/25 bg-amber-500/5 p-3">
              <TriangleAlert className="mt-0.5 size-5 shrink-0 text-amber-600 dark:text-amber-400" />
              <div className="space-y-1 text-xs">
                <p className="font-semibold text-foreground">Power off the actual Aiven service?</p>
                <p className="text-muted-foreground">
                  Connections will be interrupted. Aiven removes the service instances
                  and restores available backups when powered on. Data without backups
                  may be permanently lost.
                </p>
                <p className="text-muted-foreground">
                  Unclean power-off is disabled by the backend; this does not guarantee data preservation.
                </p>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={confirmationId}>Type POWER OFF to confirm</Label>
              <Input
                id={confirmationId}
                placeholder="POWER OFF"
                autoComplete="off"
                value={confirmation}
                disabled={busy}
                onChange={(event) => setConfirmation(event.target.value)}
              />
            </div>
          </>
        )}

        {!isPowerOff && !accepted && !reached && (
          <p className="text-xs text-muted-foreground">
            Aiven will provision service instances and restore available backups.
            Startup may take several minutes or longer, and paid plans may resume billing.
          </p>
        )}
      </div>
    </AppModal>
  );
}
