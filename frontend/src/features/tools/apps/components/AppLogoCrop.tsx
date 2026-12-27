import { useEffect,useMemo,useRef,useState,type PointerEvent,type KeyboardEvent,type CSSProperties } from 'react';
import { AppWindow, Check, Crop, ImagePlus, Loader2, RotateCcw, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LOGO_SIZE,MAX_SOURCE_BYTES,canDecodeDimensions,cropGeometry,drawLogo,encodeLogo,type CropMode,type Point } from './logoCrop';
import type { ToolApp } from '../api/types';
import { appLogoUrl,type LogoCatalog } from './appLogoUrl';

export type LogoDraft={action:'KEEP'|'REMOVE'}|{action:'SET';png:string};
const ZERO:Point={x:0,y:0};
const checker:CSSProperties={
  backgroundColor:'var(--muted)',
  backgroundImage:'linear-gradient(45deg,rgba(127,127,127,.16) 25%,transparent 25%),linear-gradient(-45deg,rgba(127,127,127,.16) 25%,transparent 25%),linear-gradient(45deg,transparent 75%,rgba(127,127,127,.16) 75%),linear-gradient(-45deg,transparent 75%,rgba(127,127,127,.16) 75%)',
  backgroundSize:'16px 16px',backgroundPosition:'0 0,0 8px,8px -8px,-8px 0px',
};

function Preview({src}:{src:string|undefined}){
  const [failed,setFailed]=useState(false);
  useEffect(()=>setFailed(false),[src]);
  return <div style={checker} className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-lg border">
    {src&&!failed?<img src={src} alt="Application logo preview" className="size-full object-contain" onError={()=>setFailed(true)}/>:<AppWindow size={24} className="text-muted-foreground"/>}
  </div>;
}

export default function AppLogoCrop({app,draft,onChange,onPendingChange,disabled=false,catalog='apps'}:{
  app?:Pick<ToolApp,'id'|'logoVersion'>;catalog?:LogoCatalog;draft:LogoDraft;onChange:(draft:LogoDraft)=>void;onPendingChange:(pending:boolean)=>void;disabled?:boolean;
}){
  const fileRef=useRef<HTMLInputElement>(null);
  const canvasRef=useRef<HTMLCanvasElement>(null);
  const drag=useRef<{pointer:number;clientX:number;clientY:number;pan:Point;ratio:number}|null>(null);
  const [file,setFile]=useState<File|null>(null);
  const [image,setImage]=useState<HTMLImageElement|null>(null);
  const [mode,setMode]=useState<CropMode>('fit');
  const [zoom,setZoom]=useState(1);
  const [pan,setPan]=useState<Point>(ZERO);
  const [error,setError]=useState('');
  const existing=app?appLogoUrl(app,catalog):undefined;
  const preview=draft.action==='SET'?'data:image/png;base64,'+draft.png:draft.action==='REMOVE'?undefined:existing;
  const geometry=useMemo(()=>image?cropGeometry(image.naturalWidth,image.naturalHeight,mode,zoom,pan):null,[image,mode,zoom,pan]);
  useEffect(()=>{
    if(!file)return;
    let active=true;
    const url=URL.createObjectURL(file);
    const img=new Image();
    img.onload=()=>{
      if(!active)return;
      if(!canDecodeDimensions(img.naturalWidth,img.naturalHeight)){
        setError('Image dimensions are too large. Use a source up to 8192 pixels per side and 36 megapixels.');
        return;
      }
      setImage(img);
    };
    img.onerror=()=>{if(active)setError('This image could not be decoded. Try PNG, JPEG, WebP, GIF, AVIF or a browser-supported SVG.');};
    img.src=url;
    return()=>{active=false;img.onload=null;img.onerror=null;URL.revokeObjectURL(url);};
  },[file]);
  useEffect(()=>{
    if(!image||!geometry||!canvasRef.current)return;
    try{drawLogo(canvasRef.current,image,geometry);}
    catch{setError('The browser could not render this image. Choose a different file.');}
  },[image,geometry]);

  function choose(next:File|undefined){
    if(!next)return;
    setError('');
    if(next.size===0||next.size>MAX_SOURCE_BYTES){
      setError('Choose an image up to 16 MiB.');return;
    }
    if(next.type&&!next.type.startsWith('image/')){
      setError('Choose an image file.');return;
    }
    setImage(null);setMode('fit');setZoom(1);setPan(ZERO);drag.current=null;
    // Force a new File identity even when choosing the same file again.
    setFile(next);onPendingChange(true);
  }
  function closeCrop(){
    drag.current=null;setFile(null);setImage(null);setError('');onPendingChange(false);
    if(fileRef.current)fileRef.current.value='';
  }
  function apply(){
    if(!canvasRef.current||!image||!geometry)return;
    try{
      drawLogo(canvasRef.current,image,geometry);
      const png=encodeLogo(canvasRef.current);
      onChange({action:'SET',png});closeCrop();
    }catch(e){setError(e instanceof Error?e.message:'Unable to crop this image.');}
  }
  function startDrag(e:PointerEvent<HTMLCanvasElement>){
    if(!geometry||disabled)return;
    const rect=e.currentTarget.getBoundingClientRect();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current={pointer:e.pointerId,clientX:e.clientX,clientY:e.clientY,pan:geometry.pan,ratio:LOGO_SIZE/rect.width};
  }
  function moveDrag(e:PointerEvent<HTMLCanvasElement>){
    const start=drag.current;
    if(!start||start.pointer!==e.pointerId)return;
    setPan({x:start.pan.x+(e.clientX-start.clientX)*start.ratio,y:start.pan.y+(e.clientY-start.clientY)*start.ratio});
  }
  function endDrag(e:PointerEvent<HTMLCanvasElement>){
    if(drag.current?.pointer===e.pointerId)drag.current=null;
    if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);
  }
  function keyPan(e:KeyboardEvent<HTMLCanvasElement>){
    if(!geometry||disabled)return;
    const amount=e.shiftKey?12:3;
    const offsets:Record<string,Point>={ArrowLeft:{x:-amount,y:0},ArrowRight:{x:amount,y:0},ArrowUp:{x:0,y:-amount},ArrowDown:{x:0,y:amount}};
    const dir=offsets[e.key];if(!dir)return;
    e.preventDefault();setPan({x:geometry.pan.x+dir.x,y:geometry.pan.y+dir.y});
  }
  return <div className="rounded-lg border bg-muted/15 p-3 space-y-3">
    <div className="flex flex-wrap items-center gap-3">
      <Preview src={preview}/>
      <div className="min-w-0 flex-1">
        <h3 className="text-sm font-semibold">Application logo</h3>
        <p className="text-xs text-muted-foreground">256 × 256 square · PNG output</p>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <input ref={fileRef} type="file" accept="image/*,.svg,.ico" className="hidden" aria-label="Choose logo image" onChange={e=>{const next=e.target.files?.[0];e.target.value='';choose(next);}} disabled={disabled}/>
          <Button type="button" variant="outline" size="sm" onClick={()=>fileRef.current?.click()} disabled={disabled}><ImagePlus size={14}/> {preview?'Replace':'Upload logo'}</Button>
          {preview&&<Button type="button" variant="ghost" size="sm" disabled={disabled} onClick={()=>{closeCrop();onChange({action:existing?'REMOVE':'KEEP'});}}><Trash2 size={14}/>Remove</Button>}
          {draft.action!=='KEEP'&&<Button type="button" variant="ghost" size="sm" disabled={disabled} onClick={()=>{closeCrop();onChange({action:'KEEP'});}}><RotateCcw size={14}/>Undo change</Button>}
        </div>
      </div>
    </div>
    {file&&<div className="rounded-lg border bg-card p-3 space-y-3">
      <div className="flex items-center justify-between gap-2 text-sm font-medium"><span className="flex items-center gap-2"><Crop size={16}/>Crop logo</span><Button type="button" variant="ghost" size="icon-sm" onClick={closeCrop} title="Cancel crop" aria-label="Cancel crop"><X size={15}/></Button></div>
      {image&&geometry?<div className="grid items-start gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-2">
          <canvas ref={canvasRef} width={LOGO_SIZE} height={LOGO_SIZE} style={checker} className="block aspect-square w-full max-w-[256px] mx-auto rounded-md border touch-none cursor-grab active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-ring" tabIndex={0} role="img" aria-label="Square logo crop preview. Drag or use arrow keys to reposition." onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag} onLostPointerCapture={()=>{drag.current=null;}} onKeyDown={keyPan}/>
          <p className="text-center text-[11px] text-muted-foreground">Drag to reposition · transparent area shown as checks</p>
        </div>
        <div className="min-w-0 space-y-3">
          <div className="grid grid-cols-2 gap-1 rounded-md border p-1">
            <Button type="button" size="sm" variant={mode==='fit'?'secondary':'ghost'} aria-pressed={mode==='fit'} onClick={()=>{setMode('fit');setPan(ZERO);setZoom(1);}}>Fit</Button>
            <Button type="button" size="sm" variant={mode==='fill'?'secondary':'ghost'} aria-pressed={mode==='fill'} onClick={()=>{setMode('fill');setPan(ZERO);setZoom(1);}}>Fill / crop</Button>
          </div>
          <label className="block space-y-1 text-xs"><span className="flex justify-between"><span>Zoom</span><span className="tabular-nums">{Math.round(zoom*100)}%</span></span><input type="range" min={1} max={4} step={0.01} value={zoom} onChange={e=>setZoom(Number(e.target.value))} className="w-full accent-primary"/></label>
          <label className="block space-y-1 text-xs"><span>Horizontal position</span><input type="range" min={-geometry.bounds.x} max={geometry.bounds.x} step="any" value={geometry.pan.x} disabled={geometry.bounds.x<0.01} onChange={e=>setPan({x:Number(e.target.value),y:geometry.pan.y})} className="w-full accent-primary"/></label>
          <label className="block space-y-1 text-xs"><span>Vertical position</span><input type="range" min={-geometry.bounds.y} max={geometry.bounds.y} step="any" value={geometry.pan.y} disabled={geometry.bounds.y<0.01} onChange={e=>setPan({x:geometry.pan.x,y:Number(e.target.value)})} className="w-full accent-primary"/></label>
          <Button type="button" variant="outline" size="sm" onClick={()=>{setZoom(1);setPan(ZERO);}}><RotateCcw size={14}/>Reset position</Button>
          <div className="pt-1 border-t text-[11px] text-muted-foreground">{image.naturalWidth} × {image.naturalHeight} → {LOGO_SIZE} × {LOGO_SIZE}</div>
        </div>
      </div>:!error?<div className="flex items-center justify-center gap-2 p-8 text-sm text-muted-foreground"><Loader2 size={16} className="animate-spin"/>Decoding image…</div>:null}
      <div className="flex justify-end gap-2"><Button type="button" variant="outline" size="sm" onClick={closeCrop}>Cancel</Button><Button type="button" size="sm" disabled={!image||!geometry||!!error} onClick={apply}><Check size={14}/>Apply crop</Button></div>
    </div>}
    {error&&<p role="alert" className="text-xs text-destructive">{error}</p>}
  </div>;
}
