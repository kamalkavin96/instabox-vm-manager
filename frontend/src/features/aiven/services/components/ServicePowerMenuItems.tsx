import { Power, PowerOff } from 'lucide-react';

import { DropdownMenuItem } from '@/components/ui/dropdown-menu';

import type { AivenPowerAction } from '../types/aivenServiceLifecycle.types';

interface ServicePowerMenuItemsProps {
  disabled?: boolean;
  onSelect: (action: AivenPowerAction) => void;
}

export function ServicePowerMenuItems({
  disabled = false,
  onSelect,
}: ServicePowerMenuItemsProps) {
  // Do not disable an action based on cached service state.
  // The confirmation dialog checks the live state before executing.
  return (
    <>
      <DropdownMenuItem disabled={disabled} onSelect={() => onSelect('power-on')}>
        <Power className="size-4 text-green-600 dark:text-green-400" />
        Power On
      </DropdownMenuItem>
      <DropdownMenuItem
        disabled={disabled}
        onSelect={() => onSelect('power-off')}
        className="text-destructive focus:bg-destructive/10 focus:text-destructive"
      >
        <PowerOff className="size-4" />
        Power Off
      </DropdownMenuItem>
    </>
  );
}
