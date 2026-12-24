import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { skipToken } from '@reduxjs/toolkit/query';
import { toast } from 'sonner';
import { ArrowUp, ArrowDownToLine, ChevronRight, FileCode, Folder, FolderPlus, FilePlus, GitBranch, GitCommit, GitPullRequest, History, RefreshCw, Upload, Trash2, Copy, Pencil, X, Loader2, Rocket, Play, ExternalLink, Tag, Monitor, Search, Check, AlertCircle, Maximize2, Minimize2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { attachRepositoryViewport } from './repositoryViewport';
import { formatBytes } from '../../buckets/utils/bucket.utils';
import { getSpaceAppUrl } from '../../spaces/utils/spaceAppUrl';
import { errorMessage, useGetHfRefsQuery, useGetHfFilesQuery, useCreateHfBranchMutation, useDeleteHfBranchMutation, useGetHfRepositoryQuery, useHfLifecycleMutation, type Resource, type HubFile } from '../../shared/hubManagementApi';
import { downloadUrl, uploadRepositoryFile, useLazyHfRepoPreviewQuery, useHfPullRequestsQuery, useHfPullRequestQuery, useHfPullRequestActionMutation, useHfRepoLogsQuery, useHfRepoHistoryQuery, useHfRepoCommitMutation, useHfRepoTagMutation, useLazyHfRepoUploadStatusQuery, type Change, type Preview } from '../../shared/repositoryWorkspaceApi';
import RepositoryCodeEditor, { type Theme } from './RepositoryCodeEditor';

const MAX_FILE=5*1024**3;
const MAX_EDIT=2*1024**2;
type OpenFile={path:string;preview?:Preview;error?:string;loading?:boolean};
type RefChoice={kind:'branch'|'tag'|'commit';name:string;sha?:string};
type DialogMode='file'|'folder'|'branch'|'deleteBranch'|'tag'|'deleteTag'|'copy'|'move'|'delete'|'commit'|'pr'|'ide';
type DraftState={changes:Record<string,Change>;base:string;choice:RefChoice};
const pendingUploads=new Map<string,string>();
const remembered=new Map<string,DraftState>(); // In-memory only; never persist source/secrets in browser storage.
const parent=(path:string)=>path.includes('/')?path.slice(0,path.lastIndexOf('/')):'';
const baseName=(path:string)=>path.split('/').pop()||path;
const join=(a:string,b:string)=>a?a+'/'+b:b;
const validPath=(p:string)=>!!p&&p.length<=4096&&!/[\\\u0000-\u001f\u007f]/.test(p)&&p.split('/').every(s=>!!s&&s!=='.'&&s!=='..'&&s.toLowerCase()!=='.git');
function error(e:unknown){return e instanceof Error?e.message:errorMessage(e);}
function saveDraft(key:string,state:DraftState) {
  if(!Object.keys(state.changes).length){remembered.delete(key);return;}
  remembered.set(key,state);
}
function useTheme():[Theme,(t:Theme)=>void]{
  const [theme,setTheme]=useState<Theme>(()=>{try{const x=localStorage.getItem('hf-repository-editor-theme');return x==='dark'||x==='light'?x:'auto';}catch{return 'auto';}});
  return [theme,t=>{setTheme(t);try{localStorage.setItem('hf-repository-editor-theme',t);}catch{/* optional */}}];
}

export default function RepositoryWorkspace({resource}:{resource:Resource}) {
  const rkey=[resource.kind,resource.accountId,resource.owner,resource.name].join(':');
  return <Workspace key={rkey} resource={resource} rkey={rkey}/>;
}
function Workspace({resource,rkey}:{resource:Resource;rkey:string}) {
  const saved=remembered.get(rkey);
  const panelRef=useRef<HTMLDivElement>(null);
  const viewportRef=useRef<ReturnType<typeof attachRepositoryViewport>|null>(null);
  const [editorFocused,setEditorFocused]=useState(false);
  useLayoutEffect(()=>{
    const panel=panelRef.current;
    if(!panel)return;
    const viewport=attachRepositoryViewport(panel,setEditorFocused);
    viewportRef.current=viewport;
    return ()=>{viewport.dispose();viewportRef.current=null;};
  },[]);
  const refs=useGetHfRefsQuery(resource,{refetchOnMountOrArgChange:true});
  const branches=refs.currentData?.branches??[];
  const tags=refs.currentData?.tags??[];
  const [choice,setChoice]=useState<RefChoice|null>(saved?.choice??null);
  const active=choice??{kind:'branch' as const,name:branches.find(b=>b.name==='main')?.name??branches[0]?.name??'main'};
  const liveHead=active.kind==='branch'?branches.find(b=>b.name===active.name)?.targetCommit:active.kind==='tag'?tags.find(t=>t.name===active.name)?.targetCommit:active.sha??active.name;
  const [drafts,setDrafts]=useState<Record<string,Change>>(saved?.changes??{});
  const [pinned,setPinned]=useState(saved?.base??'');
  const revision=pinned||liveHead||active.name;
  const writable=active.kind==='branch'&&!!liveHead&&!refs.isError;
  const stale=!!pinned&&!!liveHead&&pinned!==liveHead;
  const dirty=Object.keys(drafts).length;
  const tree=useGetHfFilesQuery({...resource,revision},{skip:!liveHead&&!pinned});
  const [folder,setFolder]=useState('');
  const [filter,setFilter]=useState('');
  const [selected,setSelected]=useState('');
  const [tabs,setTabs]=useState<OpenFile[]>([]);
  const [activePath,setActivePath]=useState('');
  const [view,setView]=useState<'files'|'history'|'changes'|'logs'|'prs'>('files');
  const [prPage,setPrPage]=useState(0);
  const [prNumber,setPrNumber]=useState<number|null>(null);
  const [prComment,setPrComment]=useState('');
  const [logType,setLogType]=useState<'build'|'run'>('build');
  const [followLogs,setFollowLogs]=useState(false);
  const [theme,setTheme]=useTheme();
  const [dialog,setDialog]=useState<DialogMode|null>(null);
  const [value,setValue]=useState('');
  const [description,setDescription]=useState('');
  const [busy,setBusy]=useState(false);
  const [transfer,setTransfer]=useState<{label:string;percent:number;jobId?:string}|null>(null);
  const cancel=useRef<(()=>void)|null>(null);
  const mounted=useRef(true);
  const uploadInput=useRef<HTMLInputElement>(null);
  const folderInput=useRef<HTMLInputElement>(null);
  const previewRequest=useRef(0);
  const previousRevision=useRef(revision);
  const [loadPreview]=useLazyHfRepoPreviewQuery();
  const [commit,committing]=useHfRepoCommitMutation();
  const [createBranch]=useCreateHfBranchMutation();
  const [deleteBranch]=useDeleteHfBranchMutation();
  const [tag]=useHfRepoTagMutation();
  const [status]=useLazyHfRepoUploadStatusQuery();
  const history=useHfRepoHistoryQuery(view==='history'?{...resource,revision}:skipToken);
  const prs=useHfPullRequestsQuery(view==='prs'?{...resource,page:prPage}:skipToken,{refetchOnMountOrArgChange:true});
  const pr=useHfPullRequestQuery(view==='prs'&&prNumber!==null?{...resource,number:prNumber}:skipToken,{refetchOnMountOrArgChange:true});
  const [prAction,prActionState]=useHfPullRequestActionMutation();
  const logs=useHfRepoLogsQuery(view==='logs'&&resource.kind==='spaces'?{...resource,type:logType}:skipToken,{pollingInterval:followLogs?8000:0});
  const meta=useGetHfRepositoryQuery(resource,{skip:resource.kind!=='spaces',pollingInterval:resource.kind==='spaces'?12000:0});
  const [lifecycle,lifecycleState]=useHfLifecycleMutation();
  const [ide,setIde]=useState(()=>{try{return localStorage.getItem('hf-repository-ide:'+rkey)||'';}catch{return '';}});
  const [result,setResult]=useState('');
  const operationBusy=busy||!!transfer||committing.isLoading;
  const spaceMeta=meta.currentData as (typeof meta.currentData & {runtime?:{stage?:string};host?:string;sdk?:string})|undefined;
  const appUrl=getSpaceAppUrl(spaceMeta?.host);
  const rows=useMemo(()=>{
    const all=new Map((tree.currentData??[]).map(f=>[f.path,f]));
    for(const d of Object.values(drafts)){
      if(d.action==='delete')all.delete(d.path);
      else {
        if(d.action==='move'&&d.source)all.delete(d.source);
        all.set(d.path,{type:'file',path:d.path,size:d.content===undefined?undefined:new TextEncoder().encode(d.content).length});
        let p=parent(d.path);while(p){if(!all.has(p))all.set(p,{type:'directory',path:p});p=parent(p);}
      }
    }
    const q=filter.trim().toLowerCase();
    return [...all.values()].filter(f=>q?f.path.toLowerCase().includes(q):parent(f.path)===folder)
      .sort((a,b)=>Number(a.type==='file')-Number(b.type==='file')||a.path.localeCompare(b.path));
  },[tree.currentData,drafts,filter,folder]);
  const opened=tabs.find(t=>t.path===activePath);
  const currentDraft=drafts[activePath];
  const content=currentDraft?.action==='put'?currentDraft.content??'':opened?.preview?.content??'';

  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;cancel.current?.();};},[]);
  useEffect(()=>{saveDraft(rkey,{changes:drafts,base:pinned,choice:active});},[rkey,drafts,pinned,active.kind,active.name,active.sha]);
  useEffect(()=>{
    if(!dirty&&!transfer)return;
    const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue='';};
    window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn);
  },[dirty,transfer]);
  useEffect(()=>{
    if(previousRevision.current!==revision){previousRevision.current=revision;resetEditor();}
  },[revision]);
  // Reattach to a publishing job if the user returned to the workspace after changing tabs.
  useEffect(()=>{
    const jobId=pendingUploads.get(rkey);if(!jobId)return;
    let stopped=false;setBusy(true);
    async function resume(){
      try{
        while(!stopped&&jobId){
          const job=await status({...resource,jobId},false).unwrap();
          if(stopped)return;
          setTransfer({label:job.message,percent:100,jobId});
          if(job.state==='succeeded'||job.state==='failed'){
            pendingUploads.delete(rkey);
            if(job.state==='failed')toast.error(job.message);else toast.success(job.message);
            void refs.refetch();break;
          }
          await new Promise(resolve=>setTimeout(resolve,2000));
        }
      }catch(e){if(!stopped)toast.error(error(e));}
      finally{if(!stopped){setTransfer(null);setBusy(false);}}
    }
    void resume();return()=>{stopped=true;};
  // A workspace is keyed by repository identity; do not restart the polling loop on each query update.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[rkey]);
  function stage(change:Change) {
    if(!writable||stale||operationBusy||previousRevision.current!==revision)return;
    setPinned(p=>p||liveHead||'');
    setDrafts(d=>({...d,[change.path]:change}));
  }
  function resetEditor(){previewRequest.current++;setTabs([]);setActivePath('');setSelected('');}
  function changeRef(next:RefChoice) {
    if(operationBusy)return;
    if(dirty&&!window.confirm('Discard the '+dirty+' pending changes and switch revision?'))return;
    setDrafts({});setPinned('');setChoice(next);setFolder('');setFilter('');resetEditor();setResult('');
  }
  function closeTab(p:string) {
    const next=tabs.filter(t=>t.path!==p);setTabs(next);
    if(activePath===p)setActivePath(next[next.length-1]?.path??'');
  }
  async function openFile(f:HubFile) {
    setSelected(f.path);
    if(f.type!=='file'){setFolder(f.path);setFilter('');return;}
    const existing=tabs.find(t=>t.path===f.path);
    if(existing){setActivePath(f.path);return;}
    if(tabs.length>=8){toast.info('Close an editor tab first (maximum 8 open files).');return;}
    const d=drafts[f.path];
    setActivePath(f.path);
    if(d?.action==='put'&&!(tree.currentData??[]).some(x=>x.path===f.path)){
      setTabs(t=>[...t,{path:f.path,preview:{type:'text',content:'',size:0}}]);return;
    }
    const request=previewRequest.current;
    const source=d?.source??f.path;
    setTabs(t=>[...t,{path:f.path,loading:true}]);
    try {
      const data=await loadPreview({...resource,revision,path:source},false).unwrap();
      if(request===previewRequest.current&&mounted.current)setTabs(t=>t.map(x=>x.path===f.path?{path:f.path,preview:data}:x));
    }catch(e){if(request===previewRequest.current&&mounted.current)setTabs(t=>t.map(x=>x.path===f.path?{path:f.path,error:error(e)}:x));}
  }
  const download=(path:string)=>{const a=document.createElement('a');a.href=downloadUrl({...resource,revision},path);a.download=baseName(path);document.body.appendChild(a);a.click();a.remove();};
  function refresh() {
    if(operationBusy)return;
    if(!dirty){setPinned('');resetEditor();}
    void refs.refetch();void tree.refetch();if(view==='history')void history.refetch();if(resource.kind==='spaces')void meta.refetch();
  }
  const startDialog=(mode:DialogMode,initial='')=>{setValue(initial);setDescription('');setDialog(mode);};
  const selectedFile=(tree.currentData??[]).find(x=>x.path===selected&&x.type==='file');
  const currentIsText=opened?.preview?.type==='text'||currentDraft?.action==='put';
  const canWrite=writable&&!stale&&!operationBusy&&previousRevision.current===revision;

  async function finishCommit(pullRequest:boolean) {
    if(!canWrite||!dirty||!value.trim()||!pinned)return;
    const changes=Object.values(drafts);
    if(changes.length>100){toast.error('Commit at most 100 operations at a time.');return;}
    const total=changes.reduce((n,c)=>n+new TextEncoder().encode(c.content??'').length,0);
    if(total>8*1024**2||changes.some(c=>new TextEncoder().encode(c.content??'').length>MAX_EDIT)){toast.error('Text changes exceed the editor commit limit.');return;}
    setBusy(true);
    try{
      const response=await commit({...resource,revision:active.name,parentCommit:pinned,message:value.trim(),description,changes,pullRequest}).unwrap();
      setDrafts({});setPinned('');remembered.delete(rkey);resetEditor();setDialog(null);
      setResult(pullRequest?'Pull request created'+(response.pullRequestUrl?' — '+response.pullRequestUrl:''):'Commit created'+(response.commitOid?' · '+response.commitOid.slice(0,10):''));
      toast.success(pullRequest?'Pull request created':'Changes committed');
      if(pullRequest){setView('prs');setPrNumber(null);}
      await refs.refetch();if(resource.kind==='spaces')void meta.refetch();if(view==='history')void history.refetch();
    }catch(e){toast.error(error(e));}finally{setBusy(false);}
  }

  async function confirmDialog() {
    if(!dialog||operationBusy)return;
    if(dialog==='commit'||dialog==='pr'){await finishCommit(dialog==='pr');return;}
    const mode=dialog;
    if(mode==='ide'){
      if(value.trim()){
        try{const u=new URL(value.trim());if(!['https:','http:'].includes(u.protocol)||u.username||u.password)throw Error();if(u.protocol==='http:'&&!['localhost','127.0.0.1'].includes(u.hostname))throw Error();setIde(u.href);localStorage.setItem('hf-repository-ide:'+rkey,u.href);}
        catch{toast.error('Enter a valid HTTPS IDE URL (HTTP is allowed only for localhost).');return;}
      }else{setIde('');try{localStorage.removeItem('hf-repository-ide:'+rkey);}catch{/* optional */}}
      setDialog(null);return;
    }
    if(mode==='file'||mode==='folder'||mode==='copy'||mode==='move'){
      const p=mode==='folder'?join(value.trim(),'.gitkeep'):value.trim();
      if(!canWrite||!validPath(p)){toast.error('Enter a valid repository path.');return;}
      if((tree.currentData??[]).some(f=>f.path===p)||drafts[p]){toast.error('That destination already exists.');return;}
      if(mode==='copy'||mode==='move'){if(!selectedFile||drafts[selectedFile.path])return;stage({action:mode,path:p,source:selectedFile.path});if(mode==='move')closeTab(selectedFile.path);}
      else {stage({action:'put',path:p,content:''});if(mode==='file'){setTabs(t=>[...t,{path:p,preview:{type:'text',content:'',size:0}}]);setActivePath(p);}}
      setDialog(null);return;
    }
    if(mode==='delete'){
      if(!canWrite||!selected||value!==selected)return;
      const target=(tree.currentData??[]).find(f=>f.path===selected);
      if(!target&&drafts[selected]?.action==='put'){setDrafts(d=>{const n={...d};delete n[selected];if(!Object.keys(n).length)setPinned('');return n;});}
      else if(target?.type==='file')stage({action:'delete',path:selected});
      closeTab(selected);setDialog(null);return;
    }
    if(dirty){toast.error('Commit or discard pending changes first.');return;}
    setBusy(true);
    try{
      if(mode==='branch'){await createBranch({...resource,branch:value.trim(),startingPoint:revision}).unwrap();setChoice({kind:'branch',name:value.trim()});resetEditor();}
      if(mode==='deleteBranch'){if(value!==active.name||active.kind!=='branch'||['main','master'].includes(active.name))return;await deleteBranch({...resource,branch:active.name}).unwrap();setChoice(null);resetEditor();}
      if(mode==='tag')await tag({...resource,revision,tag:value.trim(),remove:false}).unwrap();
      if(mode==='deleteTag'){if(active.kind!=='tag'||value!==active.name)return;await tag({...resource,revision,tag:active.name,remove:true}).unwrap();setChoice(null);resetEditor();}
      await refs.refetch();toast.success('Revision updated');setDialog(null);
    }catch(e){toast.error(error(e));}finally{setBusy(false);}
  }

  async function uploadFiles(files:File[]) {
    if(!canWrite||dirty||!liveHead||!files.length)return;
    if(files.some(f=>f.size>MAX_FILE)){toast.error('Each file must be at most 5 GiB.');return;}
    if(files.length>100){toast.error('Upload up to 100 files per batch.');return;}
    const paths=files.map(f=>join(folder,f.webkitRelativePath||f.name));
    if(paths.some(p=>!validPath(p))||new Set(paths).size!==paths.length){toast.error('Invalid or duplicated upload paths.');return;}
    if(!window.confirm('Commit '+files.length+' file(s) to '+active.name+'? Existing paths will be replaced. '+(resource.kind==='spaces'&&active.name==='main'?'Each upload may trigger a Space build.':'')))return;
    let head=liveHead;
    setBusy(true);
    try{
      for(let i=0;i<files.length;i++){
        if(!mounted.current)break;
        const f=files[i],p=paths[i];
        setTransfer({label:(i+1)+'/'+files.length+' · '+p,percent:0});
        const running=uploadRepositoryFile({...resource,revision:active.name},p,head,'Upload '+p.slice(0,180),f,
          percent=>{if(mounted.current)setTransfer({label:(i+1)+'/'+files.length+' · '+p,percent});});
        cancel.current=running.cancel;
        let job=await running.promise;
        pendingUploads.set(rkey,job.id);
        cancel.current=null;
        while(job.state==='uploading'||job.state==='committing'){
          if(!mounted.current)return;
          setTransfer({label:job.message+' · '+p,percent:100,jobId:job.id});
          await new Promise(resolve=>setTimeout(resolve,2000));
          if(!mounted.current)return;
          job=await status({...resource,jobId:job.id},false).unwrap();
        }
        pendingUploads.delete(rkey);
        if(job.state!=='succeeded')throw new Error(job.message);
        const fresh=await refs.refetch().unwrap();
        const newHead=fresh.branches?.find(b=>b.name===active.name)?.targetCommit;
        if(!newHead)throw new Error('Upload committed, but branch refresh failed. Reopen the workspace.');
        head=newHead;
        if(job.result?.commitOid&&head!==job.result.commitOid)throw new Error('Upload committed, but another change appeared on the branch. Remaining uploads stopped.');
        resetEditor();
      }
      if(mounted.current){toast.success('Upload complete');if(resource.kind==='spaces')void meta.refetch();}
    }catch(e){if(mounted.current)toast.error(error(e));}finally{cancel.current=null;if(mounted.current){setTransfer(null);setBusy(false);void refs.refetch();}}
  }

  async function runLifecycle(action:'restart'|'rebuild') {
    if(dirty||operationBusy)return;
    if(!window.confirm(action==='rebuild'?'Factory rebuild the Space? This clears its build cache.':'Restart the Space?'))return;
    try{await lifecycle({...resource,action}).unwrap();toast.success('Deployment requested');void meta.refetch();}
    catch(e){toast.error(error(e));}
  }

  async function updatePr(action:'merge'|'open'|'closed'|'comment'){
    if(prNumber===null||!pr.currentData||prActionState.isLoading||dirty||operationBusy)return;
    if(action==='merge'&&!window.confirm('Merge pull request #'+prNumber+' into '+(pr.currentData.changes?.base??'its target branch')+'? This may deploy the Space.'))return;
    if(action==='closed'&&!window.confirm('Close this pull request?'))return;
    try{await prAction({...resource,number:prNumber,action,comment:prComment.trim()||undefined}).unwrap();setPrComment('');toast.success('Pull request updated');void pr.refetch();void prs.refetch();void refs.refetch();if(resource.kind==='spaces')void meta.refetch();}
    catch(e){toast.error(error(e));}
  }

  const dialogTitles:Record<DialogMode,string>={file:'New file',folder:'New folder',branch:'Create branch',deleteBranch:'Delete branch',tag:'Create tag',deleteTag:'Delete tag',copy:'Copy file',move:'Rename / move file',delete:'Stage file deletion',commit:resource.kind==='spaces'&&active.name==='main'?'Commit & deploy':'Commit changes',pr:'Create pull request',ide:'Configure web IDE'};
  return <div ref={panelRef} className="flex h-[min(72dvh,760px)] min-h-0 min-w-0 flex-col overflow-hidden rounded-lg border bg-background">
    <div className="flex shrink-0 items-center gap-1.5 overflow-x-auto border-b px-2 py-2">
      <Button size="icon" variant="outline" className="size-8 shrink-0"
        title={editorFocused?'Show resource details':'Focus editor'}
        aria-label={editorFocused?'Show resource details':'Focus editor'}
        onClick={()=>editorFocused?viewportRef.current?.showDetails():viewportRef.current?.focus()}>
        {editorFocused?<Minimize2 className="size-4"/>:<Maximize2 className="size-4"/>}
      </Button>
      <GitBranch className="size-4 shrink-0 text-primary"/>
      <select aria-label="Repository revision" className="h-8 max-w-52 shrink-0 rounded-md border bg-background px-2 text-xs" disabled={operationBusy||refs.isLoading}
        value={active.kind+':'+active.name} onChange={e=>{const [kind,...rest]=e.target.value.split(':');changeRef({kind:kind as RefChoice['kind'],name:rest.join(':')});}}>
        {branches.map(b=><option key={'branch:'+b.name} value={'branch:'+b.name}>Branch · {b.name}</option>)}
        {tags.map(t=><option key={'tag:'+t.name} value={'tag:'+t.name}>Tag · {t.name}</option>)}
        {active.kind==='commit'&&<option value={'commit:'+active.name}>Commit · {active.name.slice(0,10)}</option>}
        {!branches.some(b=>b.name===active.name)&&active.kind==='branch'&&<option value={'branch:'+active.name}>{active.name}</option>}
      </select>
      <span title={revision} className="shrink-0 font-mono text-xs text-muted-foreground">{revision.slice(0,8)}</span>
      <Button size="icon" variant="ghost" className="size-8 shrink-0" title="Refresh repository" aria-label="Refresh repository" disabled={operationBusy} onClick={refresh}><RefreshCw className={'size-4 '+(refs.isFetching||tree.isFetching?'animate-spin':'')}/></Button>
      <span className="mx-1 h-6 shrink-0 border-l"/>
      <Button variant={view==='files'?'secondary':'ghost'} size="sm" className="shrink-0" onClick={()=>setView('files')}><Folder className="size-4"/> Files</Button>
      <Button variant={view==='history'?'secondary':'ghost'} size="sm" className="shrink-0" onClick={()=>setView('history')}><History className="size-4"/> History</Button>
      <Button variant={view==='changes'?'secondary':'ghost'} size="sm" className="shrink-0" onClick={()=>setView('changes')}><GitCommit className="size-4"/> Changes {dirty>0&&<span className="rounded bg-primary/15 px-1.5">{dirty}</span>}</Button>
      <Button variant={view==='prs'?'secondary':'ghost'} size="sm" className="shrink-0" onClick={()=>setView('prs')}><GitPullRequest className="size-4"/> PRs</Button>
      {resource.kind==='spaces'&&<Button variant={view==='logs'?'secondary':'ghost'} size="sm" className="shrink-0" onClick={()=>setView('logs')}><Monitor className="size-4"/> Logs</Button>}
      <div className="ml-auto flex shrink-0 items-center gap-1.5">
        <select aria-label="Editor theme" className="h-8 rounded border bg-background px-1 text-xs" value={theme} onChange={e=>setTheme(e.target.value as Theme)}><option value="auto">System</option><option value="dark">Dark</option><option value="light">Light</option></select>
        <Button variant="outline" size="sm" onClick={()=>ide?window.open(ide,'_blank','noopener,noreferrer'):startDialog('ide',ide)}><Monitor className="size-4"/> Web IDE</Button>
        <Button variant="ghost" size="icon" className="size-8" title="Configure Web IDE" onClick={()=>startDialog('ide',ide)} aria-label="Configure Web IDE"><Pencil className="size-3.5"/></Button>
        <Button size="sm" disabled={!canWrite||!dirty} onClick={()=>startDialog('commit')}><Rocket className="size-4"/>{resource.kind==='spaces'&&active.name==='main'?'Commit & deploy':'Commit'} {dirty? '('+dirty+')':''}</Button>
      </div>
    </div>
    {resource.kind==='spaces'&&<div className="flex shrink-0 items-center gap-2 overflow-x-auto border-b px-2 py-1.5 text-xs">
      <span className="flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-1"><span className={'size-2 rounded-full '+(spaceMeta?.runtime?.stage==='RUNNING'?'bg-emerald-500':'bg-amber-500')}/>{spaceMeta?.runtime?.stage??spaceMeta?.sdk??'Runtime status unavailable'}</span>
      <span className="shrink-0 text-muted-foreground">{active.kind==='branch'&&active.name==='main'?'Main commits trigger a Space build':'This revision is not directly deployed'}</span>
      <div className="ml-auto flex shrink-0 gap-1">
        {appUrl&&<Button size="sm" variant="ghost" className="h-7" asChild><a href={appUrl} target="_blank" rel="noreferrer"><ExternalLink className="size-3.5"/> App</a></Button>}
        <Button size="sm" variant="outline" className="h-7" disabled={dirty>0||operationBusy||lifecycleState.isLoading||spaceMeta?.sdk==='static'} onClick={()=>void runLifecycle('restart')}><Play className="size-3.5"/> Restart</Button>
        <Button size="sm" variant="outline" className="h-7" disabled={dirty>0||operationBusy||lifecycleState.isLoading||spaceMeta?.sdk==='static'} onClick={()=>void runLifecycle('rebuild')}><RefreshCw className="size-3.5"/> Rebuild</Button>
      </div>
    </div>}
    <div className="flex shrink-0 items-center gap-1 overflow-x-auto border-b p-1.5">
      <Button size="sm" variant="ghost" disabled={!canWrite} onClick={()=>startDialog('file',folder?folder+'/':'')}><FilePlus className="size-4"/> File</Button>
      <Button size="sm" variant="ghost" disabled={!canWrite} onClick={()=>startDialog('folder',folder?folder+'/':'')}><FolderPlus className="size-4"/> Folder</Button>
      <Button size="sm" variant="ghost" disabled={!canWrite||!!dirty} onClick={()=>uploadInput.current?.click()}><Upload className="size-4"/> Upload</Button>
      <Button size="sm" variant="ghost" disabled={!canWrite||!!dirty} onClick={()=>folderInput.current?.click()}><Upload className="size-4"/> Folder upload</Button>
      <span className="mx-1 h-6 shrink-0 border-l"/>
      <Button size="sm" variant="ghost" disabled={!revision||operationBusy||!!dirty||refs.isError} onClick={()=>startDialog('branch')}><GitBranch className="size-4"/> New branch</Button>
      <Button size="sm" variant="ghost" disabled={!revision||operationBusy||!!dirty||refs.isError} onClick={()=>startDialog('tag')}><Tag className="size-4"/> Tag</Button>
      <Button size="sm" variant="ghost" disabled={operationBusy||!!dirty||active.kind==='commit'||(active.kind==='branch'&&(!writable||['main','master'].includes(active.name)))} onClick={()=>startDialog(active.kind==='tag'?'deleteTag':'deleteBranch')}><Trash2 className="size-4"/> Delete ref</Button>
      <Button size="sm" variant="ghost" disabled={!canWrite||!dirty} onClick={()=>startDialog('pr')}><GitPullRequest className="size-4"/> PR</Button>
      <input ref={uploadInput} type="file" multiple hidden onChange={e=>{const f=Array.from(e.target.files??[]);e.target.value='';void uploadFiles(f);}}/>
      <input ref={node=>{folderInput.current=node;node?.setAttribute('webkitdirectory','');}} type="file" multiple hidden onChange={e=>{const f=Array.from(e.target.files??[]);e.target.value='';void uploadFiles(f);}}/>
    </div>
    {(refs.isError||stale||transfer||result)&&<div role="status" className="flex shrink-0 items-center gap-2 border-b bg-muted/40 px-2 py-1.5 text-xs">
      {refs.isError?<span className="text-destructive">Cannot load repository refs. Editing disabled.</span>:stale?<span className="text-amber-600 dark:text-amber-400"><AlertCircle className="mr-1 inline size-3.5"/> Branch changed. Review or discard your drafts before proceeding.</span>:transfer?<><Loader2 className="size-4 animate-spin"/><span className="min-w-0 truncate">{transfer.label}</span><progress className="ml-auto w-28" value={transfer.percent} max={100}/><span>{transfer.percent}%</span>{!transfer.jobId&&<Button size="sm" variant="outline" onClick={()=>cancel.current?.()}>Cancel</Button>}</>:<><Check className="size-4 text-emerald-500"/><span className="truncate">{result}</span></>}
    </div>}
    {view==='files'?<div className="flex min-h-0 flex-1 overflow-hidden">
      <aside className="flex w-[min(32%,330px)] min-w-[180px] shrink-0 flex-col overflow-hidden border-r bg-muted/15">
        <div className="flex shrink-0 items-center gap-1 border-b p-2"><Search className="size-4 text-muted-foreground"/><Input placeholder="Find path…" className="h-7 text-xs" value={filter} onChange={e=>setFilter(e.target.value)}/></div>
        <div className="flex shrink-0 items-center gap-1 overflow-x-auto border-b px-1 py-1 text-xs">
          <Button size="icon" variant="ghost" className="size-7 shrink-0" disabled={!folder} onClick={()=>setFolder(parent(folder))} aria-label="Parent folder"><ArrowUp className="size-3.5"/></Button>
          <button className="shrink-0 hover:underline" onClick={()=>{setFolder('');setFilter('');}}>root</button>
          {folder.split('/').filter(Boolean).map((part,i,all)=><span key={i} className="flex shrink-0 items-center gap-1"><ChevronRight className="size-3"/><button className="hover:underline" onClick={()=>{setFolder(all.slice(0,i+1).join('/'));setFilter('');}}>{part}</button></span>)}
        </div>
        <div className="min-h-0 flex-1 overflow-auto overscroll-contain">
          {tree.isLoading&&<p className="p-3 text-xs text-muted-foreground">Loading files…</p>}
          {tree.isError&&<p className="p-3 text-xs text-destructive">Unable to load file tree.</p>}
          {!tree.isLoading&&!rows.length&&<p className="p-3 text-xs text-muted-foreground">No matching files.</p>}
          {rows.map(f=><button key={f.path} title={f.path} onClick={()=>void openFile(f)} className={'flex h-8 w-full items-center gap-2 px-2 text-left text-xs hover:bg-accent '+(selected===f.path?'bg-accent':'')}>
            {f.type==='file'?<FileCode className="size-4 shrink-0 text-sky-500"/>:<Folder className="size-4 shrink-0 text-amber-500"/>}
            <span className="min-w-0 flex-1 truncate">{filter?f.path:baseName(f.path)}</span>
            {drafts[f.path]?<span className="shrink-0 text-amber-500">M</span>:f.type==='file'&&f.size!==undefined?<span className="shrink-0 text-[10px] text-muted-foreground">{formatBytes(f.size)}</span>:null}
          </button>)}
        </div>
        <div className="flex shrink-0 items-center gap-1 border-t p-1">
          <Button size="icon" variant="ghost" className="size-7" title="Download original" disabled={!selectedFile} onClick={()=>download(selected)}><ArrowDownToLine className="size-4"/></Button>
          <Button size="icon" variant="ghost" className="size-7" title="Copy file" disabled={!canWrite||!selectedFile||!!drafts[selected]} onClick={()=>startDialog('copy',selected)}><Copy className="size-4"/></Button>
          <Button size="icon" variant="ghost" className="size-7" title="Rename / move" disabled={!canWrite||!selectedFile||!!drafts[selected]} onClick={()=>startDialog('move',selected)}><Pencil className="size-4"/></Button>
          <Button size="icon" variant="ghost" className="size-7 text-destructive" title="Stage deletion" disabled={!canWrite||(!selectedFile&&drafts[selected]?.action!=='put')} onClick={()=>startDialog('delete')}><Trash2 className="size-4"/></Button>
        </div>
      </aside>
      <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <div className="flex h-9 shrink-0 items-stretch overflow-x-auto border-b">
          {tabs.map(t=><div key={t.path} className={'flex shrink-0 items-center gap-1 border-r px-2 text-xs '+(activePath===t.path?'border-b-2 border-b-primary bg-muted/30':'')}>
            <button title={t.path} onClick={()=>setActivePath(t.path)} className="max-w-44 truncate">{drafts[t.path]?'● ':''}{baseName(t.path)}</button><button aria-label={'Close '+t.path} className="rounded p-1 hover:bg-accent" onClick={()=>closeTab(t.path)}><X className="size-3"/></button></div>)}
        </div>
        {activePath&&<div className="shrink-0 truncate border-b px-3 py-1 text-[11px] text-muted-foreground" title={activePath}>{activePath}</div>}
        {currentIsText?<div className="min-h-0 flex-1"><RepositoryCodeEditor key={revision+':'+activePath} path={activePath} content={content} original={opened?.preview?.content??''} theme={theme}
          readOnly={!canWrite||!!(currentDraft&&currentDraft.action!=='put')} onChange={v=>{if(new TextEncoder().encode(v).length<=MAX_EDIT)stage({action:'put',path:activePath,content:v});else toast.error('Editor limit: 2 MiB');}} onSave={()=>{if(!currentDraft&&opened?.preview?.type==='text')stage({action:'put',path:activePath,content});toast.success('Ready to commit');}}/></div>
          :opened?.loading?<div className="grid flex-1 place-items-center"><Loader2 className="size-5 animate-spin"/></div>
          :opened?.preview?.type.startsWith('image/')?<div className="grid min-h-0 flex-1 place-items-center overflow-auto overscroll-contain bg-muted/20 p-4"><img className="max-h-full max-w-full object-contain" alt={activePath} src={'data:'+opened.preview.type+';base64,'+opened.preview.content}/></div>
          :<div className="grid min-h-0 flex-1 place-items-center p-5 text-center text-sm text-muted-foreground"><div><FileCode className="mx-auto mb-3 size-8 opacity-50"/><p>{opened?.error??(opened?'Binary file — download to inspect.':'Choose a file to start coding.')}</p>{opened&&<Button className="mt-3" variant="outline" size="sm" onClick={()=>download(currentDraft?.source??activePath)}><ArrowDownToLine className="size-4"/> Download original</Button>}</div></div>}
      </main>
    </div>:view==='history'?<div className="min-h-0 flex-1 overflow-auto overscroll-contain">
      {history.isLoading&&<p className="p-4 text-sm">Loading commit history…</p>}
      {history.isError&&<p className="p-4 text-sm text-destructive">Unable to load history.</p>}
      {(history.currentData??[]).map(c=><div key={c.id} className="flex items-center gap-3 border-b p-3 text-sm"><GitCommit className="size-4 shrink-0 text-primary"/><div className="min-w-0 flex-1"><p className="truncate font-medium">{c.title||'Commit'}</p><p className="truncate text-xs text-muted-foreground">{c.authors?.map(a=>a.user).filter(Boolean).join(', ')} · {c.date?new Date(c.date).toLocaleString():''}</p>{c.message&&<p className="whitespace-pre-wrap break-words text-xs text-muted-foreground">{c.message}</p>}</div><code className="text-xs">{c.id.slice(0,8)}</code><Button size="sm" variant="outline" disabled={operationBusy} onClick={()=>{changeRef({kind:'commit',name:c.id,sha:c.id});setView('files');}}>Browse</Button></div>)}
    </div>:view==='prs'?<div className="flex min-h-0 flex-1 overflow-hidden">
      <aside className="flex w-[min(38%,360px)] min-w-44 flex-col overflow-hidden border-r">
        <div className="flex shrink-0 items-center justify-between border-b p-2 text-xs"><span>Pull requests</span><Button variant="ghost" size="sm" onClick={()=>void prs.refetch()} disabled={prs.isFetching}><RefreshCw className="size-3.5"/></Button></div>
        <div className="min-h-0 flex-1 overflow-auto overscroll-contain">
          {prs.isError&&<p className="p-3 text-xs text-destructive">Unable to load pull requests.</p>}
          {!prs.isFetching&&!prs.currentData?.discussions?.length&&<p className="p-3 text-xs text-muted-foreground">No pull requests.</p>}
          {prs.currentData?.discussions?.map(p=><button className={'block w-full border-b p-2 text-left hover:bg-accent '+(prNumber===p.num?'bg-accent':'')} key={p.num} onClick={()=>{setPrNumber(p.num);setPrComment('');}}><p className="truncate text-sm">#{p.num} {p.title}</p><p className="text-xs text-muted-foreground">{p.status} · {p.author?.name??'Unknown'}</p></button>)}
        </div>
        <div className="flex shrink-0 justify-between border-t p-2 text-xs"><Button size="sm" variant="ghost" disabled={prPage===0} onClick={()=>setPrPage(p=>Math.max(0,p-1))}>Previous</Button><Button size="sm" variant="ghost" disabled={!prs.currentData||(prs.currentData.start+prs.currentData.discussions.length)>=prs.currentData.count} onClick={()=>setPrPage(p=>p+1)}>Next</Button></div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {pr.currentData?<><div className="shrink-0 border-b p-2 text-sm"><p className="font-medium">#{pr.currentData.num} {pr.currentData.title}</p><p className="text-xs text-muted-foreground">{pr.currentData.status} · Target: {pr.currentData.changes?.base??'Unknown'}</p>{!!pr.currentData.filesWithConflicts?.length&&<p className="text-destructive text-xs">Conflicting files: {pr.currentData.filesWithConflicts.join(', ')}</p>}</div>
          <div className="min-h-0 flex-1 overflow-auto overscroll-contain bg-muted/20 p-2 font-mono text-xs">{typeof pr.currentData.diff==='string'?pr.currentData.diff.split('\n').map((line,i)=><div key={i} className={'whitespace-pre-wrap break-all '+(line.startsWith('+')?'text-emerald-600 dark:text-emerald-400':line.startsWith('-')?'text-red-600 dark:text-red-400':'')}>{line||' '}</div>):<p className="text-muted-foreground">No inline diff was returned by the provider.</p>}</div>
          <div className="shrink-0 border-t p-2"><Input aria-label="Pull request comment" placeholder="Optional comment" value={prComment} onChange={e=>setPrComment(e.target.value)} maxLength={10000}/><div className="mt-2 flex flex-wrap gap-2"><Button size="sm" variant="outline" disabled={prActionState.isLoading||operationBusy||!!dirty||!prComment.trim()} onClick={()=>void updatePr('comment')}>Comment</Button><Button size="sm" variant="outline" disabled={prActionState.isLoading||operationBusy||!!dirty||pr.currentData.status==='merged'} onClick={()=>void updatePr(pr.currentData?.status==='open'?'closed':'open')}>{pr.currentData.status==='open'?'Close':'Open'}</Button><Button size="sm" disabled={prActionState.isLoading||operationBusy||!!dirty||pr.currentData.status!=='open'||!!pr.currentData.filesWithConflicts?.length||typeof pr.currentData.diff!=='string'} onClick={()=>void updatePr('merge')}><GitPullRequest className="size-4"/> Merge</Button></div></div></>:<p className="p-4 text-sm text-muted-foreground">{pr.isFetching?'Loading pull request…':pr.isError?'Unable to retrieve pull request.':'Select a pull request to review its diff.'}</p>}
      </div>
    </div>:view==='logs'?<div className="flex min-h-0 flex-1 flex-col bg-[#141923] text-slate-200">
      <div className="flex shrink-0 items-center gap-2 border-b border-white/10 p-2 text-xs">
        <select aria-label="Log type" value={logType} onChange={e=>setLogType(e.target.value as 'build'|'run')} className="rounded border border-white/20 bg-[#1b2432] p-1"><option value="build">Build logs</option><option value="run">Runtime logs</option></select>
        <Button variant="outline" size="sm" className="h-7" disabled={logs.isFetching} onClick={()=>void logs.refetch()}><RefreshCw className="size-3.5"/> Refresh</Button>
        <label className="flex items-center gap-1"><input type="checkbox" checked={followLogs} onChange={e=>setFollowLogs(e.target.checked)}/> Auto refresh</label>
        {logs.isFetching&&<Loader2 className="size-3.5 animate-spin"/>}
      </div>
      <div className="min-h-0 flex-1 overflow-auto overscroll-contain p-3 font-mono text-xs leading-5">
        {logs.isError?<p className="text-red-400">Logs unavailable. Check Space status and token permissions.</p>:!logs.currentData?.text?<p className="text-slate-400">{logs.isFetching?'Loading log snapshot…':'No logs returned.'}</p>:logs.currentData.text.split(/\r?\n/).map((line,i)=><div key={i} className={'whitespace-pre-wrap break-all '+(/error|exception|failed/i.test(line)?'text-red-400':/warn/i.test(line)?'text-amber-300':/success|running|complete/i.test(line)?'text-emerald-400':'text-slate-200')}>{line}</div>)}
      </div>
    </div>:<div className="min-h-0 flex-1 overflow-auto overscroll-contain">
      {!dirty?<p className="p-5 text-sm text-muted-foreground">No pending changes.</p>:<><div className="flex items-center justify-between border-b p-2 text-xs"><span>{dirty} changes ready for commit</span><Button variant="outline" size="sm" disabled={operationBusy} onClick={()=>{if(window.confirm('Discard all changes?')){setDrafts({});setPinned('');resetEditor();}}}>Discard all</Button></div>
      {Object.values(drafts).map(d=><div key={d.path} className="flex items-center gap-2 border-b px-3 py-2 text-xs"><span className="w-14 shrink-0 rounded bg-muted px-1 text-center uppercase">{d.action}</span><span className="min-w-0 flex-1 truncate font-mono" title={d.path}>{d.source?d.source+' → ':''}{d.path}</span>{d.action!=='delete'&&<Button size="sm" variant="ghost" onClick={()=>{setView('files');void openFile({path:d.path,type:'file'});}}>Open</Button>}<Button variant="ghost" size="sm" disabled={operationBusy} onClick={()=>{setDrafts(x=>{const n={...x};delete n[d.path];if(!Object.keys(n).length)setPinned('');return n;});closeTab(d.path);}}>Discard</Button></div>)}</>}
    </div>}
    <div className="flex shrink-0 items-center justify-between border-t bg-muted/25 px-2 py-1 text-[11px] text-muted-foreground"><span>{active.kind} · {active.name} · {canWrite?'Writable':'Read only / busy'}</span><span>{dirty} pending · 5 GiB/file · 2 MiB editor</span></div>
    <Dialog open={dialog!==null} onOpenChange={v=>{if(!v&&!operationBusy)setDialog(null);}}>
      <DialogContent><DialogHeader><DialogTitle>{dialog?dialogTitles[dialog]:''}</DialogTitle>
        <DialogDescription>{dialog==='commit'?'Commit the staged changes together. Space main commits initiate deployment.':dialog==='pr'?'Create a Hub pull request instead of committing directly to this branch.':dialog==='delete'||dialog==='deleteBranch'||dialog==='deleteTag'?'Type the exact path or revision name to confirm.':dialog==='folder'?'Git tracks files rather than empty folders. A .gitkeep file will be staged.':dialog==='ide'?'Enter your hosted code-server or VS Code web IDE URL. It opens separately with its own authentication.':'Enter a repository-relative path or ref name.'}</DialogDescription></DialogHeader>
        <Input autoFocus value={value} disabled={operationBusy} maxLength={dialog==='commit'||dialog==='pr'?200:4096} placeholder={dialog==='commit'||dialog==='pr'?'Commit message':dialog==='ide'?'https://your-ide.example.com':dialog==='delete'?selected:dialog==='deleteBranch'||dialog==='deleteTag'?active.name:'Name or path'} onChange={e=>setValue(e.target.value)}/>
        {(dialog==='commit'||dialog==='pr')&&<textarea className="min-h-24 rounded border bg-background p-2 text-sm" placeholder="Optional description" value={description} maxLength={10000} onChange={e=>setDescription(e.target.value)}/>}
        <DialogFooter><Button variant="outline" disabled={operationBusy} onClick={()=>setDialog(null)}>Cancel</Button><Button disabled={operationBusy||(!value.trim()&&dialog!=='ide')||((dialog==='delete'||dialog==='deleteTag'||dialog==='deleteBranch')&&value!==(dialog==='delete'?selected:active.name))} onClick={()=>void confirmDialog()}>{busy&&<Loader2 className="size-4 animate-spin"/>} Confirm</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  </div>;
}
