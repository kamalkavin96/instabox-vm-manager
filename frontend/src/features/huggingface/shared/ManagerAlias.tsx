import { useId, useState, type FormEvent } from 'react';
import { Info, Loader2, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useUpdateHuggingFaceManagerInfoMutation, type ManagerResource } from './managerInfoApi';
import { errorMessage } from './hubManagementApi';

interface Props {
  resource: ManagerResource;
  alias?: string | null;
  description?: string | null;
  disabled?: boolean;
}

/** One compact component for list, account tabs and detail header. */
export default function ManagerAlias({resource, alias, description, disabled}: Props) {
  const [open,setOpen] = useState(false);
  const [draftAlias,setDraftAlias] = useState('');
  const [draftDescription,setDraftDescription] = useState('');
  const [failure,setFailure] = useState('');
  const [update,{isLoading}] = useUpdateHuggingFaceManagerInfoMutation();
  const uid=useId();
  const start=()=>{
    setDraftAlias(alias??'');
    setDraftDescription(description??'');
    setFailure('');
    setOpen(true);
  };
  const submit=async(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault();
    if(isLoading||disabled)return;
    setFailure('');
    try{
      await update({...resource,managerAlias:draftAlias.trim()||null,managerDescription:draftDescription.trim()||null}).unwrap();
      setOpen(false);
      toast.success('Cloud Manager details saved');
    }catch(err){setFailure(errorMessage(err));}
  };

  return <>
    <div className="inline-flex min-w-[7rem] max-w-[14rem] items-center gap-1 whitespace-nowrap">
      <span title={alias||undefined} className={'min-w-0 truncate text-xs font-medium '+(alias?'text-foreground':'text-muted-foreground')}>{alias||'—'}</span>
      {description?.trim() && <TooltipProvider delayDuration={200}>
        <Tooltip>
          <TooltipTrigger asChild>
            <button type="button" aria-label="Show Cloud Manager description" className="grid size-6 shrink-0 place-items-center rounded text-sky-500 hover:bg-muted focus-visible:outline focus-visible:outline-2">
              <Info className="size-3.5"/>
            </button>
          </TooltipTrigger>
          <TooltipContent side="top" sideOffset={6} className="max-w-[min(24rem,80vw)] whitespace-pre-wrap break-words text-left font-normal [overflow-wrap:anywhere]">
            {description}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>}
      <Button type="button" variant="ghost" size="icon" className="size-6 shrink-0" disabled={disabled||isLoading} title={alias?'Edit local alias and description':'Add local alias and description'} aria-label={'Edit Cloud Manager details for '+resource.name} onClick={start}><Pencil className="size-3 text-muted-foreground"/></Button>
    </div>
    <Dialog open={open} onOpenChange={value=>{if(!isLoading)setOpen(value);}}>
      <DialogContent>
        <DialogHeader><DialogTitle>Cloud Manager details</DialogTitle><DialogDescription>{resource.owner}/{resource.name}. These values are local and do not rename or modify the Hugging Face resource.</DialogDescription></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor={uid+'-alias'}>Alias name</Label>
            <Input id={uid+'-alias'} value={draftAlias} maxLength={120} disabled={isLoading} onChange={e=>setDraftAlias(e.target.value)} placeholder="e.g. Production processor"/>
            <p className="text-xs text-muted-foreground">{draftAlias.length}/120</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={uid+'-description'}>Description</Label>
            <Textarea id={uid+'-description'} value={draftDescription} maxLength={2000} disabled={isLoading} rows={5} onChange={e=>setDraftDescription(e.target.value)} placeholder="Internal notes about this resource"/>
            <p className="text-xs text-muted-foreground">{draftDescription.length}/2000 · Shown when hovering the info icon.</p>
          </div>
          {failure&&<p role="alert" className="break-words text-sm text-destructive">{failure}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={isLoading} onClick={()=>{setDraftAlias('');setDraftDescription('');}}>Clear fields</Button>
            <Button type="button" variant="outline" disabled={isLoading} onClick={()=>setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={isLoading||disabled}>{isLoading&&<Loader2 className="size-4 animate-spin"/>}Save</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  </>;
}
