package com.kamalkavin96.backend.tools.apps.service;

import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import java.util.UUID;
import java.util.concurrent.*;

@Service
public class ToolAppProbeService {
    private static final Logger log=LoggerFactory.getLogger(ToolAppProbeService.class);
    private static final int MAX_CONCURRENT=4;
    private final ToolAppService apps;
    private final ToolAppHealthPolicy policy;
    private final Semaphore slots=new Semaphore(MAX_CONCURRENT);
    private final ExecutorService workers=Executors.newFixedThreadPool(MAX_CONCURRENT);
    private final ToolAppHttpProbe http=new ToolAppHttpProbe();

    public ToolAppProbeService(ToolAppService apps,ToolAppHealthPolicy policy){this.apps=apps;this.policy=policy;}

    public boolean submit(UUID appId,boolean manual){
        if(!slots.tryAcquire()){
            if(manual)throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,"Health checks are busy. Retry shortly.");
            return false;
        }
        boolean submitted=false;
        try{
            var claim=apps.claim(appId,manual);
            if(claim==null)return false;
            workers.execute(()->{
                try{
                    if(policy.allowed(claim.target()))apps.finish(claim,http.execute(claim.target()));
                }catch(Exception ex){log.warn("Tool app check could not be stored for app {}",claim.appId());}
                finally{slots.release();}
            });
            submitted=true;return true;
        }catch(RejectedExecutionException ex){
            if(manual)throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"Health monitoring is shutting down.");
            return false;
        }finally{if(!submitted)slots.release();}
    }

    @Scheduled(fixedDelayString="${tools.health.scheduler-delay-ms:15000}")
    public void schedule(){
        int free=slots.availablePermits();if(free<=0||policy.allowedUrls().isEmpty())return;
        try{for(UUID id:apps.dueIds(free*2)){if(slots.availablePermits()==0)break;submit(id,false);}}
        catch(Exception ex){log.warn("Tool app monitoring scheduler could not read due checks.");}
    }
    @Scheduled(fixedDelay=3600000,initialDelay=60000)
    public void prune(){try{apps.prune();}catch(Exception ex){log.warn("Tool app history cleanup failed.");}}
    @PreDestroy public void close(){workers.shutdownNow();}
}
