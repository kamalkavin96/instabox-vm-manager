import { Play, Square, RotateCw, Loader2, Ellipsis, Pencil, Trash2, FolderOpen, Copy, Power } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { useExecuteOracleInstanceActionMutation } from '../api/oracleInstanceApi';
import type { OracleInstance, InstanceAction } from '../types/instance.types';
import { getErrorMessage } from '../../tenancies/utils/tenancy.utils';

export default function InstanceActions({instance, compact=false,onEdit,onTerminate,onOpenCompartment,onCopyId,canAct}:{instance:OracleInstance;compact?:boolean;onEdit?:()=>void;onTerminate?:()=>void;onOpenCompartment?:()=>void;onCopyId?:()=>void;canAct?:()=>boolean}){
  const [execute,{isLoading}]=useExecuteOracleInstanceActionMutation({fixedCacheKey:'oracle-instance-action-'+instance.tenancyId+'-'+instance.instanceId});
  const running=instance.lifecycleState==='RUNNING',stopped=instance.lifecycleState==='STOPPED';
  async function run(action:InstanceAction){
    if(canAct&&!canAct())return;
    if(!window.confirm('Execute '+action+' on '+instance.displayName+'?'))return;
    try{await execute({tenancyId:instance.tenancyId,instanceId:instance.instanceId,action}).unwrap();toast.success('Instance action accepted');}
    catch(error){toast.error(getErrorMessage(error,'Instance action failed'));}
  }
  return <div className="flex flex-wrap items-center gap-1">
    {!compact&&<><Button size="sm" variant="outline" disabled={!stopped||isLoading} onClick={()=>void run('START')}><Play className="size-3.5"/>Start</Button><Button size="sm" variant="outline" disabled={!running||isLoading} onClick={()=>void run('SOFTSTOP')}><Square className="size-3.5"/>Stop</Button>{!onEdit&&<Button size="sm" variant="outline" disabled={!running||isLoading} onClick={()=>void run('SOFTRESET')}><RotateCw className="size-3.5"/>Reboot</Button>}</>}
    <DropdownMenu><DropdownMenuTrigger asChild><Button size={compact?'icon-sm':'sm'} variant="outline" disabled={isLoading} aria-label="Instance operations">{isLoading?<Loader2 className="size-4 animate-spin"/>:<Ellipsis className="size-4"/>}{!compact&&'More'}</Button></DropdownMenuTrigger><DropdownMenuContent align="end" className="min-w-52 whitespace-nowrap">
      {compact&&<><DropdownMenuItem disabled={!stopped} onSelect={()=>void run('START')}><Play/>Start</DropdownMenuItem><DropdownMenuItem disabled={!running} onSelect={()=>void run('SOFTSTOP')}><Square/>Stop</DropdownMenuItem><DropdownMenuItem disabled={!running} onSelect={()=>void run('SOFTRESET')}><RotateCw/>Reboot</DropdownMenuItem><DropdownMenuSeparator/></>}
      {onEdit&&<><DropdownMenuItem disabled={!running&&!stopped} onSelect={onEdit}><Pencil/>Edit / resize</DropdownMenuItem><DropdownMenuItem disabled={!running} onSelect={()=>void run('SOFTRESET')}><RotateCw/>Reboot</DropdownMenuItem></>}
      {onOpenCompartment&&<DropdownMenuItem onSelect={onOpenCompartment}><FolderOpen/>Open compartment</DropdownMenuItem>}{onCopyId&&<DropdownMenuItem onSelect={onCopyId}><Copy/>Copy OCID</DropdownMenuItem>}
      <DropdownMenuSeparator/><DropdownMenuItem variant="destructive" disabled={!running} onSelect={()=>void run('STOP')}><Power/>Force stop</DropdownMenuItem><DropdownMenuItem variant="destructive" disabled={!running} onSelect={()=>void run('RESET')}><RotateCw/>Force reboot</DropdownMenuItem>
      {onTerminate&&<DropdownMenuItem variant="destructive" disabled={!running&&!stopped} onSelect={onTerminate}><Trash2/>Terminate instance</DropdownMenuItem>}
    </DropdownMenuContent></DropdownMenu>
  </div>;
}
