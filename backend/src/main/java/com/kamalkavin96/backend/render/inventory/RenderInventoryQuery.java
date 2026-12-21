package com.kamalkavin96.backend.render.inventory;

import jakarta.persistence.EntityManager;
import jakarta.persistence.Tuple;
import jakarta.persistence.criteria.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.*;

/** Database-side filtering, pagination, and aggregate counts. Large detail blobs are not loaded for summary queries. */
@Service
@Transactional(readOnly=true)
public class RenderInventoryQuery {
    private final EntityManager em;
    public RenderInventoryQuery(EntityManager em){this.em=em;}
    public record Filter(Set<String> kinds,UUID accountId,String ownerId,String projectId,String environmentId,String serviceId,String search,String status,String region,String type,String runtime){}
    public record Page(List<RenderResource> content,long total,Map<String,Long> counts){}
    private Predicate filter(CriteriaBuilder cb,Root<RenderResource> r,Filter f){
        List<Predicate> p=new ArrayList<>();p.add(cb.notEqual(r.get("kind"),"DISK"));
        if(!f.kinds.isEmpty())p.add(r.get("kind").in(f.kinds));
        if(f.accountId!=null)p.add(cb.equal(r.get("accountId"),f.accountId));
        if(f.ownerId!=null)p.add(cb.equal(r.get("ownerId"),f.ownerId));
        if(f.projectId!=null)p.add(cb.equal(r.get("projectId"),f.projectId));
        if(f.environmentId!=null)p.add(cb.equal(r.get("environmentId"),f.environmentId));
        if(f.serviceId!=null)p.add(cb.equal(r.get("serviceId"),f.serviceId));
        if(!f.search.isBlank()){
            String needle="%"+f.search.toLowerCase(Locale.ROOT).replace("!","!!").replace("%","!%").replace("_","!_")+"%";
            p.add(cb.or(cb.like(cb.lower(r.<String>get("name")),needle,'!'),cb.like(cb.lower(r.<String>get("remoteId")),needle,'!'),cb.like(cb.lower(r.<String>get("aliasName")),needle,'!')));
        }
        if(!f.status.isBlank())p.add(cb.or(cb.equal(r.get("status"),f.status),cb.equal(r.get("syncStatus"),f.status)));
        if(!f.region.isBlank())p.add(cb.equal(r.get("region"),f.region));
        if(!f.type.isBlank())p.add(cb.equal(r.get("type"),f.type));
        if(!f.runtime.isBlank())p.add(cb.equal(r.get("runtime"),f.runtime));
        return cb.and(p.toArray(Predicate[]::new));
    }
    public Page page(Filter f,String sort,String direction,int page,int size){
        CriteriaBuilder cb=em.getCriteriaBuilder();
        CriteriaQuery<RenderResource> query=cb.createQuery(RenderResource.class);Root<RenderResource> r=query.from(RenderResource.class);
        String order=Set.of("name","aliasName","status","region","type","syncedAt").contains(sort)?sort:"name";
        query.select(r).where(filter(cb,r,f)).orderBy("desc".equals(direction)?cb.desc(r.get(order)):cb.asc(r.get(order)),cb.asc(r.get("id")));
        List<RenderResource> content=em.createQuery(query).setFirstResult(Math.toIntExact((long)page*size)).setMaxResults(size).getResultList();
        CriteriaQuery<Tuple> aggregate=cb.createTupleQuery();Root<RenderResource> ar=aggregate.from(RenderResource.class);
        aggregate.multiselect(ar.get("kind"),ar.get("syncStatus"),cb.count(ar)).where(filter(cb,ar,f)).groupBy(ar.get("kind"),ar.get("syncStatus"));
        Map<String,Long> counts=new TreeMap<>();long total=0;
        for(Tuple row:em.createQuery(aggregate).getResultList()){
            long n=row.get(2,Long.class);total+=n;counts.merge(row.get(0,String.class),n,Long::sum);String state=row.get(1,String.class);if(state!=null)counts.merge(state,n,Long::sum);
        }
        counts.put("total",total);return new Page(content,total,counts);
    }
    public record Option(UUID id,UUID accountId,String ownerId,String kind,String remoteId,String projectId,String environmentId,String serviceId,String name,String aliasName,String type,String syncStatus){}
    public List<Option> options(){
        var cb=em.getCriteriaBuilder();var q=cb.createTupleQuery();var r=q.from(RenderResource.class);
        q.multiselect(r.get("id"),r.get("accountId"),r.get("ownerId"),r.get("kind"),r.get("remoteId"),r.get("projectId"),r.get("environmentId"),r.get("serviceId"),r.get("name"),r.get("aliasName"),r.get("type"),r.get("syncStatus")).where(cb.notEqual(r.get("kind"),"DISK"));
        return em.createQuery(q).getResultList().stream().map(t->new Option(t.get(0,UUID.class),t.get(1,UUID.class),t.get(2,String.class),t.get(3,String.class),t.get(4,String.class),t.get(5,String.class),t.get(6,String.class),t.get(7,String.class),t.get(8,String.class),t.get(9,String.class),t.get(10,String.class),t.get(11,String.class))).toList();
    }
}
