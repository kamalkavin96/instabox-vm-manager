package com.kamalkavin96.backend.render.inventory;

import com.kamalkavin96.backend.render.api.RenderProblem;
import com.kamalkavin96.backend.render.client.RenderClient;
import com.kamalkavin96.backend.render.security.RenderCrypto;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.node.ObjectNode;
import java.time.Instant;
import java.util.*;

@Service
public class RenderInventory {
    private final RenderAccountRepository accounts;
    private final RenderCredentialRepository credentials;
    private final RenderResourceRepository resources;
    private final RenderWebhookSecretRepository webhookSecrets;
    private final RenderCrypto crypto;
    private final RenderClient api;
    private final ObjectMapper mapper;
    public RenderInventory(RenderAccountRepository a,RenderCredentialRepository c,RenderResourceRepository r,RenderWebhookSecretRepository w,RenderCrypto crypto,RenderClient api,ObjectMapper mapper){
        accounts=a;credentials=c;resources=r;webhookSecrets=w;this.crypto=crypto;this.api=api;this.mapper=mapper;
    }
    public RenderAccount account(UUID id){return accounts.findById(id).orElseThrow(()->new RenderProblem(404,"Account not found"));}
    public RenderResource resource(UUID id){return resources.findById(id).orElseThrow(()->new RenderProblem(404,"Resource not found"));}
    public RenderResource workspace(String owner){return resources.findByOwnerIdAndKindAndRemoteId(owner,"WORKSPACE",owner).orElseThrow(()->new RenderProblem(404,"Workspace not found"));}
    public RenderCredential credential(String owner){return credentials.findByOwnerId(owner).orElseThrow(()->new RenderProblem(409,"No API key for this workspace"));}
    public String key(String owner){var c=credential(owner);if(!account(c.accountId).enabled)throw new RenderProblem(409,"Account is disabled");return crypto.decrypt(c.encryptedKey,c.accountId+":"+owner);}
    public List<RenderAccount> accounts(){return accounts.findAll();}
    public List<RenderCredential> credentials(UUID id){return credentials.findByAccountId(id);}
    public List<RenderResource> ownerResources(String id){return resources.findByOwnerId(id);}
    public List<RenderResource> accountResources(UUID id){return resources.findByAccountId(id);}
    public List<RenderResource> all(){return resources.findAll();}
    public void saveAccount(RenderAccount a){accounts.save(a);}
    public void saveResource(RenderResource r){resources.save(r);}
    public static String str(JsonNode node,String key){String v=node.path(key).asText("");return v.isBlank()?null:v;}
    public static String first(String... values){for(String v:values)if(v!=null&&!v.isBlank())return v;return null;}
    public static String required(String value,String label){if(value==null||value.isBlank()||value.length()>512)throw new RenderProblem(400,label+" is required (max 512 characters)");return value.trim();}
    public static String name(JsonNode n){return first(str(n,"name"),str(n,"id"),"Unnamed");}
    public static void validateKey(String token){if(token==null||token.isBlank()||token.length()>1024||token.contains("\n")||token.contains("\r"))throw new RenderProblem(400,"A valid Render API key is required");}
    public record CredentialView(String ownerId,String label,Instant updatedAt){}
    public List<CredentialView> credentialViews(UUID id){account(id);return credentials(id).stream().map(c->new CredentialView(c.ownerId,c.label,c.updatedAt)).toList();}
    public record Identity(JsonNode user,List<JsonNode> owners){}
    public Identity validate(String token){
        validateKey(token);JsonNode user=RenderClient.unwrap(api.get(token,"/users",Map.of()));
        var owners=api.list(token,"/owners",Map.of());
        if(owners.isEmpty()||owners.stream().anyMatch(o->str(o,"id")==null))throw new RenderProblem(403,"No accessible Render workspace could be discovered");
        return new Identity(user,owners);
    }
    @Transactional
    public synchronized RenderAccount createAccount(String name,String token,String label){
        Identity identity=validate(token);
        String userId=required(str(identity.user,"id"),"Render user ID");
        var a=accounts.findAll().stream().filter(x->Objects.equals(x.userId,userId)).findFirst().orElseGet(RenderAccount::new);
        a.name=first(str(identity.user,"name"),str(identity.user,"email"),userId);
        a.userId=userId;a.email=str(identity.user,"email");
        for(var o:identity.owners)ensureOwner(a.id,str(o,"id"));
        accounts.save(a);storeKeys(a,identity,token,label);return a;
    }
    @Transactional
    public synchronized List<CredentialView> addCredential(UUID accountId,String token,String label){
        var a=account(accountId);Identity identity=validate(token);
        if(a.userId!=null&&!Objects.equals(a.userId,str(identity.user,"id")))throw new RenderProblem(409,"API key belongs to a different Render user");
        for(var o:identity.owners)ensureOwner(a.id,str(o,"id"));
        a.userId=required(str(identity.user,"id"),"Render user ID");a.name=first(str(identity.user,"name"),str(identity.user,"email"),a.userId);a.email=str(identity.user,"email");accounts.save(a);
        storeKeys(a,identity,token,label);return credentialViews(accountId);
    }
    private void ensureOwner(UUID account,String owner){credentials.findByOwnerId(owner).ifPresent(c->{if(!c.accountId.equals(account))throw new RenderProblem(409,"Workspace is already connected to another Cloud Manager account");});}
    private void storeKeys(RenderAccount a,Identity identity,String token,String label){
        for(var o:identity.owners){
            String owner=str(o,"id");var c=credentials.findByOwnerId(owner).orElseGet(RenderCredential::new);
            c.accountId=a.id;c.ownerId=owner;c.label=first(label,name(o));c.encryptedKey=crypto.encrypt(token,a.id+":"+owner);c.updatedAt=Instant.now();
            credentials.save(c);upsert(a.id,owner,RenderKind.WORKSPACE,o,null,null,null);
        }
    }
    public record Upsert(RenderResource resource,boolean inserted,boolean changed){}
    @Transactional
    public synchronized Upsert upsert(UUID account,String owner,RenderKind kind,JsonNode raw,String parentProject,String parentEnv,String parentService){
        JsonNode n=RenderClient.unwrap(raw);
        String remote=required(str(n,"id"),"Render resource identifier");
        String reportedOwner=first(str(n,"ownerId"),str(n.path("owner"),"id"));
        if(reportedOwner!=null&&!reportedOwner.equals(owner))throw new RenderProblem(502,"Render resource belongs to a different workspace");
        var existing=resources.findByOwnerIdAndKindAndRemoteId(owner,kind.name(),remote);
        var r=existing.orElseGet(RenderResource::new);String old=r.detail+"|"+r.projectId+"|"+r.environmentId+"|"+r.syncStatus;
        r.accountId=account;r.ownerId=owner;r.kind=kind.name();r.remoteId=remote;
        r.projectId=kind==RenderKind.PROJECT?remote:first(str(n,"projectId"),parentProject);
        r.environmentId=kind==RenderKind.ENVIRONMENT?remote:first(str(n,"environmentId"),parentEnv);
        r.serviceId=kind==RenderKind.SERVICE?remote:first(str(n,"serviceId"),parentService);
        if(r.environmentId==null&&kind.compute()||r.environmentId==null&&kind==RenderKind.ENV_GROUP){
            String listField=switch(kind){case SERVICE->"serviceIds";case POSTGRES->"databasesIds";case KEY_VALUE->"redisIds";case ENV_GROUP->"envGroupIds";default->"workflowIds";};
            for(var candidate:resources.findByOwnerId(owner))if(candidate.kind.equals("ENVIRONMENT")&&candidate.syncStatus.equals("SYNCED")){
                for(JsonNode member:detail(candidate).path(listField))if(remote.equals(member.asText())){r.environmentId=candidate.remoteId;r.projectId=candidate.projectId;}
            }
        }
        if(r.environmentId!=null&&r.projectId==null){
            r.projectId=resources.findByOwnerIdAndKindAndRemoteId(owner,"ENVIRONMENT",r.environmentId).map(x->x.projectId).orElse(null);
        }
        if(kind==RenderKind.DISK&&r.serviceId!=null){
            resources.findByOwnerIdAndKindAndRemoteId(owner,"SERVICE",r.serviceId).ifPresent(s->{r.projectId=s.projectId;r.environmentId=s.environmentId;});
        }
        r.name=name(n);r.type=first(str(n,"type"),kind.name());
        r.status=first(str(n,"status"),str(n,"state"),str(n,"suspended"),"UNKNOWN");
        var service=n.path("serviceDetails");
        r.region=first(str(n,"region"),str(service,"region"));
        r.plan=first(str(n,"plan"),str(service,"plan"));
        r.runtime=first(str(n,"runtime"),str(service,"runtime"),str(service,"env"));
        r.detail=safeSnapshot(n).toString();r.syncStatus="SYNCED";r.syncedAt=Instant.now();
        return new Upsert(resources.save(r),existing.isEmpty(),!old.equals(r.detail+"|"+r.projectId+"|"+r.environmentId+"|"+r.syncStatus));
    }
    // Explicit scalar allowlist: never persist provider tokens, connection credentials, environment values, secrets or deploy hooks.
    private ObjectNode safeSnapshot(JsonNode n){
        ObjectNode o=mapper.createObjectNode();
        for(String field:List.of("id","name","type","ownerId","projectId","environmentId","serviceId","status","state","suspended","region","plan","runtime","env","createdAt","updatedAt","version","minorVersion","slug","imagePath","rootDir","role","databaseName","databaseUser","expiresAt","connectionPool","diskAutoscalingEnabled","diskSizeGB","sizeGB","mountPath","numInstances","autoDeployTrigger","schedule","branch","protectedStatus","networkIsolationEnabled","healthCheckPath","maxmemoryPolicy","highAvailabilityEnabled")){
            JsonNode v=n.path(field);if(v.isValueNode()&&!v.isNull())o.set(field,v);
        }
        for(String listField:List.of("serviceIds","databasesIds","redisIds","envGroupIds","workflowIds")){
            JsonNode v=n.path(listField);if(v.isArray()){var array=o.putArray(listField);for(JsonNode member:v)if(member.isTextual())array.add(member.asText());}
        }
        JsonNode detail=n.path("serviceDetails");
        for(String field:List.of("region","plan","runtime","env","numInstances","healthCheckPath","buildCommand","startCommand","schedule","pullRequestPreviewsEnabled")){
            JsonNode v=detail.path(field);if(v.isValueNode()&&!v.isNull()&&!field.endsWith("Command"))o.set(field,v);
        }
        JsonNode ports=detail.path("openPorts");
        if(ports.isArray()){
            var rows=o.putArray("openPorts");for(var port:ports){
                var row=mapper.createObjectNode();
                for(String field:List.of("port","protocol")){var v=port.path(field);if(v.isValueNode()&&!v.isNull())row.set(field,v);}
                if(!row.isEmpty())rows.add(row);
            }
        }
        var options=n.path("options");
        for(String field:List.of("maxmemoryPolicy","persistenceMode")){var v=options.path(field);if(v.isValueNode()&&!v.isNull())o.set(field,v);}
        String dashboard=str(n,"dashboardUrl");
        if(dashboard!=null)try{var u=java.net.URI.create(dashboard);if("https".equals(u.getScheme())&&"dashboard.render.com".equals(u.getHost())&&u.getUserInfo()==null&&u.getQuery()==null)o.put("dashboardUrl",dashboard);}catch(IllegalArgumentException ignored){}
        String url=first(str(n,"url"),str(detail,"url"));
        if(url!=null)try{var u=java.net.URI.create(url);if("https".equals(u.getScheme())&&u.getUserInfo()==null&&u.getQuery()==null&&u.getFragment()==null)o.put("url",url);}catch(IllegalArgumentException ignored){}
        return o;
    }
    public JsonNode detail(RenderResource r){return mapper.readTree(r.detail);}
    @Transactional public synchronized void disconnect(String owner){
        var rows=resources.findByOwnerId(owner);resources.deleteAll(rows);
        credentials.findByOwnerId(owner).ifPresent(credentials::delete);
        webhookSecrets.findByOwnerId(owner).ifPresent(webhookSecrets::delete);
    }
    @Transactional public synchronized void deleteAccount(UUID id){
        account(id);for(var c:credentials(id))disconnect(c.ownerId);resources.deleteAll(resources.findByAccountId(id));accounts.deleteById(id);
    }
    public void deleteLocal(RenderResource r){resources.delete(r);}
}
