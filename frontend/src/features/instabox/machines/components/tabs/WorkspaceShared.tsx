import type { ReactNode } from 'react';

import { AlertCircle } from 'lucide-react';

import { Button } from '@/components/ui/button';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';

export const inputClass = `
    h-8 w-full rounded-md border border-input
    bg-background px-2 text-sm
    focus-visible:outline-2
    focus-visible:outline-primary
`;

interface PanelProps {
  title: string;
  actions?: ReactNode;
  children: ReactNode;
}

export function Panel({ title, actions, children }: Readonly<PanelProps>) {
  return (
    <section className="bg-card min-w-0 rounded-md border">
      <header
        className="bg-muted/20 flex flex-wrap items-center justify-between gap-2
          border-b px-3 py-2"
      >
        <h2 className="text-sm font-semibold">{title}</h2>

        {actions}
      </header>

      <div className="p-3">{children}</div>
    </section>
  );
}

export function Failure({ retry }: { retry: () => void }) {
  return (
    <div
      role="alert"
      className="bg-destructive/5 text-destructive flex items-center gap-2
        rounded-md p-3 text-sm"
    >
      <AlertCircle className="size-4" />

      <span className="flex-1">Unable to load resources</span>

      <Button size="sm" variant="outline" onClick={retry}>
        Retry
      </Button>
    </div>
  );
}

interface ModalProps {
  title: string;
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}

export function Modal({
  title,
  open,
  onClose,
  children,
}: Readonly<ModalProps>) {
  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!value) onClose();
      }}
    >
      <DialogContent className="max-h-[85dvh] overflow-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>

          <DialogDescription>Machine workspace</DialogDescription>
        </DialogHeader>

        {children}
      </DialogContent>
    </Dialog>
  );
}

export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="grid gap-1.5 text-xs font-medium">
      {label}
      {children}
    </label>
  );
}
