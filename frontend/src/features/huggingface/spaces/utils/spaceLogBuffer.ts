// Render only text and allowlisted ANSI foreground SGR attributes. Never execute
// escape sequences, OSC hyperlinks, terminal commands, HTML, or remote CSS.
export type LogSource = 'stdout' | 'stderr';
export type LogLevel = 'TRACE' | 'DEBUG' | 'INFO' | 'WARN' | 'ERROR' | 'FATAL' | 'OTHER';
export interface LogStyle { color?: string; bold?: boolean; italic?: boolean; underline?: boolean }
export interface LogSpan extends LogStyle { text: string }
export interface LogLine { id: number; source: LogSource; text: string; spans: LogSpan[]; clipped?: boolean }
type StreamState = { style: LogStyle; escape: 'none' | 'esc' | 'esc-intermediate' | 'csi' | 'string' | 'string-esc'; sequence: string; line: LogLine | null };
const ANSI = ['#777777','#f48771','#a6d189','#dcdcaa','#75beff','#c586c0','#4ec9b0','#d4d4d4','#9b9b9b','#ff9d8a','#b5cea8','#e8dcb5','#9cdcfe','#dda0dd','#89ddff','#ffffff'];
const channel = (): StreamState => ({ style: {}, escape: 'none', sequence: '', line: null });
const MAX_LINE = 32000;
const MAX_SPANS = 512;
const rgb = (r: number,g: number,b: number) => '#' + [r,g,b].map(v=>v.toString(16).padStart(2,'0')).join('');
const validRgb = (v: number) => Number.isInteger(v)&&v>=0&&v<=255;
function palette(n:number):string|undefined {
  if(!validRgb(n))return undefined;
  if(n<16)return ANSI[n];
  if(n>=232){const x=8+(n-232)*10;return rgb(x,x,x);}
  const p=n-16, c=[0,95,135,175,215,255];
  return rgb(c[Math.floor(p/36)],c[Math.floor(p/6)%6],c[p%6]);
}
function sgr(state:StreamState, sequence:string) {
  if(!/^[0-9;]*$/.test(sequence))return;
  const parts=sequence.split(';').map(s=>s===''?0:Number(s));
  for(let i=0;i<parts.length;i++){
    const n=parts[i];
    if(n===0)state.style={};
    else if(n===1)state.style={...state.style,bold:true};
    else if(n===22)state.style={...state.style,bold:false};
    else if(n===3||n===23)state.style={...state.style,italic:n===3};
    else if(n===4||n===24)state.style={...state.style,underline:n===4};
    else if(n===39)state.style={...state.style,color:undefined};
    else if(n>=30&&n<=37)state.style={...state.style,color:ANSI[n-30]};
    else if(n>=90&&n<=97)state.style={...state.style,color:ANSI[n-90+8]};
    else if(n===38||n===48||n===58){
      // Ignore background/underline colors but consume their parameters.
      const mode=parts[++i];
      if(mode===5){const color=palette(parts[++i]);if(n===38&&color)state.style={...state.style,color};}
      else if(mode===2){const r=parts[++i],g=parts[++i],b=parts[++i];if(n===38&&[r,g,b].every(validRgb))state.style={...state.style,color:rgb(r,g,b)};}
      else break;
    }
  }
}
function same(a:LogStyle,b:LogStyle){return a.color===b.color&&a.bold===b.bold&&a.italic===b.italic&&a.underline===b.underline;}

export function getLogLevel(text:string):LogLevel {
  // Prefer explicit common log-level tokens near the start. Do not treat every
  // word "error" in a JSON payload/URL or every stderr message as an error.
  const prefix=text.slice(0,240);
  const raw=prefix.match(/\b(?:TRACE|DEBUG|INFO|WARN(?:ING)?|ERROR|FATAL|CRITICAL)\b/)?.[0]
    || prefix.match(/(?:\[|\b(?:level|severity)\s*[:=]\s*["']?|"(?:level|severity)"\s*:\s*")\s*(trace|debug|info|warn(?:ing)?|error|fatal|critical)\b/i)?.[1]?.toUpperCase();
  if(raw==='WARNING')return 'WARN';
  if(raw==='CRITICAL')return 'FATAL';
  if(raw==='TRACE'||raw==='DEBUG'||raw==='INFO'||raw==='WARN'||raw==='ERROR'||raw==='FATAL')return raw;
  if(/\b(?:[\w.$]+Exception|Traceback \(most recent call last\)|[\w.$]+Error):/.test(prefix)||/^Caused by:/.test(prefix))return 'ERROR';
  return 'OTHER';
}

export class SpaceLogBuffer {
  private streams:Record<LogSource,StreamState>={stdout:channel(),stderr:channel()};
  private complete:LogLine[]=[];
  private serial=0;
  private chars=0;
  private spanCount=0;
  private dropped=0;
  private lost=false;
  private readonly maxChars: number;
  private readonly maxLines: number;
  constructor(maxChars=500000,maxLines=3000){
    this.maxChars=maxChars;
    this.maxLines=maxLines;
  }
  reset(){this.streams={stdout:channel(),stderr:channel()};this.complete=[];this.chars=0;this.spanCount=0;this.dropped=0;this.lost=false;}
  private current(source:LogSource,s:StreamState){
    if(!s.line)s.line={id:++this.serial,source,text:'',spans:[]};
    return s.line;
  }
  private append(source:LogSource,s:StreamState,value:string){
    if(!value)return;
    const line=this.current(source,s);
    const take=value.slice(0,Math.max(0,MAX_LINE-line.text.length));
    if(take.length!==value.length){line.clipped=true;this.lost=true;}
    if(!take)return;
    line.text+=take;
    this.chars+=take.length;
    const previous=line.spans[line.spans.length-1];
    if(previous&&(same(previous,s.style)||line.spans.length>=MAX_SPANS))previous.text+=take;
    else {line.spans.push({text:take,...s.style});this.spanCount++;}
  }
  private finish(source:LogSource,s:StreamState){
    this.complete.push(this.current(source,s));s.line=null;
  }
  push(data:string,source:LogSource='stdout'){
    const s=this.streams[source];
    let from=-1;
    const flush=(to:number)=>{if(from>=0){this.append(source,s,data.slice(from,to));from=-1;}};
    for(let i=0;i<data.length;i++){
      const c=data.charCodeAt(i);
      if(s.escape==='none'){
        if(c===10){flush(i);this.finish(source,s);}
        else if(c===27){flush(i);s.escape='esc';}
        else if(c===0x9b){flush(i);s.escape='csi';s.sequence='';}
        else if(c===0x90||c===0x98||c===0x9d||c===0x9e||c===0x9f){flush(i);s.escape='string';}
        else if(c===9||c>=32&&c!==127&&!(c>=128&&c<=159)){if(from<0)from=i;}
        else flush(i); // discard CR, backspace, BEL and other controls
      }else if(s.escape==='esc'){
        if(c===91){s.escape='csi';s.sequence='';}
        else if(c===93||c===80||c===88||c===94||c===95){s.escape='string';}
        else if(c>=32&&c<=47)s.escape='esc-intermediate';
        else s.escape='none';
      }else if(s.escape==='esc-intermediate'){
        if(c>=48&&c<=126)s.escape='none';
      }else if(s.escape==='csi'){
        if(c>=64&&c<=126){
          if(c===109&&s.sequence.length<=96)sgr(s,s.sequence);
          s.escape='none';s.sequence='';
        }else if(c===27){s.escape='esc';s.sequence='';}
        else if(c===10){s.escape='none';s.sequence='';this.finish(source,s);}
        else if(s.sequence.length<=96)s.sequence+=data[i];
      }else if(s.escape==='string'){
        if(c===10){s.escape='none';this.finish(source,s);}
        else if(c===7||c===0x9c)s.escape='none';
        else if(c===27)s.escape='string-esc';
      }else if(s.escape==='string-esc'){
        s.escape=c===92||c===0x9c?'none':'string';
      }
    }
    flush(data.length);
    // Count empty lines as well, so a very noisy stream cannot fill the browser.
    let remove=0;
    while(remove<this.complete.length&&(this.chars>this.maxChars||this.complete.length-remove>this.maxLines||this.spanCount>24000)){
      this.chars-=this.complete[remove].text.length;this.spanCount-=this.complete[remove].spans.length;remove++;this.lost=true;
    }
    if(remove){this.complete.splice(0,remove);this.dropped+=remove;}
  }
  snapshot(){
    const partial=Object.values(this.streams).flatMap(s=>s.line?[{...s.line,spans:s.line.spans.map(p=>({...p}))}]:[]).sort((a,b)=>a.id-b.id);
    return {lines:[...this.complete,...partial].sort((a,b)=>a.id-b.id),dropped:this.dropped,truncated:this.lost};
  }
  plain(){const rows=this.snapshot().lines;return rows.map(r=>r.text+(r.clipped?' [line truncated]':'')).join('\n');}
}
