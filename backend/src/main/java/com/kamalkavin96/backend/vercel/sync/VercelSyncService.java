package com.kamalkavin96.backend.vercel.sync;

import com.kamalkavin96.backend.vercel.api.VercelProblem;
import com.kamalkavin96.backend.vercel.client.VercelClient;
import com.kamalkavin96.backend.vercel.config.VercelSettings;
import com.kamalkavin96.backend.vercel.inventory.*;
import com.kamalkavin96.backend.vercel.security.VercelCrypto;
import org.springframework.stereotype.Service;
import org.springframework.scheduling.annotation.Scheduled;
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import tools.jackson.databind.JsonNode;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.function.Supplier;

@Service
public class VercelSyncService {
    private final VercelInventory inventory;
    private final VercelClient client;
    private final VercelCrypto crypto;
    private final VercelSyncRunRepository runs;
    private final VercelSettings settings;
    // A single bounded lane avoids overlapping sync/delete operations and ambiguous provider mutation retries.
    private final AtomicBoolean busy=new AtomicBoolean();
    private final ExecutorService worker=Executors.newSingleThreadExecutor();
    public VercelSyncService(VercelInventory inventory,VercelClient client,VercelCrypto crypto,
                             VercelSyncRunRepository runs,VercelSettings settings){
        this.inventory=inventory;this.client=client;this.crypto=crypto;this.runs=runs;this.settings=settings;
    }
    @PostConstruct void recover(){
        for(var r:runs.findByCompletedAtIsNull()){
            r.status="INTERRUPTED";r.message="Backend restarted during synchronization";r.completedAt=Instant.now();runs.save(r);
        }
    }
    @PreDestroy void stop(){worker.shutdownNow();}
    public <T> T exclusive(Supplier<T> action){
        if(!busy.compareAndSet(false,true))throw new VercelProblem(409,"Vercel sync or another operation is running. Try again after it finishes.");
        try{return action.get();}finally{busy.set(false);}
    }
    public boolean busy(){return busy.get();}
    public String token(UUID id){return crypto.decrypt(inventory.credential(id).encryptedToken,id.toString());}
    public Map<String,String> scope(VercelResource resource){return Map.of("teamId",resource.teamId);}
    public List<JsonNode> children(String token,VercelResource parent,VercelKind kind){
        if(kind==VercelKind.TEAM)return client.pages(token,"/v2/teams",Map.of(),"teams");
        if(parent==null||parent.kind!=kind.parent())throw new VercelProblem(400,"Invalid parent resource");
        var q=scope(parent);
        return switch(kind){
            case PROJECT->client.pages(token,"/v10/projects",q,"projects");
            case DEPLOYMENT->client.pages(token,"/v7/deployments",Map.of("teamId",parent.teamId,"projectId",parent.remoteId),"deployments");
            case DOMAIN->client.pages(token,"/v9/projects/"+VercelClient.segment(parent.remoteId)+"/domains",q,"domains");
            case ENVIRONMENT->client.environment(token,parent.remoteId,q);
            default->throw new VercelProblem(400,"Invalid resource kind");
        };
    }
    public VercelSyncRun start(UUID accountId,UUID resourceId){
        if(!busy.compareAndSet(false,true))throw new VercelProblem(409,"Vercel sync or another operation is already running");
        try{
            VercelResource resource=resourceId==null?null:inventory.resource(resourceId);
            List<VercelAccount> accounts;
            if(resource!=null){
                accounts=List.of(inventory.account(resource.accountId));
            }else if(accountId==null){
                accounts=inventory.accounts().stream().filter(a->a.enabled).toList();
            }else{
                accounts=List.of(inventory.account(accountId));
            }
            var run=new VercelSyncRun();run.targetId=resourceId!=null?resourceId:accountId;
            String targetLabel;
            if(resource!=null){
                targetLabel=resource.name;
            }else if(accountId==null){
                targetLabel="All accounts";
            }else{
                targetLabel=accounts.isEmpty()?"":accounts.getFirst().name;
            }
            run.targetLabel=targetLabel;
            run.total=accounts.size();runs.save(run);
            worker.submit(()->execute(runs.findById(run.id).orElse(run),accounts,resource));
            return run;
        }catch(RuntimeException e){busy.set(false);throw e;}
    }
    private void execute(VercelSyncRun run,List<VercelAccount> accounts,VercelResource resource){
        try{
            run.status="RUNNING";runs.save(run);
            for(var account:accounts){
                int before=run.failed;
                try{
                    String token=token(account.id);
                    if(resource==null){
                        inventory.profile(account,client.get(token,"/v2/user",Map.of()).path("user"));
                        reconcile(account,null,VercelKind.TEAM,token,run,true);
                    }else{
                        VercelResource parent=resource.kind==VercelKind.TEAM?null:inventory.resource(resource.parentId);
                        List<JsonNode> items=children(token,parent,resource.kind);
                        var match=items.stream().filter(n->inventory.remoteId(resource.kind,n).equals(resource.remoteId)).findFirst();
                        if(match.isPresent()){
                            var up=inventory.upsert(account,parent,resource.kind,match.get());record(run,up);
                            descend(account,up.resource(),token,run);
                        }else{run.missing+=inventory.markMissing(resource.id);}
                    }
                }catch(RuntimeException e){failure(run,account.name,e);}
                if(resource==null){
                    account.syncStatus=run.failed==before?"SYNCED":"PARTIAL";
                    account.syncMessage=run.failed==before?null:"One or more requests failed; previous inventory retained";
                    if(run.failed==before)account.syncedAt=Instant.now();
                    inventory.saveAccountStatus(account);
                }
                run.completed++;runs.save(run);
            }
            run.status=run.failed==0?"SUCCEEDED":run.completed>0?"PARTIAL":"FAILED";
        }catch(RuntimeException e){run.failed++;run.status="FAILED";run.message="Synchronization interrupted by an internal error";}
        finally{try{run.completedAt=Instant.now();runs.save(run);}finally{busy.set(false);}}
    }
    private void failure(VercelSyncRun run,String label,RuntimeException e){
        run.failed++;
        String reason=e instanceof VercelProblem p?p.getReason():"Inventory synchronization failed";
        String message=label+": "+reason;
        run.message=message.substring(0,Math.min(message.length(),1000));
        runs.save(run);
    }
    private void record(VercelSyncRun run,VercelInventory.Upsert up){if(up.created())run.created++;else run.updated++;}
    private void reconcile(VercelAccount a,VercelResource parent,VercelKind kind,String token,VercelSyncRun run,boolean recurse){
        try{
            UUID parentId=parent==null?a.id:parent.id;
            List<JsonNode> items=children(token,parent,kind);
            // Validate every ID before making reconciliation decisions.
            var ids=new HashSet<String>();
            for(var n:items)if(!ids.add(inventory.remoteId(kind,n)))throw new VercelProblem(502,"Duplicate remote identifier in Vercel inventory");
            for(var n:items){
                var up=inventory.upsert(a,parent,kind,n);record(run,up);
                if(recurse)descend(a,up.resource(),token,run);
            }
            // Only a fully paginated successful list is authoritative; never hard-delete on a discovery failure.
            for(var old:inventory.children(parentId,kind))if(!ids.contains(old.remoteId))run.missing+=inventory.markMissing(old.id);
            runs.save(run);
        }catch(RuntimeException e){failure(run,kind+" "+(parent==null?a.name:parent.name),e);}
    }
    private void descend(VercelAccount a,VercelResource r,String token,VercelSyncRun run){
        if(r.kind==VercelKind.TEAM)reconcile(a,r,VercelKind.PROJECT,token,run,true);
        if(r.kind==VercelKind.PROJECT)for(var kind:List.of(VercelKind.DEPLOYMENT,VercelKind.DOMAIN,VercelKind.ENVIRONMENT))reconcile(a,r,kind,token,run,false);
    }
    public List<VercelSyncRun> history(UUID id){return id==null?runs.findTop50ByOrderByStartedAtDesc():runs.findTop50ByTargetIdOrderByStartedAtDesc(id);}
    @Scheduled(fixedDelayString="${vercel.sync.interval-ms:900000}")
    public void scheduled(){if(settings.enabled&&settings.scheduled&&!busy.get())try{start(null,null);}catch(VercelProblem ignored){}}
}
