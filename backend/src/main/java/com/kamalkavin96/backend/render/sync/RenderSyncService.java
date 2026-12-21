package com.kamalkavin96.backend.render.sync;

import com.kamalkavin96.backend.render.api.RenderProblem;
import com.kamalkavin96.backend.render.client.RenderClient;
import com.kamalkavin96.backend.render.config.RenderSettings;
import com.kamalkavin96.backend.render.inventory.*;
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import tools.jackson.databind.JsonNode;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.function.Predicate;
import static com.kamalkavin96.backend.render.inventory.RenderInventory.*;
import static com.kamalkavin96.backend.render.client.RenderClient.segment;

@Service
public class RenderSyncService {
    private final RenderInventory inventory;
    private final RenderClient api;
    private final RenderSettings settings;
    private final RenderSyncRunRepository runs;
    private final RenderCoordinator lock;
    private final ExecutorService executor=Executors.newSingleThreadExecutor(r->{Thread t=new Thread(r,"render-sync");t.setDaemon(true);return t;});
    private final AtomicBoolean running=new AtomicBoolean();
    public RenderSyncService(RenderInventory inventory,RenderClient api,RenderSettings settings,RenderSyncRunRepository runs,RenderCoordinator lock){
        this.inventory=inventory;this.api=api;this.settings=settings;this.runs=runs;this.lock=lock;
    }
    @PostConstruct void recover(){
        for(var r:runs.findByStatusIn(List.of("RUNNING"))){r.status="INTERRUPTED";r.completedAt=Instant.now();r.messages="Application restarted; launch a new synchronization";runs.save(r);}
    }
    @PreDestroy void shutdown(){executor.shutdownNow();}
    public synchronized RenderSyncRun enqueue(String scope,UUID target){
        if(!settings.enabled)throw new RenderProblem(503,"Render is disabled");
        if(!Set.of("ALL","ACCOUNT","RESOURCE","PROJECTS","SERVICES").contains(scope))throw new RenderProblem(400,"Invalid sync scope");
        if("ACCOUNT".equals(scope))inventory.account(Objects.requireNonNull(target));
        if("RESOURCE".equals(scope))inventory.resource(Objects.requireNonNull(target));
        if(!"ACCOUNT".equals(scope)&&!"RESOURCE".equals(scope)&&target!=null)throw new RenderProblem(400,"Unexpected sync target");
        var active=runs.findByStatusIn(List.of("QUEUED","RUNNING"));
        for(var r:active)if(r.scope.equals(scope)&&Objects.equals(r.targetId,target))return r;
        if(active.size()>=200)throw new RenderProblem(409,"Synchronization queue is full");
        var r=new RenderSyncRun();r.scope=scope;r.targetId=target;runs.save(r);return r;
    }
    public RenderSyncRun get(UUID id){return runs.findById(id).orElseThrow(()->new RenderProblem(404,"Synchronization not found"));}
    public List<RenderSyncRun> history(UUID targetId){return targetId==null?runs.findTop100ByOrderByStartedAtDesc():runs.findTop100ByTargetIdOrderByStartedAtDesc(targetId);}
    public int clear(UUID targetId){return targetId==null?runs.clearCompleted():runs.clearCompleted(targetId);}
    @Scheduled(fixedDelay=1000)
    public void dispatch(){
        if(!settings.enabled||!running.compareAndSet(false,true))return;
        executor.execute(()->{
            try{
                runs.findFirstByStatusOrderByStartedAtAsc("QUEUED").ifPresent(this::execute);
            }finally{running.set(false);}
        });
    }
    @Scheduled(initialDelayString="${render.sync.interval-ms:900000}",fixedDelayString="${render.sync.interval-ms:900000}")
    public void scheduled(){
        if(settings.enabled&&settings.scheduled&&!inventory.accounts().isEmpty()&&runs.findByStatusIn(List.of("QUEUED","RUNNING")).isEmpty())try{enqueue("ALL",null);}catch(RenderProblem ignored){}
    }
    private void execute(RenderSyncRun run){
        run.status="RUNNING";runs.save(run);
        try{
            switch(run.scope){
                case "ACCOUNT" -> syncAccount(inventory.account(run.targetId),run,"ALL");
                case "RESOURCE" -> lock.background(inventory.resource(run.targetId).ownerId,()->{syncResource(inventory.resource(run.targetId),run);return null;});
                default -> {for(var account:inventory.accounts())if(account.enabled)syncAccount(account,run,run.scope);}
            }
        }catch(RuntimeException e){fail(run,"Synchronization",e);}
        run.status=run.failed==0?"SUCCESS":run.created+run.updated+run.unchanged+run.unavailable>0?"PARTIAL":"FAILED";
        run.completedAt=Instant.now();runs.save(run);
    }
    private void syncAccount(RenderAccount account,RenderSyncRun run,String mode){
        if(!account.enabled)return;
        int before=run.failed;
        String[] identity={null,null};
        for(var credential:inventory.credentials(account.id)){
            try{
                lock.background(credential.ownerId,()->{var workspace=inventory.workspace(credential.ownerId);if(identity[0]==null){try{var user=RenderClient.unwrap(api.get(inventory.key(credential.ownerId),"/users",Map.of()));if(Objects.equals(account.userId,str(user,"id"))){identity[0]=first(str(user,"name"),str(user,"email"),account.userId);identity[1]=str(user,"email");}}catch(RenderProblem ignored){}}syncWorkspace(workspace,run,mode);return null;});
            }catch(RuntimeException e){fail(run,"Workspace "+credential.ownerId,e);}
        }
        lock.onboarding(()->{try{var current=inventory.account(account.id);if(identity[0]!=null){current.name=identity[0];current.email=identity[1];}current.syncedAt=Instant.now();current.syncStatus=run.failed==before?"SYNCED":"PARTIAL";inventory.saveAccount(current);}catch(RenderProblem ignored){}return null;});
    }
    private void syncWorkspace(RenderResource ws,RenderSyncRun run,String mode){
        String key=inventory.key(ws.ownerId);
        attempt(run,"Workspace details",()->upsert(ws,RenderKind.WORKSPACE,api.get(key,"/owners/"+segment(ws.ownerId),Map.of()),null,null,null,run));
        List<RenderResource> projects=list(ws,key,RenderKind.PROJECT,Map.of("ownerId",ws.ownerId),null,null,null,r->true,run);
        for(var project:projects)syncEnvironments(project,key,run);
        if("PROJECTS".equals(mode)){
            for(var project:projects)syncProjectContents(project,key,run);
            return;
        }
        for(var kind:List.of(RenderKind.SERVICE,RenderKind.POSTGRES,RenderKind.KEY_VALUE)){
            var rows=list(ws,key,kind,Map.of("ownerId",ws.ownerId),null,null,null,r->true,run);
            // Related live data is loaded on demand, avoiding per-service API fan-out.
        }
        
        for(var kind:RenderKind.WORKSPACE_RESOURCES){
            if(List.of(RenderKind.SERVICE,RenderKind.POSTGRES,RenderKind.KEY_VALUE,RenderKind.DISK).contains(kind))continue;
            list(ws,key,kind,Map.of("ownerId",ws.ownerId),null,null,null,r->true,run);
        }
    }
    private void syncEnvironments(RenderResource project,String key,RenderSyncRun run){
        list(project,key,RenderKind.ENVIRONMENT,Map.of("projectId",project.remoteId),project.remoteId,null,null,r->Objects.equals(r.projectId,project.remoteId),run);
    }
    private void syncProjectContents(RenderResource project,String key,RenderSyncRun run){
        for(var e:inventory.ownerResources(project.ownerId))if(e.kind.equals("ENVIRONMENT")&&Objects.equals(e.projectId,project.remoteId)&&e.syncStatus.equals("SYNCED"))
            syncEnvironmentContents(e,key,run);
    }
    private void syncEnvironmentContents(RenderResource env,String key,RenderSyncRun run){
        for(var kind:List.of(RenderKind.SERVICE,RenderKind.POSTGRES,RenderKind.KEY_VALUE,RenderKind.ENV_GROUP,RenderKind.WORKFLOW)){
            var q=new LinkedHashMap<String,String>();q.put("ownerId",env.ownerId);q.put("environmentId",env.remoteId);
            var rows=list(env,key,kind,q,env.projectId,env.remoteId,null,r->Objects.equals(env.remoteId,r.environmentId),run);
            // Related live data is loaded on demand, avoiding per-service API fan-out.
        }
    }
    private void syncResource(RenderResource target,RenderSyncRun run){
        var kind=RenderKind.parse(target.kind);if(kind==RenderKind.DISK)throw new RenderProblem(400,"Persistent disk management is disabled");
        if(kind==RenderKind.WORKSPACE){syncWorkspace(target,run,"ALL");return;}
        String key=inventory.key(target.ownerId);
        JsonNode raw=api.get(key,kind.path+"/"+segment(target.remoteId),Map.of());
        var fresh=upsert(target,kind,raw,kind==RenderKind.ENVIRONMENT?target.projectId:null,null,null,run);
        if(kind==RenderKind.PROJECT){syncEnvironments(fresh,key,run);syncProjectContents(fresh,key,run);}
        else if(kind==RenderKind.ENVIRONMENT)syncEnvironmentContents(fresh,key,run);
        else if(kind==RenderKind.SERVICE)enrich(fresh,key,run);
        else if(kind==RenderKind.POSTGRES||kind==RenderKind.KEY_VALUE)enrich(fresh,key,run);
    }
    private List<RenderResource> list(RenderResource scope,String key,RenderKind kind,Map<String,String> query,String project,String env,String service,Predicate<RenderResource> localFilter,RenderSyncRun run){
        var result=new ArrayList<RenderResource>();var seen=new HashSet<String>();
        try{
            var records=api.list(key,kind.path,query);
            for(JsonNode n:records){
                if(env!=null&&str(n,"environmentId")!=null&&!env.equals(str(n,"environmentId")))continue;
                if(service!=null&&str(n,"serviceId")!=null&&!service.equals(str(n,"serviceId")))continue;
                RenderResource r=upsert(scope,kind,n,project,env,service,run);
                seen.add(r.remoteId);result.add(r);
            }
            // Soft-mark only after a full, successful inventory response.
            for(var r:inventory.ownerResources(scope.ownerId))if(r.kind.equals(kind.name())&&localFilter.test(r)&&!seen.contains(r.remoteId)&&!r.syncStatus.equals("UNAVAILABLE")){
                r.syncStatus="UNAVAILABLE";inventory.saveResource(r);run.unavailable++;
            }
        }catch(RuntimeException e){fail(run,kind.name()+" in "+scope.name,e);}
        runs.save(run);return result;
    }
    private RenderResource upsert(RenderResource context,RenderKind kind,JsonNode n,String project,String env,String service,RenderSyncRun run){
        var u=inventory.upsert(context.accountId,context.ownerId,kind,n,project,env,service);
        if(u.inserted())run.created++;else if(u.changed())run.updated++;else run.unchanged++;
        return u.resource();
    }
    private void enrich(RenderResource r,String key,RenderSyncRun run){
        var mapper=tools.jackson.databind.json.JsonMapper.builder().build();
        tools.jackson.databind.node.ObjectNode result;
        try{result=(tools.jackson.databind.node.ObjectNode)mapper.readTree(r.related);}catch(Exception e){result=mapper.createObjectNode();}
        var endpoints=new LinkedHashMap<String,String>();
        String base=RenderKind.parse(r.kind).path+"/"+segment(r.remoteId);
        if(r.kind.equals("SERVICE")){
            endpoints.put("deployments",base+"/deploys");endpoints.put("events",base+"/events");
            endpoints.put("environmentVariableNames",base+"/env-vars");endpoints.put("secretFileNames",base+"/secret-files");
            if(Set.of("web_service","static_site").contains(r.type))endpoints.put("domains",base+"/custom-domains");
            if(Set.of("web_service","private_service","background_worker").contains(r.type))endpoints.put("instances",base+"/instances");
        }else if(r.kind.equals("POSTGRES"))endpoints.put("exports",base+"/export");
        for(var entry:endpoints.entrySet()){
            try{
                Map<String,String> params=Set.of("instances","exports").contains(entry.getKey())?Map.of():Map.of("limit","20");
                var response=api.get(key,entry.getValue(),params);
                if(!response.isArray())throw new RenderProblem(502,"Unexpected related inventory response");
                var array=mapper.createArrayNode();
                for(JsonNode row:response){
                    JsonNode n=RenderClient.unwrap(row);
                    for(String wrapper:List.of("envVar","secretFile","event","instance","export","customDomain","deploy"))if(row.path(wrapper).isObject())n=row.path(wrapper);
                    var item=mapper.createObjectNode();
                    for(String field:List.of("id","key","name","filename","status","state","type","createdAt","updatedAt","finishedAt","startedAt","verificationStatus","initiatedBy")){
                        JsonNode value=n.path(field);if(value.isValueNode()&&!value.isNull())item.set(field,value);
                    }
                    if(!item.isEmpty())array.add(item);
                }
                var entryResult=mapper.createObjectNode();entryResult.put("syncedAt",Instant.now().toString());entryResult.set("items",array);entryResult.put("status","SYNCED");result.set(entry.getKey(),entryResult);
            }catch(RuntimeException e){
                var current=result.path(entry.getKey());
                var failed=current.isObject()?(tools.jackson.databind.node.ObjectNode)current:mapper.createObjectNode();
                failed.put("status","UNAVAILABLE");result.set(entry.getKey(),failed);fail(run,r.name+" / "+entry.getKey(),e);
            }
        }
        r.related=result.toString();inventory.saveResource(r);
    }
    private void attempt(RenderSyncRun run,String label,Runnable work){try{work.run();}catch(RuntimeException e){fail(run,label,e);}}
    private void fail(RenderSyncRun run,String label,RuntimeException e){
        run.failed++;
        String message=e instanceof RenderProblem p?p.getReason():"Operation failed; inspect application configuration";
        if(run.messages.length()<16000)run.messages+=(run.messages.isEmpty()?"":"\n")+label+": "+message;
        runs.save(run);
    }
}
