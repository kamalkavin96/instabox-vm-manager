import type { ReactNode } from 'react';

interface AtlasDetailFieldProps {
  label: string;
  children?: ReactNode;
  className?: string;
}

export default function AtlasDetailField({
  label,
  children,
  className = '',
}: AtlasDetailFieldProps) {
  return (
    <div className={`min-w-0 space-y-1 ${className}`}>
      <dt className="text-muted-foreground text-xs">{label}</dt>

      <dd className="text-sm font-medium break-words">{children ?? '—'}</dd>
    </div>
  );
}
