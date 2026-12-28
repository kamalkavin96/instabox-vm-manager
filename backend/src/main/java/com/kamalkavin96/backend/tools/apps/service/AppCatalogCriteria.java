package com.kamalkavin96.backend.tools.apps.service;

import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import java.util.ArrayList;
import java.util.List;

/** Shared criteria for My Apps and Useful Apps, with exact whole-tag matching. */
public final class AppCatalogCriteria {
    private AppCatalogCriteria(){}
    public static <T> void add(List<Predicate> filters,Root<T> root,CriteriaBuilder cb,
            AppCatalogSearch.Term search,Boolean favorite,AppCatalogSearch.Advanced options){
        if(!search.value().isEmpty()){
            List<Predicate> matches=new ArrayList<>();
            for(String field:search.properties()){
                Expression<String> value=cb.lower(root.<String>get(field));
                if(search.exact()&&field.equals("tags")){
                    search.exactTagPattern().ifPresent(pattern->matches.add(cb.like(
                        cb.concat(cb.concat(",",value),","),pattern,'\\')));
                }else if(search.exact()){
                    // URL paths and query values may be case-sensitive.
                    matches.add(field.equals("url")?cb.equal(root.<String>get(field),search.original()):cb.equal(value,search.value()));
                }else{
                    matches.add(cb.like(value,search.containsPattern(),'\\'));
                }
            }
            filters.add(matches.isEmpty()?cb.disjunction():cb.or(matches.toArray(Predicate[]::new)));
        }
        if(favorite!=null)filters.add(cb.equal(root.<Boolean>get("pinned"),favorite));
        if(options.hasDescription()!=null){
            Predicate present=cb.notEqual(root.<String>get("description"),"");
            filters.add(options.hasDescription()?present:cb.not(present));
        }
        if(options.hasLogo()!=null){
            filters.add(options.hasLogo()?cb.isNotNull(root.get("logoVersion")):cb.isNull(root.get("logoVersion")));
        }
    }
}
