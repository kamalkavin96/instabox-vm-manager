package com.kamalkavin96.backend.render.webhook;

import com.kamalkavin96.backend.render.api.RenderProblem;
import com.kamalkavin96.backend.render.client.RenderClient;
import com.kamalkavin96.backend.render.config.RenderSettings;
import com.kamalkavin96.backend.render.inventory.*;
import com.kamalkavin96.backend.render.security.RenderCrypto;
import com.kamalkavin96.backend.render.sync.RenderSyncService;
import jakarta.annotation.PreDestroy;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import tools.jackson.databind.ObjectMapper;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicBoolean;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

@Service
public class RenderWebhookService {
    private final RenderSettings settings;
    private final RenderInventory inventory;
    private final RenderWebhookSecretRepository secrets;
    private final RenderWebhookInboxRepository inbox;
    private final RenderCrypto crypto;
    private final RenderClient api;
    private final RenderSyncService sync;
    private final ObjectMapper mapper;
    private final ExecutorService worker=Executors.newSingleThreadExecutor(r->{var t=new Thread(r,"render-webhook");t.setDaemon(true);return t;});
    private final AtomicBoolean active=new AtomicBoolean();
    public RenderWebhookService(RenderSettings settings,RenderInventory inventory,RenderWebhookSecretRepository secrets,RenderWebhookInboxRepository inbox,RenderCrypto crypto,RenderClient api,RenderSyncService sync,ObjectMapper mapper){
        this.settings=settings;this.inventory=inventory;this.secrets=secrets;this.inbox=inbox;this.crypto=crypto;this.api=api;this.sync=sync;this.mapper=mapper;
    }
    public Map<String,Object> status(String owner){
        inventory.workspace(owner);return Map.of("enabled",settings.webhookEnabled,"configured",secrets.findByOwnerId(owner).isPresent(),"receiverUrl",settings.publicBaseUrl.replaceAll("/+$","")+"/api/v1/render/webhook-receiver/"+RenderClient.segment(owner));
    }
    public synchronized Map<String,Object> configure(String owner,String secret){
        inventory.workspace(owner);if(!settings.webhookEnabled)throw new RenderProblem(409,"Enable render.webhook.enabled first");
        signingKey(secret);
        var s=secrets.findByOwnerId(owner).orElseGet(RenderWebhookSecret::new);s.ownerId=owner;s.encryptedSecret=crypto.encrypt(secret,"webhook:"+owner);secrets.save(s);return status(owner);
    }
    private byte[] signingKey(String secret){
        try{if(secret==null||!secret.startsWith("whsec_"))throw new IllegalArgumentException();
            byte[] key=Base64.getDecoder().decode(secret.substring(6));if(key.length<16)throw new IllegalArgumentException();return key;
        }catch(Exception e){throw new RenderProblem(400,"Invalid Render webhook signing secret");}
    }
    public synchronized void receive(String owner,String id,String stamp,String signature,byte[] body){
        if(!settings.webhookEnabled)throw new RenderProblem(404,"Webhook receiver disabled");
        if(id==null||!id.matches("evt-[A-Za-z0-9_-]{1,100}")||stamp==null||signature==null||body.length>65536)throw new RenderProblem(400,"Invalid webhook request");
        var secret=secrets.findByOwnerId(owner).orElseThrow(()->new RenderProblem(401,"Webhook not configured"));
        try{
            long ts=Long.parseLong(stamp),now=Instant.now().getEpochSecond();
            if(ts<now-300||ts>now+300)throw new RenderProblem(401,"Webhook timestamp outside allowed window");
            Mac mac=Mac.getInstance("HmacSHA256");mac.init(new SecretKeySpec(signingKey(crypto.decrypt(secret.encryptedSecret,"webhook:"+owner)),"HmacSHA256"));
            mac.update((id+"."+stamp+".").getBytes(StandardCharsets.UTF_8));byte[] expected=mac.doFinal(body);
            boolean valid=false;
            for(String entry:signature.split(" "))if(entry.startsWith("v1,")){
                try{if(MessageDigest.isEqual(expected,Base64.getDecoder().decode(entry.substring(3))))valid=true;}catch(IllegalArgumentException ignored){}
            }
            if(!valid)throw new RenderProblem(401,"Invalid webhook signature");
            var json=mapper.readTree(body);String payloadId=json.path("data").path("id").asText("");
            if(!payloadId.equals(id))throw new RenderProblem(400,"Webhook event ID mismatch");
            String unique=owner+":"+id;if(inbox.findByDeliveryKey(unique).isPresent())return;
            var event=new RenderWebhookInbox();event.deliveryKey=unique;event.ownerId=owner;event.eventId=id;inbox.save(event);
        }catch(RenderProblem e){throw e;}catch(Exception e){throw new RenderProblem(400,"Webhook validation failed");}
    }
    public List<RenderWebhookInbox> events(String owner){
        inventory.workspace(owner);return inbox.findTop100ByOrderByReceivedAtDesc().stream().filter(e->e.ownerId.equals(owner)).toList();
    }
    @Scheduled(fixedDelay=5000)
    public void dispatch(){
        if(!settings.enabled||!settings.webhookEnabled||!active.compareAndSet(false,true))return;
        worker.execute(()->{
            try{
                for(var event:inbox.findTop50ByStatusOrderByReceivedAtAsc("SYNC_QUEUED")){
                    try{var run=sync.get(event.runId);
                        if(!Set.of("RUNNING","QUEUED").contains(run.status)){event.status=run.status.equals("SUCCESS")?"PROCESSED":"FAILED";event.processedAt=Instant.now();inbox.save(event);}
                    }catch(RuntimeException e){event.status="FAILED";inbox.save(event);}
                }
                for(var event:inbox.findTop50ByStatusOrderByReceivedAtAsc("QUEUED")){
                    try{
                        var ws=inventory.workspace(event.ownerId);
                        var info=api.get(inventory.key(event.ownerId),"/events/"+RenderClient.segment(event.eventId),Map.of());
                        String remote=RenderInventory.first(RenderInventory.str(info,"serviceId"),RenderInventory.str(info,"resourceId"),RenderInventory.str(info.path("details"),"serviceId"),RenderInventory.str(info.path("details"),"resourceId"));
                        UUID target=inventory.ownerResources(event.ownerId).stream().filter(r->Objects.equals(remote,r.remoteId)).map(r->r.id).findFirst().orElse(ws.id);
                        event.runId=sync.enqueue("RESOURCE",target).id;event.status="SYNC_QUEUED";inbox.save(event);break;
                    }catch(RenderProblem e){
                        if(e.getStatusCode().value()==409||e.getStatusCode().value()==429)break;
                        if(++event.attempts>=3){event.status="FAILED";event.processedAt=Instant.now();}inbox.save(event);
                    }catch(RuntimeException e){if(++event.attempts>=3)event.status="FAILED";inbox.save(event);}
                }
            }finally{active.set(false);}
        });
    }
    @PreDestroy void close(){worker.shutdownNow();}
}
