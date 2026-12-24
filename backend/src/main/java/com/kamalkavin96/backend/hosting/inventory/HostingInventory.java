package com.kamalkavin96.backend.hosting.inventory;

import com.kamalkavin96.backend.aws.repository.account.AwsAccountRepository;
import com.kamalkavin96.backend.hosting.api.HostingProblem;
import com.kamalkavin96.backend.hosting.client.*;
import com.kamalkavin96.backend.hosting.security.HostingCrypto;
import com.kamalkavin96.backend.koyeb.KoyebClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;
import jakarta.persistence.criteria.Predicate;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.locks.ReentrantLock;

@Service
public class HostingInventory {
    public final HostingAccountRepository accounts;
    public final HostingScopeRepository scopes;
    public final HostingResourceRepository resources;
    public final HostingRunRepository runs;
    private final AwsAccountRepository aws;
    private final KoyebClient koyeb;
    private final HostingCrypto crypto;
    private final HostingHttp http;
    private final TransactionTemplate tx;
    private final Map<String,ProviderAdapter> adapters=new HashMap<>();
    private final ReentrantLock[] locks=new ReentrantLock[64];
    public HostingInventory(HostingAccountRepository a,HostingScopeRepository s,HostingResourceRepository r,HostingRunRepository runs,AwsAccountRepository aws,KoyebClient koyeb,HostingCrypto crypto,HostingHttp http,TransactionTemplate tx,List<ProviderAdapter> providers){
        accounts=a;scopes=s;resources=r;this.runs=runs;this.aws=aws;this.koyeb=koyeb;this.crypto=crypto;this.http=http;this.tx=tx;
        providers.forEach(p->adapters.put(p.provider(),p));Arrays.setAll(locks,i->new ReentrantLock());
    }
    public ProviderAdapter adapter(String p){var a=adapters.get(p);if(a==null)throw new HostingProblem(404,"Unknown provider.");return a;}
    public ReentrantLock lock(UUID account){return locks[Math.floorMod(account.hashCode(),locks.length)];}
    public HostingAccount account(String p,UUID id){return accounts.findById(id).filter(a->a.provider.equals(p)).orElseThrow(()->new HostingProblem(404,"Account not found."));}
    public HostingScope scope(String p,UUID id){var s=scopes.findById(id).orElseThrow(()->new HostingProblem(404,"Scope not found."));account(p,s.accountId);return s;}
    public HostingResource resource(String p,UUID id){var r=resources.findById(id).orElseThrow(()->new HostingProblem(404,"Resource not found."));account(p,r.accountId);return r;}
    public HostingResource parent(HostingResource child,UUID id){return resources.findById(id).filter(r->r.scopeId.equals(child.scopeId)&&r.accountId.equals(child.accountId)).orElseThrow(()->new HostingProblem(409,"Resource parent missing. Synchronize first."));}
    public record AccountInput(String name,Long awsAccountId,String token,String region){}
    public record ScopeInput(String region,String token){}
    public record AccountView(UUID id,String provider,String name,Long awsAccountId,Instant createdAt,int scopes){}
    public record ScopeView(UUID id,UUID accountId,String remoteId,String name,String syncStatus,Instant syncedAt,String syncMessage){}
    public record ResourceView(UUID id,UUID accountId,UUID scopeId,UUID parentId,String kind,String remoteId,String name,String status,Instant syncedAt){}
    public record ResourcePage(List<ResourceView> content,long totalElements,int totalPages,int number,int size){}
    public AccountView view(HostingAccount a){return new AccountView(a.id,a.provider,a.name,a.awsAccountId,a.createdAt,scopes.findByAccountIdOrderByNameAsc(a.id).size());}
    public ScopeView view(HostingScope s){return new ScopeView(s.id,s.accountId,s.remoteId,s.name,s.syncStatus,s.syncedAt,s.syncMessage);}
    public ResourceView view(HostingResource r){return new ResourceView(r.id,r.accountId,r.scopeId,r.parentId,r.kind,r.remoteId,r.name,r.status,r.syncedAt);}
    private static String text(String input,String field,int max){if(input==null||input.isBlank()||input.length()>max)throw new HostingProblem(400,field+" is required (max "+max+" characters).");return input.trim();}
    private static String region(String value){String r=text(value,"Region",50);if(!r.matches("[a-z]{2}(?:-[a-z]+)+-[0-9]+"))throw new HostingProblem(400,"Invalid AWS region.");return r;}
    private HostingScope awsScope(HostingAccount a,String input){var s=new HostingScope();s.accountId=a.id;s.remoteId=region(input);s.name=s.remoteId;return s;}
    private HostingScope koyebScope(HostingAccount a,String token){
        var org=koyeb.currentOrganization(text(token,"Koyeb API token",8192));var s=new HostingScope();s.accountId=a.id;s.remoteId=HostingHttp.required(org,"id");s.name=org.path("name").asText(s.remoteId);s.encryptedToken=crypto.encrypt(token.trim(),s.id.toString());return s;
    }
    public AccountView create(String p,AccountInput input){
        adapter(p);var a=new HostingAccount();a.provider=p;HostingScope initial;
        if(p.equals("amplify")){
            if(input.awsAccountId()==null)throw new HostingProblem(400,"Select an existing AWS account.");
            var linked=aws.findById(input.awsAccountId()).orElseThrow(()->new HostingProblem(404,"AWS account not found."));
            if(accounts.existsByAwsAccountId(linked.getId()))throw new HostingProblem(409,"This AWS account is already linked to Amplify.");
            a.awsAccountId=linked.getId();a.name=input.name()==null||input.name().isBlank()?linked.getAccountName():text(input.name(),"Name",180);
            initial=awsScope(a,input.region()==null||input.region().isBlank()?linked.getDefaultRegion():input.region());
        }else{
            initial=koyebScope(a,input.token());a.name=input.name()==null||input.name().isBlank()?initial.name:text(input.name(),"Name",180);
        }
        tx.executeWithoutResult(status->{accounts.save(a);scopes.save(initial);});return view(a);
    }
    public AccountView rename(String p,UUID id,String name){
        var l=lock(id);l.lock();try{var a=account(p,id);a.name=text(name,"Name",180);accounts.save(a);return view(a);}finally{l.unlock();}
    }
    public ScopeView addScope(String p,UUID accountId,ScopeInput input){
        var l=lock(accountId);l.lock();try{var a=account(p,accountId);var s=p.equals("amplify")?awsScope(a,input.region()):koyebScope(a,input.token());
            if(scopes.findByAccountIdAndRemoteId(a.id,s.remoteId).isPresent())throw new HostingProblem(409,"Region or organization already connected.");
            return view(scopes.save(s));
        }finally{l.unlock();}
    }
    public ScopeView rotate(String p,UUID scopeId,String newToken){
        if(!p.equals("koyeb"))throw new HostingProblem(400,"Update AWS credentials in the AWS account module.");
        var old=scope(p,scopeId);var l=lock(old.accountId);l.lock();
        try{old=scope(p,scopeId);var token=text(newToken,"Koyeb API token",8192);var org=koyeb.currentOrganization(token);
            if(!HostingHttp.required(org,"id").equals(old.remoteId))throw new HostingProblem(409,"Token belongs to another organization.");
            old.name=org.path("name").asText(old.name);old.encryptedToken=crypto.encrypt(token,old.id.toString());return view(scopes.save(old));
        }finally{l.unlock();}
    }
    public Object discoverKoyeb(String token){return http.sanitize(koyeb.call(text(token,"Koyeb API token",8192),"GET","/account/organizations",null));}
    public void unlinkScope(String p,UUID id){
        var s=scope(p,id);var l=lock(s.accountId);l.lock();try{scope(p,id);tx.executeWithoutResult(st->{resources.deleteScope(id);scopes.deleteById(id);});}finally{l.unlock();}
    }
    public void unlinkAccount(String p,UUID id){
        var l=lock(id);l.lock();try{account(p,id);tx.executeWithoutResult(st->{for(var s:scopes.findByAccountIdOrderByNameAsc(id)){resources.deleteScope(s.id);scopes.delete(s);}accounts.deleteById(id);});}finally{l.unlock();}
    }
    public ResourcePage list(String p,UUID accountId,UUID scopeId,UUID parentId,String kind,String search,int page,int size){
        adapter(p);if(accountId!=null)account(p,accountId);if(scopeId!=null)scope(p,scopeId);
        Specification<HostingResource> spec=(root,query,cb)->{
            var predicates=new ArrayList<Predicate>();var sub=query.subquery(UUID.class);var a=sub.from(HostingAccount.class);sub.select(a.get("id"));sub.where(cb.equal(a.get("provider"),p),cb.equal(a.get("id"),root.get("accountId")));predicates.add(cb.exists(sub));
            if(accountId!=null)predicates.add(cb.equal(root.get("accountId"),accountId));if(scopeId!=null)predicates.add(cb.equal(root.get("scopeId"),scopeId));if(parentId!=null)predicates.add(cb.equal(root.get("parentId"),parentId));
            if(kind!=null&&!kind.isBlank())predicates.add(cb.equal(root.get("kind"),kind));
            if(search!=null&&!search.isBlank()){String q="%"+search.trim().toLowerCase(Locale.ROOT).replace("\\","\\\\").replace("%","\\%").replace("_","\\_")+"%";predicates.add(cb.or(cb.like(cb.lower(root.get("name")),q,'\\'),cb.like(cb.lower(root.get("remoteId")),q,'\\')));}
            return cb.and(predicates.toArray(Predicate[]::new));
        };
        var found=resources.findAll(spec,PageRequest.of(Math.max(0,page),Math.min(100,Math.max(1,size)),Sort.by("name").ascending().and(Sort.by("id"))));
        return new ResourcePage(found.getContent().stream().map(this::view).toList(),found.getTotalElements(),found.getTotalPages(),found.getNumber(),found.getSize());
    }
    public void refreshScope(String p,UUID id){
        var initial=scope(p,id);var l=lock(initial.accountId);l.lock();
        try{
            var s=scope(p,id);var a=account(p,s.accountId);s.syncStatus="RUNNING";s.syncMessage=null;scopes.save(s);
            try{
                ProviderAdapter.Snapshot snapshot=adapter(p).scan(a,s);
                Map<UUID,HostingResource> incoming=new LinkedHashMap<>();
                for(var item:snapshot.resources()){
                    var r=new HostingResource();r.id=ProviderAdapter.localId(s.id,p.equals("koyeb")?s.id:item.parent(),item.kind(),item.id());r.accountId=a.id;r.scopeId=s.id;r.parentId=item.parent();r.kind=item.kind();r.remoteId=item.id();r.name=item.name();r.status=item.status();r.detail=http.json.writeValueAsString(http.sanitize(item.detail()));r.syncedAt=Instant.now();
                    if(incoming.put(r.id,r)!=null)throw new HostingProblem(502,"Duplicate provider resource.");
                }
                tx.executeWithoutResult(st->{
                    var current=scopes.findById(id).orElseThrow(()->new HostingProblem(404,"Scope removed."));
                    var obsolete=resources.findByScopeId(id).stream().filter(r->snapshot.completeKinds().contains(r.kind)&&!incoming.containsKey(r.id)).toList();
                    resources.deleteAllInBatch(obsolete);resources.saveAll(incoming.values());
                    current.syncedAt=Instant.now();current.syncStatus=snapshot.warnings().isEmpty()?"SYNCED":"PARTIAL";current.syncMessage=String.join(" ",snapshot.warnings());scopes.save(current);
                });
            }catch(RuntimeException e){
                scopes.findById(id).ifPresent(current->{current.syncStatus="FAILED";current.syncMessage=e instanceof HostingProblem h?h.getReason():"Synchronization failed. Check provider connectivity and configuration.";scopes.save(current);});throw e;
            }
        }finally{l.unlock();}
    }
}
