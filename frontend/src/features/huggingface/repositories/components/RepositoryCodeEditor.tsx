import { Component, useEffect, useRef, useState, type ReactNode } from 'react';
import Editor, { DiffEditor } from '@/components/common/LocalMonacoEditor';
import type { OnMount } from '@monaco-editor/react';
import type { editor } from 'monaco-editor';
import { Button } from '@/components/ui/button';
import { Code2, FileText, Search, Braces, WrapText, Map, GitCompare, Save, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

export type Theme = 'auto'|'dark'|'light';
const languages: Record<string,string> = {js:'javascript',jsx:'javascript',mjs:'javascript',cjs:'javascript',ts:'typescript',tsx:'typescript',json:'json',jsonc:'json',py:'python',md:'markdown',mdx:'markdown',yaml:'yaml',yml:'yaml',toml:'ini',ini:'ini',txt:'plaintext',sh:'shell',bash:'shell',zsh:'shell',html:'html',htm:'html',css:'css',scss:'scss',less:'less',xml:'xml',svg:'xml',sql:'sql',java:'java',kt:'kotlin',go:'go',rs:'rust',cpp:'cpp',c:'c',h:'cpp',cs:'csharp',rb:'ruby',php:'php',ps1:'powershell',bat:'bat',tf:'hcl',csv:'plaintext',properties:'ini'};
export function codeLanguage(path:string) {
  const name=path.split('/').pop()?.toLowerCase()||'';
  if(name==='dockerfile'||name.startsWith('dockerfile.'))return 'dockerfile';
  if(name==='makefile')return 'makefile';
  return languages[name.split('.').pop()||'']||'plaintext';
}
class Boundary extends Component<{children:ReactNode;fail:()=>void},{failed:boolean}> {
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  componentDidCatch(){this.props.fail();}
  render(){return this.state.failed?null:this.props.children;}
}
export default function RepositoryCodeEditor({path,content,original,readOnly,theme,onChange,onSave}:{
  path:string;content:string;original:string;readOnly:boolean;theme:Theme;onChange:(s:string)=>void;onSave:()=>void
}) {
  const [dark,setDark]=useState(()=>document.documentElement.classList.contains('dark'));
  const [plain,setPlain]=useState(false);
  const [diff,setDiff]=useState(false);
  const [ready,setReady]=useState(false);
  const [wrap,setWrap]=useState(false);
  const [mini,setMini]=useState(false);
  const [attempt,setAttempt]=useState(0);
  const [language,setLanguage]=useState(()=>codeLanguage(path));
  const instance=useRef<editor.IStandaloneCodeEditor|null>(null);
  useEffect(()=>{
    const observer=new MutationObserver(()=>setDark(document.documentElement.classList.contains('dark')));
    observer.observe(document.documentElement,{attributes:true,attributeFilter:['class','data-theme']});
    return ()=>observer.disconnect();
  },[]);
  useEffect(()=>{
    if(plain||ready||diff)return;
    const t=setTimeout(()=>{setPlain(true);toast.info('Code editor unavailable; plain text mode is active.');},8000);
    return ()=>clearTimeout(t);
  },[plain,ready,diff,attempt]);
  const isDark=theme==='dark'||(theme==='auto'&&dark);
  const monacoTheme=isDark?'vs-dark':'vs';
  const mounted:OnMount=e=>{instance.current=e;setReady(true);};
  const format=async()=>{
    if(readOnly)return;
    try{
      if(language==='json'){onChange(JSON.stringify(JSON.parse(content),null,2)+'\n');return;}
      const action=instance.current?.getAction('editor.action.formatDocument');
      if(!action?.isSupported()){toast.info('No formatter registered for this language.');return;}
      await action.run();
    }catch{toast.error('Cannot format the current document. Check syntax.');}
  };
  const switchCode=()=>{setPlain(false);setDiff(false);setReady(false);setAttempt(a=>a+1);};
  const options:editor.IStandaloneEditorConstructionOptions={readOnly,automaticLayout:true,fontSize:13,tabSize:2,lineNumbers:'on',wordWrap:wrap?'on':'off',
    minimap:{enabled:mini},scrollBeyondLastLine:false,bracketPairColorization:{enabled:true},renderWhitespace:'selection',padding:{top:8,bottom:8}};
  return <div className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden" style={{background:isDark?'#1b2028':'#f8fafc',color:isDark?'#d9e1ed':'#172033'}}
    onKeyDownCapture={e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();e.stopPropagation();if(!readOnly)onSave();}}}>
    <div className="flex shrink-0 items-center gap-1 overflow-x-auto border-b border-current/10 px-2 py-1 text-xs">
      <Button size="sm" variant="ghost" className="h-7" onClick={switchCode} disabled={!plain&&!diff}><Code2 className="size-3.5"/> Code</Button>
      <Button size="sm" variant="ghost" className="h-7" onClick={()=>{setPlain(true);setDiff(false);}} disabled={plain&&!diff}><FileText className="size-3.5"/> Text</Button>
      <Button size="sm" variant="ghost" className="h-7" onClick={()=>setDiff(!diff)} disabled={plain}><GitCompare className="size-3.5"/> Diff</Button>
      <Button size="sm" variant="ghost" className="h-7" disabled={plain||diff||!ready} onClick={()=>void instance.current?.getAction('actions.find')?.run()}><Search className="size-3.5"/> Find</Button>
      <Button size="sm" variant="ghost" className="h-7" disabled={readOnly||diff} onClick={()=>void format()}><Braces className="size-3.5"/> Format</Button>
      <Button size="icon" variant="ghost" className="size-7" title="Toggle word wrap" onClick={()=>setWrap(!wrap)}><WrapText className="size-3.5"/></Button>
      <Button size="icon" variant="ghost" className="size-7" title="Toggle minimap" onClick={()=>setMini(!mini)}><Map className="size-3.5"/></Button>
      <select aria-label="Editor language" className="ml-auto rounded border border-current/20 bg-transparent px-1 py-1" value={language} onChange={e=>setLanguage(e.target.value)}>
        {[...new Set(['plaintext',language,...Object.values(languages)])].sort().map(l=><option className="bg-background text-foreground" key={l}>{l}</option>)}
      </select>
      <Button size="sm" variant="ghost" className="h-7" disabled={readOnly} onClick={onSave}><Save className="size-3.5"/> Stage</Button>
    </div>
    <div className="relative min-h-0 flex-1">
      {diff&&!plain?<Boundary key="diff" fail={()=>{setPlain(true);setDiff(false);}}>
        <DiffEditor height="100%" theme={monacoTheme} language={language} original={original} modified={content} options={{readOnly:true,automaticLayout:true,renderSideBySide:true,minimap:{enabled:false}}}/>
      </Boundary>:!plain?<div className="absolute inset-0" style={{visibility:ready?'visible':'hidden'}}>
        <Boundary key={attempt} fail={()=>setPlain(true)}>
          <Editor height="100%" width="100%" theme={monacoTheme} language={language} value={content} onMount={mounted} loading={null}
            onChange={v=>{if(v!==undefined&&!readOnly)onChange(v);}} options={options}/>
        </Boundary>
      </div>:null}
      {!diff&&(plain||!ready)&&<textarea aria-label="File contents" spellCheck={false} className="absolute inset-0 h-full w-full resize-none bg-transparent p-3 font-mono text-[13px] leading-6 outline-none" value={content}
        readOnly={readOnly} onFocus={()=>{if(!ready)setPlain(true);}} onChange={e=>onChange(e.target.value)} wrap={wrap?'soft':'off'}/>}
      {!ready&&!plain&&!diff&&<span className="pointer-events-none absolute right-3 top-3 flex items-center gap-1 text-xs"><Loader2 className="size-3 animate-spin"/> Loading editor</span>}
    </div>
    <div className="flex shrink-0 justify-between border-t border-current/10 px-3 py-1 text-[11px]"><span>{readOnly?'Read only':'UTF-8'} · {language}</span><span>{content.split(/\r\n|\r|\n/).length.toLocaleString()} lines</span></div>
  </div>;
}
