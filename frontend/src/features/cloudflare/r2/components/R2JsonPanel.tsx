import { useState } from 'react';
import { Copy, Check, Code } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface R2JsonPanelProps {
  data: unknown;
  title?: string;
}

export function R2JsonPanel({ data, title = 'Bucket JSON Details' }: R2JsonPanelProps) {
  const [copied, setCopied] = useState(false);
  const jsonString = JSON.stringify(data, null, 2);

  const handleCopy = () => {
    navigator.clipboard.writeText(jsonString);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-base font-medium flex items-center gap-2">
          <Code className="size-4 text-blue-500" />
          {title}
        </CardTitle>
        <Button variant="outline" size="sm" onClick={handleCopy} className="gap-1.5">
          {copied ? <Check className="size-3.5 text-green-500" /> : <Copy className="size-3.5" />}
          {copied ? 'Copied' : 'Copy JSON'}
        </Button>
      </CardHeader>
      <CardContent>
        <pre className="rounded-lg bg-muted p-4 font-mono text-xs overflow-x-auto max-h-[400px]">
          {jsonString}
        </pre>
      </CardContent>
    </Card>
  );
}
