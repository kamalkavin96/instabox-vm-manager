package com.kamalkavin96.backend.tools.apps.service;

import java.util.*;

/** Validated, provider-independent search settings. No user-supplied JPA property paths. */
public final class AppCatalogSearch {
    private AppCatalogSearch() {}
    public record Advanced(String searchField,String searchMatch,String favorite,Boolean hasDescription,Boolean hasLogo) {
        public static Advanced defaults(){return new Advanced(null,null,null,null,null);}
    }
    public record Term(String value,String original,List<String> properties,boolean exact) {
        public String containsPattern(){return "%"+escapeLike(value)+"%";}
        public Optional<String> exactTagPattern(){
            if(value.isEmpty()||value.length()>48||value.contains(",")||value.contains("\n")||value.contains("\r"))
                return Optional.empty();
            return Optional.of("%,"+escapeLike(value)+",%");
        }
    }
    private static final List<String> BOOKMARK_FIELDS=List.of("name","url","description","tags");
    private static final List<String> APP_FIELDS=List.of("name","url","description","category","tags",
        "hostingResource","hostingAccount","environment","region");
    private static String key(String value){return value==null?"":value.strip().toLowerCase(Locale.ROOT);}
    private static String escapeLike(String value){return value.replace("\\","\\\\").replace("%","\\%").replace("_","\\_");}
    public static Term term(String search,Advanced options,boolean managed){
        String original=ToolAppValidation.text(search,2048,"Search",false);
        String value=original.toLowerCase(Locale.ROOT);
        String field=key(options.searchField());
        String match=key(options.searchMatch());
        if(!Set.of("","contains","exact").contains(match))throw new IllegalArgumentException("Unknown search match mode.");
        List<String> available=managed?APP_FIELDS:BOOKMARK_FIELDS;
        List<String> properties;
        if(field.isEmpty()||field.equals("all"))properties=available;
        else{
            String property=switch(field){
                case "name" -> "name";
                case "url" -> "url";
                case "description" -> "description";
                case "tag" -> "tags";
                case "category" -> "category";
                case "account" -> "hostingAccount";
                case "resource" -> "hostingResource";
                case "environment" -> "environment";
                case "region" -> "region";
                default -> throw new IllegalArgumentException("Unknown search field.");
            };
            if(!available.contains(property))throw new IllegalArgumentException("Search field is not available for this catalog.");
            properties=List.of(property);
        }
        return new Term(value,original,properties,match.equals("exact"));
    }
    public static Boolean favorite(boolean legacyPinned,String filter){
        return switch(key(filter)){
            case "" -> legacyPinned?Boolean.TRUE:null;
            case "pinned" -> Boolean.TRUE;
            case "unpinned" -> {
                if(legacyPinned)throw new IllegalArgumentException("Conflicting favorite filters.");
                yield Boolean.FALSE;
            }
            default -> throw new IllegalArgumentException("Unknown favorite filter.");
        };
    }
}
