package com.kamalkavin96.backend.tools.useful.service;

import com.kamalkavin96.backend.tools.useful.dto.UsefulAppDtos;
import com.kamalkavin96.backend.tools.useful.entity.*;
import com.kamalkavin96.backend.tools.useful.repository.*;
import com.kamalkavin96.backend.tools.apps.service.ToolAppLogoCodec;
import com.kamalkavin96.backend.tools.apps.service.AppCatalogFacets;
import com.kamalkavin96.backend.tools.apps.service.AppCatalogSearch;
import com.kamalkavin96.backend.tools.apps.service.AppCatalogCriteria;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.time.Instant;
import java.util.*;
import static com.kamalkavin96.backend.tools.apps.service.ToolAppValidation.*;
import static com.kamalkavin96.backend.tools.useful.service.UsefulAppCategories.*;

@Service
public class UsefulAppService {
    private final UsefulAppRepository apps;
    private final UsefulAppLogoRepository logos;
    public UsefulAppService(UsefulAppRepository apps,UsefulAppLogoRepository logos){this.apps=apps;this.logos=logos;}
    private static ResponseStatusException problem(HttpStatus status,String message){return new ResponseStatusException(status,message);}
    private UsefulApp lock(UUID id){return apps.lockById(id).orElseThrow(()->problem(HttpStatus.NOT_FOUND,"Useful app not found."));}
    private static void revision(UsefulApp a,Long expected){
        if(expected==null||expected.longValue()!=a.revision)throw problem(HttpStatus.CONFLICT,"This app changed. Refresh before retrying.");
    }
    private static UsefulAppDtos.App view(UsefulApp a){
        return new UsefulAppDtos.App(a.id,a.name,a.url,a.category,a.tags.isEmpty()?List.of():List.of(a.tags.split(",")),
            a.description,a.pinned,a.logoVersion,a.revision,a.createdAt,a.updatedAt);
    }
    @Transactional(readOnly=true)
    public UsefulAppDtos.Catalog catalog(){
        Map<String,Long> counts=new HashMap<>();
        long total=0;
        for(Object[] row:apps.categoryCounts()){
            long count=((Number)row[1]).longValue();counts.put((String)row[0],count);total+=count;
        }
        return new UsefulAppDtos.Catalog(ALL.stream().map(c->new UsefulAppDtos.Category(c.id(),c.label(),c.group(),counts.getOrDefault(c.id(),0L))).toList(),total,apps.countByPinnedTrue(),AppCatalogFacets.tags(apps.tagCounts()),apps.countWithDescription(),apps.countWithLogo());
    }
    private static Specification<UsefulApp> filters(String search,String category,String tag,boolean pinned,AppCatalogSearch.Advanced advanced){
        AppCatalogSearch.Term term=AppCatalogSearch.term(search,advanced,false);
        Boolean favorite=AppCatalogSearch.favorite(pinned,advanced.favorite());
        String c=UsefulAppCategories.filter(category);
        String t=tagFilter(tag);
        return (root,query,cb)->{
            List<Predicate> list=new ArrayList<>();
            AppCatalogCriteria.add(list,root,cb,term,favorite,advanced);
            if(!c.isEmpty())list.add(cb.equal(root.get("category"),c));
            if(!t.isEmpty())list.add(cb.like(cb.concat(cb.concat(",",cb.lower(root.<String>get("tags"))),","),"%,"+likePattern(t)+",%",'\\'));
            return cb.and(list.toArray(Predicate[]::new));
        };
    }
    @Transactional(readOnly=true)
    public UsefulAppDtos.Page list(String search,String category,String tag,boolean pinned,String order,int page,int size){
        return list(search,category,tag,pinned,order,page,size,AppCatalogSearch.Advanced.defaults());
    }
    @Transactional(readOnly=true)
    public UsefulAppDtos.Page list(String search,String category,String tag,boolean pinned,String order,int page,int size,AppCatalogSearch.Advanced advanced){
        if(page<0||page>100000||size<1||size>100)throw new IllegalArgumentException("Invalid page or size (maximum 100 rows).");
        Sort sort=switch(order==null?"name":order){
            case "name" -> Sort.by(Sort.Order.asc("name").ignoreCase(),Sort.Order.asc("id"));
            case "updated" -> Sort.by(Sort.Order.desc("updatedAt"),Sort.Order.asc("id"));
            case "created" -> Sort.by(Sort.Order.desc("createdAt"),Sort.Order.asc("id"));
            case "category" -> Sort.by(Sort.Order.asc("category"),Sort.Order.asc("name").ignoreCase(),Sort.Order.asc("id"));
            default -> throw new IllegalArgumentException("Unknown sort.");
        };
        var result=apps.findAll(filters(search,category,tag,pinned,advanced),PageRequest.of(page,size,Sort.by(Sort.Order.desc("pinned")).and(sort)));
        return new UsefulAppDtos.Page(result.getContent().stream().map(UsefulAppService::view).toList(),result.getTotalElements(),result.getNumber(),result.getSize(),result.getTotalPages());
    }
    @Transactional(readOnly=true)
    public UsefulAppDtos.App get(UUID id){return view(apps.findById(id).orElseThrow(()->problem(HttpStatus.NOT_FOUND,"Useful app not found.")));}
    private static void apply(UsefulApp a,UsefulAppDtos.Input in){
        if(in==null)throw new IllegalArgumentException("App details are required.");
        a.name=text(in.name(),160,"Name",true);
        a.url=url(in.url(),"Application URL",true,false);
        a.category=require(in.category());
        a.description=text(in.description(),500,"Description",false);
        a.tags=tags(in.tags());
        a.pinned=Boolean.TRUE.equals(in.pinned());a.updatedAt=Instant.now();a.revision++;
    }
    private void applyLogo(UsefulApp a,UsefulAppDtos.Input in){
        String action=in.logoAction()==null?"KEEP":in.logoAction().strip().toUpperCase(Locale.ROOT);
        if(!action.equals("SET")&&in.logoPngBase64()!=null&&!in.logoPngBase64().isEmpty())
            throw new IllegalArgumentException("Choose SET to upload a logo.");
        switch(action){
            case "KEEP" -> {}
            case "REMOVE" -> {logos.findById(a.id).ifPresent(logos::delete);a.logoVersion=null;}
            case "SET" -> {
                String png=ToolAppLogoCodec.normalize(in.logoPngBase64());
                UsefulAppLogo logo=logos.findById(a.id).orElseGet(UsefulAppLogo::new);
                logo.appId=a.id;logo.logoVersion=UUID.randomUUID();logo.pngBase64=png;logo.updatedAt=Instant.now();
                logos.save(logo);a.logoVersion=logo.logoVersion;
            }
            default -> throw new IllegalArgumentException("Unknown logo action.");
        }
    }
    @Transactional
    public UsefulAppDtos.App create(UsefulAppDtos.Input in){
        UsefulApp a=new UsefulApp();apply(a,in);UsefulApp saved=apps.save(a);applyLogo(saved,in);return view(saved);
    }
    @Transactional
    public UsefulAppDtos.App update(UUID id,UsefulAppDtos.Input in){
        UsefulApp a=lock(id);revision(a,in==null?null:in.revision());apply(a,in);applyLogo(a,in);return view(a);
    }
    @Transactional
    public UsefulAppDtos.App pin(UUID id,UsefulAppDtos.Pin in){
        UsefulApp a=lock(id);revision(a,in==null?null:in.revision());
        if(in.pinned()==null)throw new IllegalArgumentException("Pinned is required.");
        a.pinned=in.pinned();a.revision++;a.updatedAt=Instant.now();return view(a);
    }
    @Transactional
    public void delete(UUID id,long expected){
        UsefulApp a=lock(id);revision(a,expected);logos.findById(id).ifPresent(logos::delete);apps.delete(a);
    }
    @Transactional(readOnly=true)
    public byte[] logo(UUID id,UUID version){
        UsefulAppLogo logo=logos.findById(id).filter(l->version.equals(l.logoVersion))
            .orElseThrow(()->problem(HttpStatus.NOT_FOUND,"Logo not found."));
        try{return Base64.getDecoder().decode(logo.pngBase64);}
        catch(IllegalArgumentException ex){throw problem(HttpStatus.INTERNAL_SERVER_ERROR,"Logo unavailable.");}
    }
}
