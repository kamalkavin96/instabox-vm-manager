import { useId } from 'react';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { ATLAS_DELETE_CONFIRMATION } from '../utils/atlasDelete.utils';

interface Props {
  value: string;

  disabled?: boolean;

  onChange: (value: string) => void;
}

export default function AtlasDeleteConfirmation({
  value,
  disabled = false,
  onChange,
}: Props) {
  const inputId = useId();

  return (
    <div className="space-y-2">
      <Label htmlFor={inputId}>
        Type{' '}
        <span className="text-destructive font-mono font-bold">
          {ATLAS_DELETE_CONFIRMATION}
        </span>{' '}
        to confirm
      </Label>

      <Input
        id={inputId}
        value={value}
        disabled={disabled}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        placeholder={ATLAS_DELETE_CONFIRMATION}
        className="font-mono"
        onChange={(event) => onChange(event.target.value)}
      />

      <p className="text-muted-foreground text-xs">
        Confirmation is case-sensitive.
      </p>
    </div>
  );
}
