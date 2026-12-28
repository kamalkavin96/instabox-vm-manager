import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import Editor from '@/components/common/LocalMonacoEditor';
import type { OnMount } from '@monaco-editor/react';
import type { editor } from 'monaco-editor';
import { AlertCircle, Code2, FileText, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Props {
  content: string;
  language: string;
  readOnly: boolean;
  onChange: (content: string) => void;
  onSave: () => void;
}

class EditorBoundary extends Component<{ onFailure: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() { return this.state.failed ? null : this.props.children; }
}

/** Always render a usable text surface; code editor loading is not a prerequisite for editing. */
export default function BucketTextEditor({content, language, readOnly, onChange, onSave}: Props) {
  const [mode, setMode] = useState<'code'|'plain'>('code');
  const [ready, setReady] = useState(false);
  const [warning, setWarning] = useState('');
  const [attempt, setAttempt] = useState(0);
  const surface = useRef<HTMLDivElement>(null);
  const instance = useRef<editor.IStandaloneCodeEditor|null>(null);
  const readyRef = useRef(false);
  const latestContent = useRef(content);
  latestContent.current = content;

  const fallback = useCallback((message: string) => {
    readyRef.current = false;
    instance.current = null;
    setReady(false);
    setMode('plain');
    setWarning(message);
  }, []);

  useEffect(() => {
    if (mode !== 'code' || ready) return;
    const timer = window.setTimeout(() => fallback('Code editor did not load. Plain text is available.'), 8000);
    return () => window.clearTimeout(timer);
  }, [mode, ready, attempt, fallback]);

  useEffect(() => {
    const panel = surface.current;
    if (mode !== 'code' || !ready || !panel) return;
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const width = panel.clientWidth, height = panel.clientHeight;
        if (width > 0 && height > 0) instance.current?.layout({width, height});
      });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(panel);
    measure();
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [mode, ready]);

  const mounted: OnMount = (current) => {
    if (mode !== 'code') return;
    instance.current = current;
    if (current.getValue() !== latestContent.current) current.setValue(latestContent.current);
    readyRef.current = true;
    setReady(true);
    setWarning('');
  };

  const useCode = () => {
    readyRef.current = false;
    instance.current = null;
    setReady(false);
    setWarning('');
    setAttempt(v => v+1);
    setMode('code');
  };

  return <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[#1e1e1e] text-[#d4d4d4]"
    onKeyDownCapture={event => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        event.stopPropagation();
        if (!readOnly) onSave();
      }
    }}>
    <div className="flex shrink-0 flex-wrap items-center gap-1 border-b border-white/10 px-2 py-1 text-xs">
      <Button type="button" size="sm" variant="ghost" className={'h-7 text-xs hover:bg-white/10 hover:text-white '+(mode==='code'?'bg-white/10 text-white':'text-[#ccc]')} onClick={useCode} disabled={mode==='code'}><Code2 className="size-3.5"/>Code editor</Button>
      <Button type="button" size="sm" variant="ghost" className={'h-7 text-xs hover:bg-white/10 hover:text-white '+(mode==='plain'?'bg-white/10 text-white':'text-[#ccc]')} onClick={()=>fallback('')} disabled={mode==='plain'}><FileText className="size-3.5"/>Plain text</Button>
      {mode==='code'&&!ready&&<span className="inline-flex items-center gap-1 text-[#aaa]" role="status"><Loader2 className="size-3 animate-spin"/>Loading code editor…</span>}
      {warning&&<span className="inline-flex items-center gap-1 text-amber-300" role="status"><AlertCircle className="size-3.5"/>{warning}</span>}
      <span className="ml-auto text-[#aaa]">{language} · {content.split(/\r\n|\r|\n/).length.toLocaleString()} lines</span>
    </div>
    <div ref={surface} className="relative min-h-0 min-w-0 flex-1 overflow-hidden">
      {mode==='code'&&<div className="absolute inset-0" style={{visibility:ready?'visible':'hidden'}} aria-hidden={!ready}>
        <EditorBoundary key={attempt} onFailure={()=>fallback('Code editor unavailable. Plain text is available.')}>
          <Editor width="100%" height="100%" language={language} theme="vs-dark" value={content} onMount={mounted}
            onChange={value=>{if(readyRef.current&&typeof value==='string'&&!readOnly)onChange(value);}}
            loading={null}
            options={{readOnly,domReadOnly:readOnly,automaticLayout:true,fontSize:13,fontFamily:"'JetBrains Mono', 'Fira Code', Consolas, monospace",minimap:{enabled:false},lineNumbers:'on',wordWrap:'on',scrollBeyondLastLine:false,renderLineHighlight:'line',bracketPairColorization:{enabled:true},padding:{top:10,bottom:10},ariaLabel:'Bucket file code editor'}}/>
        </EditorBoundary>
      </div>}
      {(mode==='plain'||!ready)&&<textarea aria-label="Bucket file text editor" spellCheck={false} autoCapitalize="off" autoCorrect="off" wrap="off"
        className="absolute inset-0 block h-full w-full resize-none overflow-auto border-0 bg-[#1e1e1e] p-3 font-mono text-[13px] leading-6 text-[#d4d4d4] outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-sky-500"
        value={content} readOnly={readOnly}
        onFocus={()=>{if(mode==='code'&&!ready)fallback('');}}
        onChange={event=>{if(!readOnly)onChange(event.target.value);}}/>}
    </div>
  </div>;
}
