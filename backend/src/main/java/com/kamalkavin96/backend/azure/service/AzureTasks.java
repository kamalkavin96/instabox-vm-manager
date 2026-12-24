package com.kamalkavin96.backend.azure.service;

import com.kamalkavin96.backend.azure.api.AzureProblem;
import com.kamalkavin96.backend.azure.client.AzureClient;
import com.kamalkavin96.backend.azure.inventory.*;
import jakarta.annotation.PreDestroy;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.event.EventListener;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicBoolean;

@Service
public class AzureTasks {
    private final AzureInventory inv;
    private final boolean enabled;
    private final Set<UUID> active=ConcurrentHashMap.newKeySet();
    private final ThreadPoolExecutor workers=new ThreadPoolExecutor(3,3,0,TimeUnit.SECONDS,new ArrayBlockingQueue<>(24),r->{var t=new Thread(r,"azure-sync");t.setDaemon(true);return t;},new ThreadPoolExecutor.AbortPolicy());
    private final ExecutorService poller=Executors.newSingleThreadExecutor(r->{var t=new Thread(r,"azure-operation-poll");t.setDaemon(true);return t;});
    private final AtomicBoolean polling=new AtomicBoolean();
    public AzureTasks(AzureInventory inv,@Value("${azure.manager.enabled:false}") boolean enabled){this.inv=inv;this.enabled=enabled;}
    public AzureTask task(UUID id){return inv.tasks.findById(id).orElseThrow(()->new AzureProblem(404,"Azure operation not found."));}
    public AzureTask start(UUID accountId,UUID nodeId){
        if(nodeId!=null){var n=inv.node(nodeId);if(accountId!=null&&!n.accountId.equals(accountId))throw new AzureProblem(400,"Scope/account mismatch.");accountId=n.accountId;}
        List<UUID> selected=accountId==null?inv.accounts.findAllByOrderByNameAsc().stream().map(a->a.id).toList():List.of(inv.account(accountId).id);
        var ids=selected.stream().filter(active::add).toList();
        if(ids.isEmpty())throw new AzureProblem(409,"No connected account available for sync, or already synchronizing.");
        var run=new AzureTask();run.kind="SYNC";run.action="sync";run.accountId=accountId;run.nodeId=nodeId;run.total=ids.size();
        try{inv.tasks.save(run);workers.execute(()->process(run.id,ids,nodeId));}
        catch(RuntimeException e){ids.forEach(active::remove);run.status="FAILED";run.completedAt=Instant.now();run.message="Sync queue full or unavailable.";inv.tasks.save(run);throw new AzureProblem(503,run.message);}
        return run;
    }
    private void process(UUID runId,List<UUID> ids,UUID target){
        try{
            var run=task(runId);run.status="RUNNING";inv.tasks.save(run);
            for(var id:ids){
                var lock=inv.lock(id);lock.lock();
                try{
                    var a=inv.account(id);if(target==null){a.syncStatus="RUNNING";inv.accounts.save(a);}
                    try{
                        int issues=target==null?inv.syncAccount(id):inv.syncTarget(target);
                        if(issues>0)run.failed++;
                        if(target==null){a.syncStatus=issues==0?"SYNCED":"PARTIAL";a.syncedAt=Instant.now();a.syncMessage=issues==0?"Inventory synchronized.":issues+" resource group, subscription or deployment-list errors; previous inventory retained.";inv.accounts.save(a);}
                    }catch(RuntimeException e){run.failed++;if(target==null){a.syncStatus="FAILED";a.syncMessage=e instanceof AzureProblem p?p.getReason():"Sync failed; previous inventory retained.";inv.accounts.save(a);}run.message=e instanceof AzureProblem p?p.getReason():"Provider sync failed.";}
                }catch(RuntimeException e){run.failed++;run.message="Account unavailable.";}
                finally{lock.unlock();active.remove(id);run.completed++;inv.tasks.save(run);}
            }
            finish(run,run.failed==0?"SUCCEEDED":run.failed==run.total?"FAILED_OR_PARTIAL":"PARTIAL",run.message==null?"Synchronization finished. Failed lists were not removed.":run.message);
        }finally{ids.forEach(active::remove);}
    }
    private void finish(AzureTask t,String status,String message){t.status=status;t.message=message;t.completedAt=Instant.now();t.nextPoll=null;inv.tasks.save(t);}
    public AzureTask begin(AzureNode n,String action){
        if(inv.tasks.existsByAccountIdAndKindAndStatusIn(n.accountId,"REMOTE",List.of("SUBMITTING","RUNNING")))throw new AzureProblem(409,"Another Azure mutation for this account is being tracked. Wait for completion.");
        var t=new AzureTask();t.kind="REMOTE";t.action=action;t.accountId=n.accountId;t.nodeId=n.id;t.total=1;t.status="SUBMITTING";return inv.tasks.save(t);
    }
    private static boolean terminal(String s){return Set.of("SUCCEEDED","FAILED","CANCELED","CANCELLED").contains(s);}
    private static String state(AzureClient.Reply reply){return reply.body().path("status").asText(reply.body().path("properties").path("provisioningState").asText("")).toUpperCase(Locale.ROOT);}
    private static long delay(AzureClient.Reply r){
        try{return Math.max(1,Math.min(86400,Long.parseLong(r.headers().firstValue("Retry-After").orElse("10"))));}catch(NumberFormatException e){return 10;}
    }
    public void accepted(AzureTask t,AzureClient.Reply r){
        String async=r.headers().firstValue("Azure-AsyncOperation").orElse("");
        String location=r.headers().firstValue("Location").orElse("");
        String state=state(r);
        if(terminal(state)){t.completed=1;t.failed=state.equals("SUCCEEDED")?0:1;finish(t,state.equals("CANCELLED")?"CANCELED":state,"Azure reported "+state+".");if(state.equals("SUCCEEDED"))refresh(t);return;}
        if(!async.isBlank()||!location.isBlank()||r.status()==202||(!state.isBlank()&&r.status()==201)){
            String url=async.isBlank()?location:async;
            if(url.isBlank()){finish(t,"UNKNOWN","Azure accepted the request but provided no status URL. Sync and check Azure before retrying.");return;}
            try{t.pollUrl=AzureClient.armUri(url).toString();}catch(AzureProblem ex){finish(t,"UNKNOWN","Azure returned an unsupported operation URL. Check Azure before retrying.");return;}
            t.asyncStatus=!async.isBlank();t.status="RUNNING";t.message="Azure accepted the operation.";t.nextPoll=Instant.now().plusSeconds(delay(r));inv.tasks.save(t);return;
        }
        t.completed=1;finish(t,"SUCCEEDED","Azure returned a successful response.");refresh(t);
    }
    public void rejected(AzureTask t,RuntimeException e){
        String status=e instanceof AzureProblem p&&p.getStatusCode().is4xxClientError()?"FAILED":"UNKNOWN";
        finish(t,status,e instanceof AzureProblem p?p.getReason():"Azure outcome uncertain. Inspect the resource before retrying.");
    }
    private void refresh(AzureTask t){
        if(Set.of("validate-template","what-if","run-command").contains(t.action))return;
        try{start(t.accountId,t.nodeId);}catch(RuntimeException ignored){/* existing sync may cover the same scope */}
    }
    @Scheduled(fixedDelay=10000)
    public void schedulePoll(){
        if(!enabled||!polling.compareAndSet(false,true))return;
        try{poller.execute(()->{try{for(var t:inv.tasks.findTop15ByKindAndStatusAndNextPollLessThanEqualOrderByNextPollAsc("REMOTE","RUNNING",Instant.now()))poll(t);}finally{polling.set(false);}});}
        catch(RejectedExecutionException e){polling.set(false);}
    }
    private void poll(AzureTask t){
        if(t.startedAt.isBefore(Instant.now().minusSeconds(86400))){finish(t,"UNKNOWN","Tracking expired after 24 hours. Inspect Azure for the final outcome.");return;}
        try{
            var r=inv.api.session(inv.account(t.accountId)).call("GET",t.pollUrl,null);
            String state=state(r);
            if(terminal(state)){t.completed=1;t.failed=state.equals("SUCCEEDED")?0:1;finish(t,state.equals("CANCELLED")?"CANCELED":state,"Azure reported "+state+".");if(state.equals("SUCCEEDED"))refresh(t);return;}
            if(!t.asyncStatus&&r.status()!=202&&state.isBlank()){t.completed=1;finish(t,"SUCCEEDED","Azure operation finished.");refresh(t);return;}
            t.pollFailures=0;t.nextPoll=Instant.now().plusSeconds(delay(r));inv.tasks.save(t);
        }catch(RuntimeException e){
            t.pollFailures++;if(e instanceof AzureProblem p&&Set.of(401,403,404).contains(p.getStatusCode().value())||t.pollFailures>=5){finish(t,"UNKNOWN","Azure status could not be verified. Inspect Azure before retrying.");return;}
            t.nextPoll=Instant.now().plusSeconds(60);t.message="Status temporarily unavailable; tracking will retry.";inv.tasks.save(t);
        }
    }
    public Object result(UUID id){
        var t=task(id);if(!"REMOTE".equals(t.kind)||t.pollUrl==null||t.completedAt==null)throw new AzureProblem(409,"No completed asynchronous response is available.");
        var reply=inv.api.session(inv.account(t.accountId)).call("GET",t.pollUrl,null);
        // Explicitly requested Run Command output is sensitive; never persisted.
        return t.action.equals("run-command")?inv.api.json.readValue(reply.body().toString(),Object.class):inv.api.sanitize(reply.body());
    }
    @EventListener(ApplicationReadyEvent.class) public void recover(){
        if(!enabled)return;
        for(var t:inv.tasks.findByStatusIn(List.of("QUEUED","SUBMITTING","RUNNING"))){
            if("REMOTE".equals(t.kind)&&"RUNNING".equals(t.status)&&t.pollUrl!=null)continue;
            finish(t,"UNKNOWN","Backend restarted; check Azure and resynchronize.");
        }
        for(var a:inv.accounts.findAllByOrderByNameAsc())if("RUNNING".equals(a.syncStatus)){a.syncStatus="FAILED";a.syncMessage="Backend restarted; sync again.";inv.accounts.save(a);}
    }
    @PreDestroy public void close(){workers.shutdownNow();poller.shutdownNow();}
}
