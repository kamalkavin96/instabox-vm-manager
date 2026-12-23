package com.kamalkavin96.backend.vercel.inventory;

import com.kamalkavin96.backend.vercel.api.VercelProblem;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import java.time.Instant;
import java.util.*;

@Service
public class VercelInventory {
    private final VercelAccountRepository accounts;
    private final VercelCredentialRepository credentials;
    private final VercelResourceRepository resources;
    private final ObjectMapper mapper;
    public VercelInventory(VercelAccountRepository accounts,VercelCredentialRepository credentials,
                           VercelResourceRepository resources,ObjectMapper mapper) {
        this.accounts=accounts;this.credentials=credentials;this.resources=resources;this.mapper=mapper;
    }
    public List<VercelAccount> accounts(){return accounts.findAll(Sort.by("name","id"));}
    public VercelAccount account(UUID id){return accounts.findById(id).orElseThrow(()->new VercelProblem(404,"Account not found"));}
    public VercelResource resource(UUID id){return resources.findById(id).orElseThrow(()->new VercelProblem(404,"Resource not found"));}
    public VercelCredential credential(UUID id){return credentials.findById(id).orElseThrow(()->new VercelProblem(409,"Credential not found"));}
    public static String str(JsonNode n,String field){return n.path(field).asText("");}
    private static String first(String... values){for(String s:values)if(s!=null&&!s.isBlank())return s;return "";}
    public void profile(VercelAccount a,JsonNode user){
        String uid=str(user,"id");
        if(uid.isBlank())throw new VercelProblem(502,"Vercel user response has no identifier");
        if(a.remoteUserId!=null&&!uid.equals(a.remoteUserId))throw new VercelProblem(409,"Replacement token belongs to another Vercel user");
        a.remoteUserId=uid;a.username=str(user,"username");a.email=str(user,"email");
        a.name=first(str(user,"name"),a.username,a.email,uid);
        a.defaultTeamId=str(user,"defaultTeamId");
    }
    @Transactional
    public VercelAccount saveAccount(VercelAccount a,String encrypted){
        accounts.findByRemoteUserId(a.remoteUserId).filter(other->!other.id.equals(a.id)).ifPresent(other->{
            throw new VercelProblem(409,"This Vercel user is already connected");
        });
        // Flush the account first, while still in the same transaction.
        // Credential writes cannot run before the parent row is persisted.
        VercelAccount saved=accounts.saveAndFlush(a);
        var c=new VercelCredential();c.accountId=saved.id;c.encryptedToken=encrypted;
        credentials.saveAndFlush(c);
        return saved;
    }
    public void saveAccountStatus(VercelAccount a){accounts.save(a);}
    public List<VercelResource> children(UUID parent,VercelKind kind){return resources.findByParentIdAndKind(parent,kind);}
    public Optional<VercelResource> find(UUID parent,VercelKind kind,String remote){return resources.findByParentIdAndKindAndRemoteId(parent,kind,remote);}
    public record InventoryPage(List<VercelResource> content,long total,int page,int size){}
    public InventoryPage list(VercelKind kind, UUID accountId,UUID parentId,String search,int page,int size){
        int limit=Math.max(1,Math.min(100,size)), index=Math.max(0,Math.min(100000,page));
        Specification<VercelResource> spec=(root,q,cb)->{
            var filters=new ArrayList<jakarta.persistence.criteria.Predicate>();
            if(kind!=null)filters.add(cb.equal(root.get("kind"),kind));
            if(accountId!=null)filters.add(cb.equal(root.get("accountId"),accountId));
            if(parentId!=null)filters.add(cb.equal(root.get("parentId"),parentId));
            if(search!=null&&!search.isBlank()){
                String term="%"+search.toLowerCase(Locale.ROOT).replace("!","!!").replace("%","!%").replace("_","!_")+"%";
                filters.add(cb.or(cb.like(cb.lower(root.<String>get("name")),term,'!'),cb.like(cb.lower(root.<String>get("remoteId")),term,'!')));
            }
            return cb.and(filters.toArray(jakarta.persistence.criteria.Predicate[]::new));
        };
        var result=resources.findAll(spec,PageRequest.of(index,limit,Sort.by("name","id")));
        return new InventoryPage(result.getContent(),result.getTotalElements(),index,limit);
    }
    public record Summary(long teams,long projects,long deployments,long domains,long environment){}
    public Summary summary(UUID account,UUID parent){
        return new Summary(total(VercelKind.TEAM,account,parent),total(VercelKind.PROJECT,account,parent),
            total(VercelKind.DEPLOYMENT,account,parent),total(VercelKind.DOMAIN,account,parent),total(VercelKind.ENVIRONMENT,account,parent));
    }
    private long total(VercelKind kind,UUID account,UUID parent){
        return resources.count((root,q,cb)->{
            var predicates=new ArrayList<jakarta.persistence.criteria.Predicate>();
            predicates.add(cb.equal(root.get("kind"),kind));
            if(account!=null)predicates.add(cb.equal(root.get("accountId"),account));
            if(parent!=null)predicates.add(cb.equal(root.get("parentId"),parent));
            return cb.and(predicates.toArray(jakarta.persistence.criteria.Predicate[]::new));
        });
    }
    public String remoteId(VercelKind kind,JsonNode row){
        String id=kind==VercelKind.DOMAIN?str(row,"name"):first(str(row,"id"),str(row,"uid"));
        if(id.isBlank()||id.length()>512)throw new VercelProblem(502,"Vercel returned an invalid resource identifier");
        return id;
    }
    private Instant instant(JsonNode n){
        try{return n.isNumber()||n.isTextual()?Instant.ofEpochMilli(Long.parseLong(n.asText())):null;}
        catch(Exception e){return null;}
    }
    public record Upsert(VercelResource resource,boolean created){}
    @Transactional
    public Upsert upsert(VercelAccount a,VercelResource parent,VercelKind kind,JsonNode row){
        UUID parentId=parent==null?a.id:parent.id;
        String remote=remoteId(kind,row);
        var old=find(parentId,kind,remote);
        VercelResource r=old.orElseGet(VercelResource::new);
        r.parentId=parentId;r.accountId=a.id;r.kind=kind;r.remoteId=remote;
        r.teamId=kind==VercelKind.TEAM?remote:parent.teamId;
        r.projectId=kind==VercelKind.PROJECT?remote:parent==null?null:parent.projectId;
        r.parentName=parent==null?a.name:parent.name;r.accountName=a.name;
        r.name=kind==VercelKind.ENVIRONMENT?first(str(row,"key"),remote):kind==VercelKind.DEPLOYMENT?first(str(row,"url"),str(row,"name"),remote):first(str(row,"name"),str(row,"slug"),remote);
        r.slug=str(row,"slug");r.url=kind==VercelKind.DOMAIN?remote:str(row,"url");
        r.type=switch(kind){
            case TEAM->str(row.path("billing"),"plan");
            case PROJECT->str(row,"framework");
            default->str(row,"type");
        };
        r.status=switch(kind){
            case TEAM->"ACTIVE";
            case PROJECT->row.path("paused").asBoolean(false)?"PAUSED":row.has("paused")?"ACTIVE":"AVAILABLE";
            case DEPLOYMENT->first(str(row,"readyState"),str(row,"state"),str(row,"status"),"UNKNOWN");
            case DOMAIN->row.path("verified").asBoolean(false)?"VERIFIED":"UNVERIFIED";
            case ENVIRONMENT->"CONFIGURED";
        };
        var target=row.path("target");
        r.target=target.isArray()?join(target):kind==VercelKind.DEPLOYMENT?first(target.asText(""),"preview"):target.asText("");
        r.region=first(str(row,"serverlessFunctionRegion"),join(row.path("regions")));
        r.remoteCreatedAt=instant(row.hasNonNull("createdAt")?row.path("createdAt"):row.path("created"));
        // Explicit allowlist: never serialize raw provider payloads, environment values, git credentials or billing data.
        var detail=mapper.createObjectNode();
        List<String> fields=switch(kind){
            case TEAM->List.of("slug","createdAt","updatedAt","organizationId");
            case PROJECT->List.of("framework","nodeVersion","rootDirectory","outputDirectory","createdAt","updatedAt","paused","serverlessFunctionRegion","autoAssignCustomDomains");
            case DEPLOYMENT->List.of("readyState","readySubstate","target","createdAt","ready","buildingAt","regions","source");
            case DOMAIN->List.of("verified","gitBranch","redirect","redirectStatusCode","createdAt","updatedAt");
            case ENVIRONMENT->List.of("key","type","target","gitBranch","createdAt","updatedAt","visibility","system");
        };
        for(String field:fields)if(row.hasNonNull(field))detail.set(field,row.path(field));
        if(kind==VercelKind.TEAM){
            detail.put("plan",r.type);detail.put("role",str(row.path("membership"),"role"));
        }
        if(kind==VercelKind.PROJECT){
            detail.put("gitProvider",str(row.path("link"),"type"));
            detail.put("gitRepository",first(str(row.path("link"),"repo"),str(row.path("link"),"repoName")));
            detail.put("productionBranch",str(row.path("link"),"productionBranch"));
        }
        r.detail=detail.toString();r.syncStatus="SYNCED";r.syncedAt=Instant.now();
        return new Upsert(resources.save(r),old.isEmpty());
    }
    private String join(JsonNode values){
        if(!values.isArray())return "";
        var parts=new ArrayList<String>();for(JsonNode v:values)if(v.isTextual())parts.add(v.asText());
        return String.join(", ",parts);
    }
    @Transactional
    public int markMissing(UUID id){
        var r=resource(id);int count=0;
        if(!"MISSING".equals(r.syncStatus)){r.syncStatus="MISSING";resources.save(r);count++;}
        for(var child:resources.findByParentId(id))count+=markMissing(child.id);
        return count;
    }
    @Transactional
    public void deleteTree(UUID id){
        for(var child:resources.findByParentId(id))deleteTree(child.id);
        resources.deleteById(id);
    }
    @Transactional
    public void deleteAccount(UUID id){
        resources.deleteAll(resources.findByAccountId(id));credentials.deleteById(id);accounts.deleteById(id);
    }
}
