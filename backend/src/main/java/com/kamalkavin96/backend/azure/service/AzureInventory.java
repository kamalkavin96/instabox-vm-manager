package com.kamalkavin96.backend.azure.service;

import com.kamalkavin96.backend.azure.api.AzureProblem;
import com.kamalkavin96.backend.azure.client.*;
import com.kamalkavin96.backend.azure.inventory.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;
import jakarta.persistence.criteria.Predicate;
import tools.jackson.databind.JsonNode;
import java.time.Instant;
import java.util.*;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.locks.ReentrantLock;
import static com.kamalkavin96.backend.azure.client.AzureClient.*;

@Service
public class AzureInventory {
    public final AzureAccountRepository accounts;
    public final AzureNodeRepository nodes;
    public final AzureTaskRepository tasks;
    public final AzureClient api;
    private final AzureCrypto crypto;
    private final TransactionTemplate tx;
    private final ReentrantLock[] locks=new ReentrantLock[64];
    public AzureInventory(AzureAccountRepository a,AzureNodeRepository n,AzureTaskRepository t,AzureClient client,AzureCrypto crypto,TransactionTemplate tx){
        this.accounts=a;this.nodes=n;this.tasks=t;this.api=client;this.crypto=crypto;this.tx=tx;Arrays.setAll(locks,i->new ReentrantLock());
    }
    public record AccountInput(String name,String tenantId,String clientId,String clientSecret){}
    public record AccountView(UUID id,String name,String tenantId,String clientId,Instant createdAt,Instant verifiedAt,Instant syncedAt,String syncStatus,String syncMessage,long subscriptions){}
    public record NodeView(UUID id,UUID accountId,UUID parentId,UUID groupId,String subscriptionId,String remoteId,String kind,String category,String name,String resourceType,String location,String status,String sku,String availability,Instant syncedAt){}
    public record PageView(List<NodeView> content,long totalElements,int totalPages,int number,int size){}
    public AccountView view(AzureAccount a){return new AccountView(a.id,a.name,a.tenantId,a.clientId,a.createdAt,a.verifiedAt,a.syncedAt,a.syncStatus,a.syncMessage,nodes.countByAccountIdAndKindAndAvailability(a.id,"subscription","PRESENT"));}
    public NodeView view(AzureNode n){return new NodeView(n.id,n.accountId,n.parentId,n.groupId,n.subscriptionId,n.remoteId,n.kind,n.category,n.name,n.resourceType,n.location,n.status,n.sku,n.availability,n.syncedAt);}
    public AzureAccount account(UUID id){return accounts.findById(id).orElseThrow(()->new AzureProblem(404,"Azure account not found."));}
    public AzureNode node(UUID id){var n=nodes.findById(id).orElseThrow(()->new AzureProblem(404,"Azure resource not found."));account(n.accountId);return n;}
    public ReentrantLock lock(UUID id){return locks[Math.floorMod(id.hashCode(),locks.length)];}
    public static String required(String s,String name,int max){if(s==null||s.isBlank()||s.length()>max)throw new AzureProblem(400,name+" is required (max "+max+").");return s.trim();}
    private String secret(String value){if(value==null||value.isBlank()||value.length()>8192)throw new AzureProblem(400,"Client secret value is required.");return value;}
    private void verifyCredentials(String tenant,String client,String secret){api.verify(tenant,client,secret).list(query("/subscriptions",SUB_VERSION));}
    public AccountView create(AccountInput input){
        var a=new AzureAccount();a.name=required(input.name(),"Account name",180);a.tenantId=guid(input.tenantId());a.clientId=guid(input.clientId());
        if(accounts.existsByTenantIdAndClientId(a.tenantId,a.clientId))throw new AzureProblem(409,"This tenant and client are already connected.");
        String token=secret(input.clientSecret());verifyCredentials(a.tenantId,a.clientId,token);a.encryptedSecret=crypto.encrypt(token,a.id.toString());a.verifiedAt=Instant.now();
        return view(accounts.save(a));
    }
    public AccountView update(UUID id,String name,String clientSecret){
        var l=lock(id);if(!l.tryLock())throw new AzureProblem(409,"Account is busy.");
        try{var a=account(id);
            if(name!=null)a.name=required(name,"Name",180);
            if(clientSecret!=null&&!clientSecret.isBlank()){String next=secret(clientSecret);verifyCredentials(a.tenantId,a.clientId,next);a.encryptedSecret=crypto.encrypt(next,a.id.toString());a.verifiedAt=Instant.now();}
            return view(accounts.save(a));
        }finally{l.unlock();}
    }
    public void verify(UUID id){var l=lock(id);if(!l.tryLock())throw new AzureProblem(409,"Account is busy.");try{var a=account(id);api.session(a).list(query("/subscriptions",SUB_VERSION));a.verifiedAt=Instant.now();accounts.save(a);}finally{l.unlock();}}
    public void unlink(UUID id,String confirm){
        var l=lock(id);if(!l.tryLock())throw new AzureProblem(409,"Account is busy.");
        try{var a=account(id);if(!a.name.equals(confirm))throw new AzureProblem(400,"Type account name to confirm.");
            if(tasks.existsByAccountIdAndKindAndStatusIn(id,"REMOTE",List.of("SUBMITTING","RUNNING")))throw new AzureProblem(409,"An Azure operation is still being tracked.");
            tx.executeWithoutResult(s->{nodes.removeAccount(id);accounts.delete(a);});
        }finally{l.unlock();}
    }
    public static UUID localId(UUID account,String remote){return UUID.nameUUIDFromBytes((account+"|"+remote.toLowerCase(Locale.ROOT)).getBytes(StandardCharsets.UTF_8));}
    private static boolean same(String a,String b){return a.equalsIgnoreCase(b);}
    private static boolean below(String a,String parent){return a.toLowerCase(Locale.ROOT).startsWith(parent.toLowerCase(Locale.ROOT)+"/");}
    public static String category(String resourceType,String kind){
        String t=resourceType.toLowerCase(Locale.ROOT), k=kind.toLowerCase(Locale.ROOT);
        if(t.equals("microsoft.compute/virtualmachines"))return "virtual-machines";
        if(t.equals("microsoft.web/sites")||t.equals("microsoft.web/sites/slots"))return k.contains("functionapp")?"function-apps":"web-apps";
        if(t.equals("microsoft.web/staticwebapps"))return "static-web-apps";
        if(t.startsWith("microsoft.app/")||t.startsWith("microsoft.containerinstance/"))return "container-apps";
        if(t.startsWith("microsoft.containerservice/")||t.startsWith("microsoft.containerregistry/"))return "kubernetes-registries";
        if(t.equals("microsoft.storage/storageaccounts/blobservices/containers"))return "blob-containers";
        if(t.startsWith("microsoft.storage/"))return "storage";
        if(t.startsWith("microsoft.sql/")||t.startsWith("microsoft.dbforpostgresql/")||t.startsWith("microsoft.dbformysql/")||t.startsWith("microsoft.documentdb/")||t.startsWith("microsoft.cache/")||t.startsWith("microsoft.dbformariadb/"))return "databases";
        if(t.startsWith("microsoft.network/"))return "networking";
        if(t.startsWith("microsoft.keyvault/"))return "key-vaults";
        if(t.startsWith("microsoft.compute/"))return "compute";
        if(t.startsWith("microsoft.web/"))return "app-service-plans";
        return "other";
    }
    private AzureNode make(AzureAccount a,String sub,UUID parent,UUID group,String kind,JsonNode data){
        String remote=text(data,"id");path(remote);String subPath="/subscriptions/"+sub;
        if(!same(remote,subPath)&&!below(remote,subPath))throw new AzureProblem(502,"Azure returned a resource outside the requested subscription.");
        var n=new AzureNode();n.id=localId(a.id,remote);n.accountId=a.id;n.subscriptionId=sub;n.remoteId=remote;n.parentId=parent;n.groupId=group;n.kind=kind;
        n.name=kind.equals("subscription")?data.path("displayName").asText(sub):text(data,"name");
        n.resourceType=data.path("type").asText("");n.location=data.path("location").asText("");n.status=data.path("properties").path("provisioningState").asText(data.path("state").asText(""));n.sku=data.path("sku").path("name").asText("");
        n.category=kind.equals("resource")?category(n.resourceType,data.path("kind").asText("")):kind;
        // Keep predictable metadata only. Do not persist arbitrary properties or provider secrets.
        var m=new LinkedHashMap<String,Object>();for(String key:List.of("id","name","displayName","type","location","kind","sku","state","zones","identity","managedBy","tenantId")){
            if(data.has(key))m.put(key,api.sanitize(data.path(key)));
        }
        var p=data.path("properties");var properties=new LinkedHashMap<String,Object>();for(String key:List.of("provisioningState","state","runningStatus","defaultHostName","hostNames","fqdn","hardwareProfile","osProfile","publicNetworkAccess","latestRevisionName","latestReadyRevisionName","resourceGroup","endpoint","replicaCount","publicAccess","hasLegalHold","hasImmutabilityPolicy","lastModifiedTime")){
            if(p.has(key)&&!key.equals("osProfile"))properties.put(key,api.sanitize(p.path(key)));
        }
        m.put("properties",properties);n.detail=api.json.writeValueAsString(m);
        return n;
    }
    private void reconcile(List<AzureNode> old,List<AzureNode> fresh,String kind){
        Map<UUID,AzureNode> incoming=new LinkedHashMap<>();for(var n:fresh)if(incoming.put(n.id,n)!=null)throw new AzureProblem(502,"Duplicate Azure IDs. Existing inventory retained.");
        tx.executeWithoutResult(s->{
            for(var n:old)if(!incoming.containsKey(n.id)){
                if(kind.equals("subscription"))nodes.missingSubscription(n.accountId,n.subscriptionId);
                else if(kind.equals("group"))nodes.missingGroup(n.id);
                else {n.availability="MISSING";nodes.save(n);}
            }
            nodes.saveAll(incoming.values());
        });
    }
    public PageView list(UUID accountId,UUID parentId,UUID groupId,String subscriptionId,String kind,String category,String search,boolean includeMissing,int page,int size){
        if(accountId!=null)account(accountId);
        if(parentId!=null)node(parentId);
        Specification<AzureNode> spec=(root,query,cb)->{
            List<Predicate> tests=new ArrayList<>();
            if(accountId!=null)tests.add(cb.equal(root.get("accountId"),accountId));if(parentId!=null)tests.add(cb.equal(root.get("parentId"),parentId));if(groupId!=null)tests.add(cb.equal(root.get("groupId"),groupId));
            if(subscriptionId!=null&&!subscriptionId.isBlank())tests.add(cb.equal(root.get("subscriptionId"),guid(subscriptionId)));
            if(kind!=null&&!kind.isBlank())tests.add(cb.equal(root.get("kind"),kind));if(category!=null&&!category.isBlank())tests.add(cb.equal(root.get("category"),category));
            if(!includeMissing)tests.add(cb.equal(root.get("availability"),"PRESENT"));
            if(search!=null&&!search.isBlank()){
                String pattern="%"+search.trim().toLowerCase(Locale.ROOT).replace("\\","\\\\").replace("%","\\%").replace("_","\\_")+"%";
                tests.add(cb.or(cb.like(cb.lower(root.get("name")),pattern,'\\'),cb.like(cb.lower(root.get("remoteId")),pattern,'\\')));
            }return cb.and(tests.toArray(Predicate[]::new));
        };
        var p=nodes.findAll(spec,PageRequest.of(Math.max(0,page),Math.max(1,Math.min(100,size)),Sort.by("name").ascending().and(Sort.by("id"))));
        return new PageView(p.getContent().stream().map(this::view).toList(),p.getTotalElements(),p.getTotalPages(),p.getNumber(),p.getSize());
    }
    public int syncAccount(UUID id){
        var a=account(id);var session=api.session(a);
        List<AzureNode> subs=new ArrayList<>();for(var raw:session.list(query("/subscriptions",SUB_VERSION))){
            String sub=guid(text(raw,"subscriptionId"));String expected="/subscriptions/"+sub;if(!same(text(raw,"id"),expected))throw new AzureProblem(502,"Invalid subscription ID.");
            String tenant=raw.path("tenantId").asText("");if(!tenant.isBlank()&&!same(tenant,a.tenantId))continue;
            subs.add(make(a,sub,null,null,"subscription",raw));
        }
        reconcile(nodes.findByAccountIdAndKind(id,"subscription"),subs,"subscription");
        int failures=0;for(var sub:subs)try{failures+=syncSubscription(a,session,sub);}catch(RuntimeException ex){failures++;}
        return failures;
    }
    public int syncTarget(UUID id){
        var n=node(id);var a=account(n.accountId);var session=api.session(a);
        if(n.kind.equals("subscription")){
            var refreshed=make(a,n.subscriptionId,null,null,"subscription",session.call("GET",query(path(n.remoteId),SUB_VERSION),null).body());
            nodes.save(refreshed);return syncSubscription(a,session,refreshed);
        }
        var group=n.kind.equals("group")?n:node(n.groupId);
        // Refresh subscription group membership before fetching the target group to identify deleted groups.
        var sub=nodes.findById(localId(a.id,"/subscriptions/"+n.subscriptionId)).orElseThrow(()->new AzureProblem(409,"Subscription missing. Sync account first."));
        List<AzureNode> groups=groups(a,session,sub);
        var matched=groups.stream().filter(g->g.id.equals(group.id)).findFirst();
        return matched.isEmpty()?0:syncGroup(a,session,matched.get());
    }
    private List<AzureNode> groups(AzureAccount a,AzureClient.Session session,AzureNode sub){
        String path=path(sub.remoteId)+"/resourcegroups";
        List<AzureNode> rows=new ArrayList<>();for(var raw:session.list(query(path,RESOURCE_VERSION))){
            var n=make(a,sub.subscriptionId,sub.id,null,"group",raw);
            if(!same(n.remoteId,sub.remoteId+"/resourceGroups/"+n.name))throw new AzureProblem(502,"Unexpected resource group ID.");
            n.groupId=n.id;rows.add(n);
        }
        reconcile(nodes.findByAccountIdAndSubscriptionIdAndKind(a.id,sub.subscriptionId,"group"),rows,"group");return rows;
    }
    private int syncSubscription(AzureAccount a,AzureClient.Session session,AzureNode sub){
        List<AzureNode> groups=groups(a,session,sub);int failures=0;
        for(var g:groups)try{failures+=syncGroup(a,session,g);}catch(RuntimeException e){failures++;}
        return failures;
    }
    private int syncGroup(AzureAccount a,AzureClient.Session session,AzureNode group){
        String base=path(group.remoteId);List<AzureNode> resources=new ArrayList<>();
        for(var raw:session.list(query(base+"/resources",RESOURCE_VERSION))){
            var r=make(a,group.subscriptionId,group.id,group.id,"resource",raw);
            if(!below(r.remoteId,group.remoteId+"/providers"))throw new AzureProblem(502,"Azure returned an unexpected resource group.");
            if("microsoft.resources/deployments".equalsIgnoreCase(r.resourceType))continue;
            resources.add(r);
        }
        Set<UUID> ids=new HashSet<>();resources.forEach(r->ids.add(r.id));
        for(var r:resources){int split=r.remoteId.lastIndexOf('/');int parentSplit=split<0?-1:r.remoteId.lastIndexOf('/',split-1);
            if(parentSplit>0){var parent=localId(a.id,r.remoteId.substring(0,parentSplit));if(ids.contains(parent))r.parentId=parent;}}
        // ARM's group inventory may omit nested resources. Query these explicit child collections.
        Map<UUID,AzureNode> merged=new LinkedHashMap<>();for(var r:resources)if(merged.put(r.id,r)!=null)throw new AzureProblem(502,"Duplicate Azure IDs.");
        Set<UUID> failedParents=new HashSet<>();int failures=0;
        for(var parent:resources){
            String type=parent.resourceType.toLowerCase(Locale.ROOT);
            String suffix=type.equals("microsoft.storage/storageaccounts")?"/blobServices/default/containers":type.equals("microsoft.web/sites")?"/slots":null;
            if(suffix==null)continue;
            String expected=type.equals("microsoft.web/sites")?"microsoft.web/sites/slots":"microsoft.storage/storageaccounts/blobservices/containers";
            try{
                var children=new ArrayList<AzureNode>();
                for(var raw:session.list(query(path(parent.remoteId)+suffix,type.equals("microsoft.web/sites")?"2024-11-01":"2023-05-01"))){
                    var child=make(a,group.subscriptionId,parent.id,group.id,"resource",raw);
                    if(!below(child.remoteId,parent.remoteId+suffix)||!expected.equalsIgnoreCase(child.resourceType))throw new AzureProblem(502,"Unexpected child resource.");
                    if(type.equals("microsoft.web/sites"))child.category=parent.category;
                    children.add(child);
                }
                children.forEach(c->merged.put(c.id,c));
            }catch(RuntimeException ex){failedParents.add(parent.id);failures++;}
        }
        // Preserve child inventory on authorization, pagination or transient failures.
        var prior=nodes.findByGroupIdAndKind(group.id,"resource").stream().filter(r->!failedParents.contains(r.parentId)||merged.containsKey(r.id)).toList();
        reconcile(prior,new ArrayList<>(merged.values()),"resource");
        try{
            List<AzureNode> deployments=new ArrayList<>();
            for(var raw:session.list(query(base+"/providers/Microsoft.Resources/deployments",DEPLOY_VERSION))){
                var n=make(a,group.subscriptionId,group.id,group.id,"deployment",raw);if(!below(n.remoteId,group.remoteId+"/providers/Microsoft.Resources/deployments"))throw new AzureProblem(502,"Unexpected deployment ID.");deployments.add(n);
            }
            reconcile(nodes.findByGroupIdAndKind(group.id,"deployment"),deployments,"deployment");return failures;
        }catch(RuntimeException ex){return failures+1;}
    }
}
