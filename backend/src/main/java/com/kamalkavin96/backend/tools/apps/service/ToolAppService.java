package com.kamalkavin96.backend.tools.apps.service;

import com.kamalkavin96.backend.tools.apps.dto.ToolAppDtos;
import com.kamalkavin96.backend.tools.apps.entity.*;
import com.kamalkavin96.backend.tools.apps.repository.*;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.*;
import java.util.*;
import static com.kamalkavin96.backend.tools.apps.service.ToolAppValidation.*;

@Service
public class ToolAppService {
    private static final Set<String> STATES=Set.of("UP","DOWN","DEGRADED","PENDING","BLOCKED","DISABLED");
    private final ToolAppRepository apps;
    private final ToolAppCheckRepository checks;
    private final ToolAppLogoRepository logos;
    private final ToolAppHealthPolicy policy;
    public ToolAppService(ToolAppRepository apps,ToolAppCheckRepository checks,ToolAppHealthPolicy policy,ToolAppLogoRepository logos) {
        this.apps=apps;this.checks=checks;this.policy=policy;this.logos=logos;
    }
    private ToolApp find(UUID id) {return apps.findById(id).orElseThrow(()->problem(HttpStatus.NOT_FOUND,"App not found."));}
    private ToolApp lock(UUID id) {return apps.lockById(id).orElseThrow(()->problem(HttpStatus.NOT_FOUND,"App not found."));}
    private static ResponseStatusException problem(HttpStatus status,String message) {
        return new ResponseStatusException(status,message);
    }
    private static void revision(ToolApp app,Long supplied) {
        if(supplied==null||supplied.longValue()!=app.revision)
            throw problem(HttpStatus.CONFLICT,"This app has changed. Refresh and try again.");
    }
    private ToolAppDtos.App view(ToolApp a) {
        Instant now=Instant.now();
        boolean allowed=policy.allowed(a.healthUrl);
        boolean running=a.probeToken!=null&&a.probeLeaseUntil!=null&&a.probeLeaseUntil.isAfter(now);
        boolean stale=a.monitorEnabled&&allowed&&a.lastCheckedAt!=null&&a.lastCheckedAt.plusSeconds(a.checkIntervalSeconds*3L+30).isBefore(now);
        return new ToolAppDtos.App(a.id,a.name,a.url,a.description,a.providerId,a.hostingAccount,a.hostingResource,
            a.region,a.environment,a.category,a.tags.isEmpty()?List.of():List.of(a.tags.split(",")),a.pinned,a.docsUrl,
            a.repositoryUrl,a.monitoringUrl,a.healthUrl,a.monitorEnabled,a.checkIntervalSeconds,
            status(a.monitorEnabled,allowed,a.lastStatus),running,stale,allowed,a.lastStatus,a.lastHttpStatus,
            a.lastLatencyMs,a.lastCheckMessage,a.lastCheckedAt,a.monitorEnabled&&allowed?a.nextCheckAt:null,
            a.revision,a.createdAt,a.updatedAt,a.logoVersion);
    }
    @Transactional(readOnly=true)
    public ToolAppDtos.App get(UUID id){return view(find(id));}
    private Specification<ToolApp> specification(String search,String provider,boolean pinned,String state) {
        return specification(search,provider,pinned,state,null,null,null,null,null,null,null,AppCatalogSearch.Advanced.defaults());
    }
    private Specification<ToolApp> specification(String search,String provider,boolean pinned,String state,
            String category,String tag,String environment,String region,String account,String resource,Boolean monitor,AppCatalogSearch.Advanced advanced) {
        AppCatalogSearch.Term term=AppCatalogSearch.term(search,advanced,true);
        Boolean favorite=AppCatalogSearch.favorite(pinned,advanced.favorite());
        String p=provider==null||provider.isBlank()?"":ToolAppValidation.provider(provider);
        String health=state==null?"":state.strip().toUpperCase(Locale.ROOT);
        if(!health.isEmpty()&&!STATES.contains(health))throw new IllegalArgumentException("Unknown health filter.");
        String categoryValue=AppCatalogFacets.exactValue(category,100,"Category");
        String tagPattern=AppCatalogFacets.tagPattern(tag);
        String environmentValue=AppCatalogFacets.exactValue(environment,100,"Environment");
        String regionValue=AppCatalogFacets.exactValue(region,120,"Region");
        String accountValue=AppCatalogFacets.exactValue(account,200,"Hosting account");
        String resourceValue=AppCatalogFacets.exactValue(resource,240,"Hosted resource");
        return (root,query,cb)->{
            List<Predicate> filters=new ArrayList<>();
            AppCatalogCriteria.add(filters,root,cb,term,favorite,advanced);
            if(!p.isEmpty())filters.add(cb.equal(root.get("providerId"),p));
            if(!accountValue.isEmpty())filters.add(cb.equal(cb.lower(root.get("hostingAccount")),accountValue));
            if(!resourceValue.isEmpty())filters.add(cb.equal(cb.lower(root.get("hostingResource")),resourceValue));
            if(monitor!=null)filters.add(cb.equal(root.<Boolean>get("monitorEnabled"),monitor));
            if(!categoryValue.isEmpty())filters.add(cb.equal(cb.lower(root.get("category")),categoryValue));
            if(!environmentValue.isEmpty())filters.add(cb.equal(cb.lower(root.get("environment")),environmentValue));
            if(!regionValue.isEmpty())filters.add(cb.equal(cb.lower(root.get("region")),regionValue));
            if(!tagPattern.isEmpty())filters.add(cb.like(
                cb.concat(cb.concat(",",cb.lower(root.<String>get("tags"))),","),tagPattern,'\\'));
            if(!health.isEmpty()){
                Predicate enabled=cb.isTrue(root.get("monitorEnabled"));
                Predicate approved=policy.allowedUrls().isEmpty()?cb.disjunction():
                    cb.and(cb.isNotNull(root.get("healthUrl")),root.get("healthUrl").in(policy.allowedUrls()));
                if("DISABLED".equals(health))filters.add(cb.not(enabled));
                else if("BLOCKED".equals(health))filters.add(cb.and(enabled,cb.not(approved)));
                else filters.add(cb.and(enabled,approved,"PENDING".equals(health)?cb.isNull(root.get("lastStatus")):cb.equal(root.get("lastStatus"),health)));
            }
            return cb.and(filters.toArray(Predicate[]::new));
        };
    }
    private static PageRequest paging(int page,int size,Sort sort){
        if(page<0||page>100000||size<1||size>100)throw new IllegalArgumentException("Invalid page or size (maximum 100 rows).");
        return PageRequest.of(page,size,sort);
    }
    @Transactional(readOnly=true)
    public ToolAppDtos.Page<ToolAppDtos.App> list(String search,String provider,boolean pinned,String state,String order,int page,int size){
        return list(search,provider,pinned,state,order,page,size,null,null,null,null);
    }
    @Transactional(readOnly=true)
    public ToolAppDtos.Page<ToolAppDtos.App> list(String search,String provider,boolean pinned,String state,String order,int page,int size,
            String category,String tag,String environment,String region){
        return list(search,provider,pinned,state,order,page,size,category,tag,environment,region,null,null,null,AppCatalogSearch.Advanced.defaults());
    }
    @Transactional(readOnly=true)
    public ToolAppDtos.Page<ToolAppDtos.App> list(String search,String provider,boolean pinned,String state,String order,int page,int size,
            String category,String tag,String environment,String region,String account,String resource,Boolean monitor,AppCatalogSearch.Advanced advanced){
        Sort sort=switch(order==null?"name":order){
            case "updated" -> Sort.by(Sort.Order.desc("updatedAt"),Sort.Order.asc("id"));
            case "name" -> Sort.by(Sort.Order.asc("name").ignoreCase(),Sort.Order.asc("id"));
            default -> throw new IllegalArgumentException("Unknown sort.");
        };
        sort=Sort.by(Sort.Order.desc("pinned")).and(sort);
        var rows=apps.findAll(specification(search,provider,pinned,state,category,tag,environment,region,account,resource,monitor,advanced),paging(page,size,sort));
        return new ToolAppDtos.Page<>(rows.getContent().stream().map(this::view).toList(),rows.getTotalElements(),rows.getNumber(),rows.getSize(),rows.getTotalPages());
    }
    @Transactional(readOnly=true)
    public ToolAppDtos.Filters filters(){
        return new ToolAppDtos.Filters(AppCatalogFacets.tags(apps.tagCounts()),
            AppCatalogFacets.values(apps.categoryCounts()),AppCatalogFacets.values(apps.providerCounts()),
            AppCatalogFacets.values(apps.environmentCounts()),AppCatalogFacets.values(apps.regionCounts()),
            AppCatalogFacets.values(apps.accountCounts()),AppCatalogFacets.values(apps.resourceCounts()),
            apps.countWithDescription(),apps.countWithLogo());
    }
    private long count(String state){return apps.count(specification(null,null,false,state));}
    @Transactional(readOnly=true)
    public ToolAppDtos.Summary summary(){
        long up=count("UP"),down=count("DOWN"),degraded=count("DEGRADED"),pending=count("PENDING"),blocked=count("BLOCKED"),disabled=count("DISABLED");
        long monitored=up+down+degraded+pending+blocked;
        return new ToolAppDtos.Summary(monitored+disabled,apps.count(specification(null,null,true,null)),monitored,up,down,degraded,pending,blocked,disabled);
    }
    private void apply(ToolApp a,ToolAppDtos.Input in){
        if(in==null)throw new IllegalArgumentException("App details are required.");
        String newHealth=url(in.healthUrl(),"Health check URL",false,true);
        boolean monitor=Boolean.TRUE.equals(in.monitorEnabled());
        int newInterval=interval(in.checkIntervalSeconds());
        if(monitor&&newHealth==null)throw new IllegalArgumentException("Enter a health check URL before enabling monitoring.");
        boolean targetChanged=!Objects.equals(a.healthUrl,newHealth);
        boolean scheduleChanged=targetChanged||monitor!=a.monitorEnabled||newInterval!=a.checkIntervalSeconds;
        a.name=text(in.name(),160,"Name",true);
        a.url=url(in.url(),"Application URL",true,false);
        a.description=text(in.description(),3000,"Description",false);
        a.providerId=provider(in.providerId());
        a.hostingAccount=text(in.hostingAccount(),200,"Account / organization",false);
        a.hostingResource=text(in.hostingResource(),240,"Hosted resource",false);
        a.region=text(in.region(),120,"Region",false);
        a.environment=text(in.environment(),100,"Environment",false);
        a.category=text(in.category(),100,"Category",false);
        a.tags=tags(in.tags());
        a.pinned=Boolean.TRUE.equals(in.pinned());
        a.docsUrl=url(in.docsUrl(),"Documentation URL",false,false);
        a.repositoryUrl=url(in.repositoryUrl(),"Repository URL",false,false);
        a.monitoringUrl=url(in.monitoringUrl(),"Monitoring dashboard URL",false,false);
        a.healthUrl=newHealth;a.monitorEnabled=monitor;a.checkIntervalSeconds=newInterval;
        Instant now=Instant.now();
        if(targetChanged){
            a.checkGeneration=UUID.randomUUID();
            a.lastStatus=null;a.lastHttpStatus=null;a.lastLatencyMs=null;a.lastCheckMessage=null;a.lastCheckedAt=null;
        }
        if(scheduleChanged){
            a.probeToken=null;a.probeLeaseUntil=null;
            a.nextCheckAt=monitor?now:null;
        }
        a.updatedAt=now;a.revision++;
    }
    private void applyLogo(ToolApp a,ToolAppDtos.Input input){
        String action=input.logoAction()==null?"KEEP":input.logoAction().strip().toUpperCase(Locale.ROOT);
        switch(action){
            case "KEEP" -> {
                if(input.logoPngBase64()!=null&&!input.logoPngBase64().isEmpty())
                    throw new IllegalArgumentException("Choose SET to upload a logo.");
            }
            case "REMOVE" -> {
                if(input.logoPngBase64()!=null&&!input.logoPngBase64().isEmpty())
                    throw new IllegalArgumentException("Do not include logo data when removing a logo.");
                logos.findById(a.id).ifPresent(logos::delete);
                a.logoVersion=null;
            }
            case "SET" -> {
                String png=ToolAppLogoCodec.normalize(input.logoPngBase64());
                ToolAppLogo logo=logos.findById(a.id).orElseGet(ToolAppLogo::new);
                logo.appId=a.id;logo.logoVersion=UUID.randomUUID();
                logo.pngBase64=png;logo.updatedAt=Instant.now();
                logos.save(logo);a.logoVersion=logo.logoVersion;
            }
            default -> throw new IllegalArgumentException("Unknown logo action.");
        }
    }
    @Transactional(readOnly=true)
    public byte[] readLogo(UUID id,UUID version){
        ToolAppLogo logo=logos.findById(id)
            .filter(value->Objects.equals(value.logoVersion,version))
            .orElseThrow(()->problem(HttpStatus.NOT_FOUND,"App logo not found."));
        try{return Base64.getDecoder().decode(logo.pngBase64);}
        catch(IllegalArgumentException ex){throw problem(HttpStatus.INTERNAL_SERVER_ERROR,"App logo is unavailable.");}
    }
    @Transactional
    public ToolAppDtos.App create(ToolAppDtos.Input input){
        ToolApp a=new ToolApp();apply(a,input);
        ToolApp saved=apps.save(a);applyLogo(saved,input);
        return view(saved);
    }
    @Transactional
    public ToolAppDtos.App update(UUID id,ToolAppDtos.Input input){
        ToolApp a=lock(id);revision(a,input==null?null:input.revision());apply(a,input);applyLogo(a,input);
        return view(a);
    }
    @Transactional
    public ToolAppDtos.App pin(UUID id,ToolAppDtos.Pin in){
        ToolApp a=lock(id);revision(a,in==null?null:in.revision());
        if(in.pinned()==null)throw new IllegalArgumentException("Pinned is required.");
        a.pinned=in.pinned();a.revision++;a.updatedAt=Instant.now();
        return view(a);
    }
    @Transactional
    public void delete(UUID id,long expectedRevision){
        ToolApp a=lock(id);revision(a,expectedRevision);
        checks.deleteForApp(id);logos.findById(id).ifPresent(logos::delete);apps.delete(a);
    }

    @Transactional(readOnly=true)
    public ToolAppDtos.History history(UUID id,int hours,int page,int size){
        ToolApp a=find(id);
        if(hours!=24&&hours!=168&&hours!=336)throw new IllegalArgumentException("Choose 24 hours, 7 days or 14 days.");
        Instant since=Instant.now().minus(Duration.ofHours(hours));
        var rows=checks.findByAppIdAndCheckGenerationAndCheckedAtGreaterThanEqualOrderByCheckedAtDescIdDesc(id,a.checkGeneration,since,paging(page,size,Sort.unsorted()));
        var content=rows.getContent().stream().map(c->new ToolAppDtos.Check(c.id,c.checkedAt,c.status,c.httpStatus,c.latencyMs,c.message)).toList();
        long total=0,up=0,down=0,degraded=0,max=0;double weighted=0;
        for(Object[] group:checks.summarize(id,a.checkGeneration,since)){
            long n=((Number)group[1]).longValue();total+=n;
            switch((String)group[0]){case "UP" -> up+=n;case "DOWN" -> down+=n;case "DEGRADED" -> degraded+=n;default -> {}}
            if(group[2]!=null)weighted+=((Number)group[2]).doubleValue()*n;
            if(group[3]!=null)max=Math.max(max,((Number)group[3]).longValue());
        }
        return new ToolAppDtos.History(new ToolAppDtos.Page<>(content,rows.getTotalElements(),rows.getNumber(),rows.getSize(),rows.getTotalPages()),since,total,up,down,degraded,
            total==0?null:up*100.0/total,total==0?null:weighted/total,total==0?null:max);
    }

    public record Claim(UUID appId,UUID token,String target,UUID generation) {}

    @Transactional(readOnly=true)
    public List<UUID> dueIds(int max){
        if(policy.allowedUrls().isEmpty())return List.of();
        return apps.due(policy.allowedUrls(),Instant.now(),PageRequest.of(0,Math.max(1,Math.min(max,100))));
    }
    @Transactional
    public Claim claim(UUID id,boolean manual){
        var found=apps.lockById(id);
        if(found.isEmpty()){
            if(manual)throw problem(HttpStatus.NOT_FOUND,"App not found.");return null;
        }
        ToolApp a=found.get();Instant now=Instant.now();
        if(!a.monitorEnabled||!policy.allowed(a.healthUrl)){
            if(manual)throw problem(HttpStatus.CONFLICT,!a.monitorEnabled?"Enable health monitoring first.":"Health URL is not approved on this backend.");return null;
        }
        if(a.probeLeaseUntil!=null&&a.probeLeaseUntil.isAfter(now)){
            if(manual)throw problem(HttpStatus.CONFLICT,"A health check is already in progress.");return null;
        }
        if(!manual&&a.nextCheckAt!=null&&a.nextCheckAt.isAfter(now))return null;
        a.probeToken=UUID.randomUUID();a.probeLeaseUntil=now.plusSeconds(60);
        return new Claim(a.id,a.probeToken,a.healthUrl,a.checkGeneration);
    }
    @Transactional
    public void finish(Claim claim,ToolAppHttpProbe.Outcome outcome){
        var found=apps.lockById(claim.appId());if(found.isEmpty())return;
        ToolApp a=found.get();
        if(!Objects.equals(a.probeToken,claim.token())||!Objects.equals(a.checkGeneration,claim.generation()))return;
        Instant now=Instant.now();
        a.probeToken=null;a.probeLeaseUntil=null;
        if(!a.monitorEnabled||!policy.allowed(a.healthUrl))return;
        a.lastStatus=outcome.status();a.lastHttpStatus=outcome.httpStatus();a.lastLatencyMs=outcome.latencyMs();
        a.lastCheckMessage=outcome.message();a.lastCheckedAt=now;a.nextCheckAt=now.plusSeconds(a.checkIntervalSeconds);
        ToolAppCheck c=new ToolAppCheck();c.appId=a.id;c.checkGeneration=a.checkGeneration;c.checkedAt=now;c.status=outcome.status();
        c.httpStatus=outcome.httpStatus();c.latencyMs=outcome.latencyMs();c.message=outcome.message();checks.save(c);
    }
    @Transactional
    public void prune(){checks.deleteBefore(Instant.now().minus(Duration.ofDays(14)));}
}
