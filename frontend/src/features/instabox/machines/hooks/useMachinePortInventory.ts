import { useMemo } from 'react';
import { useGetAllMachinePortsQuery } from '../../ports/services/portApi';
import { indexMachinePorts } from '../utils/machinePortInventory';

export function useMachinePortInventory() {
  // Same cache key and Port/LIST tag as the existing Ports page. One query,
  // regardless of VM count. No per-VM HTTP checks or polling.
  const query = useGetAllMachinePortsQuery(undefined, {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
    refetchOnReconnect: true,
  });
  const data = query.currentData;
  const byMachine = useMemo(() => indexMachinePorts(data), [data]);

  return {
    byMachine,
    hasData: Array.isArray(data),
    isFetching: query.isFetching,
    isError: query.isError,
    refresh: () => { void query.refetch(); },
  };
}

export type MachinePortInventory = ReturnType<typeof useMachinePortInventory>;
