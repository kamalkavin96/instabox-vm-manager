package com.kamalkavin96.backend.tools.useful.service;

import java.util.*;
import static com.kamalkavin96.backend.tools.apps.service.ToolAppValidation.text;

/** Single source of truth for the preset catalog categories. IDs remain stable when labels change. */
public final class UsefulAppCategories {
    public record Definition(String id,String label,String group){}
    private UsefulAppCategories(){}
    private static Definition d(String id,String label,String group){return new Definition(id,label,group);}
    public static final List<Definition> ALL=List.of(
        d("ai","AI & machine learning","Development"),
        d("coding","Code editors & IDEs","Development"),
        d("source-control","Git & source control","Development"),
        d("api","API development & testing","Development"),
        d("web-dev","Web development","Development"),
        d("testing","Testing & quality","Development"),
        d("packages","Packages & registries","Development"),
        d("developer-utilities","Developer utilities","Development"),
        d("cloud","Cloud platforms & hosting","Infrastructure"),
        d("containers","Containers & Kubernetes","Infrastructure"),
        d("ci-cd","CI/CD","Infrastructure"),
        d("monitoring","Monitoring & observability","Infrastructure"),
        d("networking","Networking, DNS & VPN","Infrastructure"),
        d("security","Security & identity","Infrastructure"),
        d("terminal","Terminals & remote access","Infrastructure"),
        d("infrastructure","Infrastructure & IaC","Infrastructure"),
        d("database","Databases & database tools","Data"),
        d("storage","File & object storage","Data"),
        d("backup","Backup & recovery","Data"),
        d("analytics","Analytics & visualization","Data"),
        d("data-processing","Data processing & ETL","Data"),
        d("search","Search & indexing","Data"),
        d("messaging","Messaging & queues","Data"),
        d("automation","Automation & workflows","Productivity"),
        d("project-management","Project management","Productivity"),
        d("documentation","Documentation & knowledge","Productivity"),
        d("notes","Notes & bookmarks","Productivity"),
        d("communication","Communication & collaboration","Productivity"),
        d("design","Design & diagramming","Productivity"),
        d("office","Office & documents","Productivity"),
        d("learning","Learning & reference","Resources"),
        d("media","Media & image tools","Resources"),
        d("pdf","PDF & document utilities","Resources"),
        d("conversion","Converters & formatters","Resources"),
        d("finance","Finance & budgeting","Resources"),
        d("marketplace","Marketplaces & directories","Resources"),
        d("other","Other","Resources")
    );
    private static final Set<String> IDS=Set.copyOf(ALL.stream().map(Definition::id).toList());

    public static String require(String input){
        String id=text(input,64,"Category",true);
        if(!IDS.contains(id))throw new IllegalArgumentException("Choose a predefined category.");
        return id;
    }
    public static String filter(String input){
        return input==null||input.isBlank()?"":require(input);
    }
    public static String likePattern(String value){
        return value.toLowerCase(Locale.ROOT).replace("\\","\\\\").replace("%","\\%").replace("_","\\_");
    }
    public static String tagFilter(String input){
        String value=text(input,48,"Tag",false);
        if(value.contains(",")||value.contains("\n")||value.contains("\r"))throw new IllegalArgumentException("Choose one tag at a time.");
        return value;
    }
}
