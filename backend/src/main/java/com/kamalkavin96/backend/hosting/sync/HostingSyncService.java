package com.kamalkavin96.backend.hosting.sync;

import com.kamalkavin96.backend.hosting.api.HostingProblem;
import com.kamalkavin96.backend.hosting.inventory.*;
import jakarta.annotation.PreDestroy;
import org.springframework.stereotype.Service;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.*;

@Service
public class HostingSyncService {
    private final HostingInventory inv;
    private final ThreadPoolExecutor workers=new ThreadPoolExecutor(3,3,0,TimeUnit.SECONDS,new ArrayBlockingQueue<>(24),r->{var t=new Thread(r,"hosting-sync");t.setDaemon(true);return t;},new ThreadPoolExecutor.AbortPolicy());
    private final Set<UUID> active=ConcurrentHashMap.newKeySet();
    public HostingSyncService(HostingInventory inv){this.inv=inv;}
    public HostingRun start(String provider, UUID accountId,UUID scopeId){
        inv.adapter(provider);List<UUID> ids=new ArrayList<>();
        if(scopeId!=null){var s=inv.scope(provider,scopeId);accountId=s.accountId;ids.add(s.id);}
        else if(accountId!=null){inv.account(provider,accountId);inv.scopes.findByAccountIdOrderByNameAsc(accountId).forEach(s->ids.add(s.id));}
        else inv.accounts.findByProviderOrderByNameAsc(provider).forEach(a->inv.scopes.findByAccountIdOrderByNameAsc(a.id).forEach(s->ids.add(s.id)));
        if(ids.isEmpty())throw new HostingProblem(400,"No regions or organizations are connected.");
        var selected=new ArrayList<UUID>();for(UUID id:ids)if(active.add(id))selected.add(id);
        if(selected.isEmpty())throw new HostingProblem(409,"Selected scopes are already queued or running.");
        HostingRun run=new HostingRun();run.provider=provider;run.accountId=accountId;run.scopeId=scopeId;run.total=selected.size();
        try{inv.runs.save(run);workers.execute(()->process(run.id,provider,selected));}
        catch(RuntimeException e){selected.forEach(active::remove);run.status="FAILED";run.completedAt=Instant.now();run.message="Sync queue unavailable.";inv.runs.save(run);throw new HostingProblem(503,"Sync queue is full. Try again later.");}
        return run;
    }
    private void process(UUID runId,String provider,List<UUID> ids){
        try{
            var run=inv.runs.findById(runId).orElseThrow();run.status="RUNNING";inv.runs.save(run);
            for(UUID id:ids){
                try{inv.refreshScope(provider,id);var s=inv.scope(provider,id);if("PARTIAL".equals(s.syncStatus))run.failed++;}
                catch(RuntimeException e){run.failed++;}
                finally{active.remove(id);run.completed++;inv.runs.save(run);}
            }
            run.status=run.failed==0?"SUCCEEDED":run.failed==run.total?"FAILED_OR_PARTIAL":"PARTIAL";run.completedAt=Instant.now();run.message=run.failed==0?"Synchronization completed.":"Check each region or organization's sync status; failed lists were retained.";inv.runs.save(run);
        }finally{ids.forEach(active::remove);}
    }
    @org.springframework.context.event.EventListener(org.springframework.boot.context.event.ApplicationReadyEvent.class)
    public void recover(){
        for(var run:inv.runs.findByStatusIn(List.of("QUEUED","RUNNING"))){
            run.status="INTERRUPTED";run.completedAt=Instant.now();run.message="Backend restarted; synchronize again.";inv.runs.save(run);
        }
        for(var scope:inv.scopes.findBySyncStatus("RUNNING")){
            scope.syncStatus="FAILED";scope.syncMessage="Backend restarted; synchronize again.";inv.scopes.save(scope);
        }
    }
    @PreDestroy public void close(){workers.shutdownNow();}
}
