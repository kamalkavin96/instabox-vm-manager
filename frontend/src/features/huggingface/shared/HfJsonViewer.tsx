import { useMemo } from 'react';
import Editor from '@/components/common/LocalMonacoEditor';
import { Copy, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useAvailablePanelHeight } from './useAvailablePanelHeight';

export default function HfJsonViewer({title='JSON',data,isLoading=false,isError=false,onRetry}:{
  title?:string;data:unknown;isLoading?:boolean;isError?:boolean;onRetry?:()=>void
}) {
  const {ref,height}=useAvailablePanelHeight(260);
  const content=useMemo(()=>data==null?'':(JSON.stringify(data,null,2)??''),[data]);
  return <div ref={ref} className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-lg border" style={{height:height??'min(65dvh, 650px)'}}>
    <div className="flex shrink-0 items-center gap-2 border-b bg-card px-3 py-2">
      <span className="flex-1 truncate text-sm font-medium">{title}</span>
      {onRetry&&<Button size="sm" variant="outline" disabled={isLoading} onClick={onRetry}><RefreshCw className={'size-4 '+(isLoading?'animate-spin':'')}/> Refresh</Button>}
      <Button variant="outline" size="sm" disabled={!content} onClick={()=>void navigator.clipboard.writeText(content).then(()=>toast.success('JSON copied'),()=>toast.error('Unable to copy JSON'))}><Copy className="size-4"/> Copy</Button>
    </div>
    {isError?<div role="alert" className="p-4 text-sm text-destructive">Unable to retrieve metadata. Refresh to retry.</div>:
    isLoading&&!content?<div className="p-4 text-sm text-muted-foreground">Loading metadata…</div>:
    !content?<div className="p-4 text-sm text-muted-foreground">No metadata available.</div>:
    <div className="flex min-h-0 flex-1 flex-col bg-[#1e1e1e]">
      <div className="shrink-0 border-b border-white/10 px-3 py-1 font-mono text-xs text-[#9cdcfe]">JSON · Read only · Ctrl/Cmd+F to find</div>
      <div className="min-h-0 flex-1"><Editor height="100%" language="json" theme="vs-dark" value={content} options={{readOnly:true,domReadOnly:true,automaticLayout:true,minimap:{enabled:false},fontSize:13,scrollBeyondLastLine:false,wordWrap:'on',folding:true,renderLineHighlight:'none',ariaLabel:'Read-only JSON metadata'}}/></div>
    </div>}
  </div>;
}
