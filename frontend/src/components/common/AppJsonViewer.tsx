import { useState, useMemo, type ReactNode } from 'react';
import AppCopyButton from './AppCopyButton';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { ChevronRight, ChevronDown, Search } from 'lucide-react';

interface AppJsonViewerProps {
  readonly data: unknown;
  readonly title?: string;
  readonly copyable?: boolean;
  readonly className?: string;
}

function renderValue(val: unknown, depth = 0, keyName?: string): ReactNode {
  if (val === null) return <span className="text-blue-600 dark:text-blue-400 font-semibold">null</span>;
  if (typeof val === 'boolean') return <span className="text-blue-600 dark:text-blue-400 font-semibold">{String(val)}</span>;
  if (typeof val === 'number') return <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{val}</span>;
  if (typeof val === 'string') return <span className="text-amber-700 dark:text-amber-300">"{val}"</span>;

  return <JsonNode data={val} depth={depth} keyName={keyName} />;
}

function JsonNode({ data, depth = 0, keyName }: { readonly data: unknown; readonly depth?: number; readonly keyName?: string }) {
  const [expanded, setExpanded] = useState(true);
  const isArray = Array.isArray(data);
  const isObject = data !== null && typeof data === 'object';

  if (!isObject) return renderValue(data, depth, keyName);

  const entries = Object.entries(data as Record<string, unknown>);
  if (entries.length === 0) {
    return <span className="text-muted-foreground">{isArray ? '[]' : '{}'}</span>;
  }

  return (
    <div className="inline-block">
      <button
        type="button"
        className="cursor-pointer select-none inline-flex items-center gap-1 font-semibold text-muted-foreground hover:text-foreground bg-transparent border-0 p-0 text-left font-mono"
        onClick={() => setExpanded(!expanded)}
      >
        {expanded ? <ChevronDown size={14} className="shrink-0 text-muted-foreground" /> : <ChevronRight size={14} className="shrink-0 text-muted-foreground" />}
        <span className="text-foreground/80">{isArray ? `Array(${entries.length})` : `{...}`}</span>
      </button>
      {expanded && (
        <div className="pl-4 border-l border-border/60 my-0.5 space-y-0.5">
          {entries.map(([k, v]) => (
            <div key={k} className="flex items-start gap-2 leading-relaxed">
              <span className="text-sky-600 dark:text-sky-400 shrink-0 font-medium">"{k}":</span>
              <div className="min-w-0 break-all">{renderValue(v, depth + 1, k)}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AppJsonViewer({
  data,
  title = 'JSON',
  copyable = false,
  className,
}: AppJsonViewerProps) {
  const [filter, setFilter] = useState('');

  const content = useMemo(() => {
    try {
      return JSON.stringify(data, null, 2) ?? 'null';
    } catch {
      return null;
    }
  }, [data]);

  const filteredData = useMemo(() => {
    if (!filter.trim()) return data;
    try {
      const q = filter.toLowerCase();
      const match = (obj: unknown): unknown => {
        if (obj === null || typeof obj !== 'object') return String(obj).toLowerCase().includes(q) ? obj : undefined;
        if (Array.isArray(obj)) {
          const res = obj.map(match).filter(x => x !== undefined);
          return res.length > 0 ? res : undefined;
        }
        const res: Record<string, unknown> = {};
        let has = false;
        for (const [k, v] of Object.entries(obj)) {
          if (k.toLowerCase().includes(q)) {
            res[k] = v;
            has = true;
          } else {
            const mv = match(v);
            if (mv !== undefined) {
              res[k] = mv;
              has = true;
            }
          }
        }
        return has ? res : undefined;
      };
      return match(data) ?? {};
    } catch {
      return data;
    }
  }, [data, filter]);

  return (
    <div className={cn('overflow-hidden rounded-lg border bg-card text-card-foreground font-mono text-xs shadow-sm', className)}>
      <div className="bg-muted/40 flex flex-wrap items-center justify-between border-b px-3 py-2 gap-2">
        <span className="font-sans font-medium text-xs text-foreground/90">{title}</span>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filter JSON..."
              className="h-7 w-40 pl-8 text-xs bg-background border-input font-sans text-foreground"
            />
          </div>
          {copyable && content !== null && (
            <AppCopyButton value={content} label={title} />
          )}
        </div>
      </div>

      <div className="max-h-[500px] overflow-auto p-4 leading-relaxed bg-muted/10">
        {content === null ? (
          <div className="text-destructive">Unable to display JSON data.</div>
        ) : (
          <JsonNode data={filteredData} />
        )}
      </div>
    </div>
  );
}
