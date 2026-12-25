package com.kamalkavin96.backend.tools.apps.service;

import java.net.URI;
import java.util.*;

/** Pure validation shared by metadata and health target configuration. */
public final class ToolAppValidation {
    private ToolAppValidation() {}
    public static String text(String value,int max,String label,boolean required) {
        String result=value==null?"":value.strip();
        if(required&&result.isEmpty()) throw new IllegalArgumentException(label+" is required.");
        if(result.length()>max) throw new IllegalArgumentException(label+" must be at most "+max+" characters.");
        if(result.chars().anyMatch(c->Character.isISOControl(c)&&c!='\n'&&c!='\r'&&c!='\t'))
            throw new IllegalArgumentException(label+" contains an invalid control character.");
        return result;
    }
    public static String url(String input,String label,boolean required,boolean health) {
        String raw=text(input,2048,label,required);
        if(raw.isEmpty())return null;
        try {
            URI u=URI.create(raw);
            if(!("http".equalsIgnoreCase(u.getScheme())||"https".equalsIgnoreCase(u.getScheme()))
                ||u.getHost()==null||u.getHost().isBlank()||u.getRawUserInfo()!=null||u.getPort()>65535||u.getPort()==0
                ||(health&&u.getRawFragment()!=null)||raw.contains("\\"))
                throw new IllegalArgumentException();
            String ascii=u.toASCIIString();
            if(ascii.length()>2048)throw new IllegalArgumentException();
            return ascii;
        } catch(IllegalArgumentException ex) {
            throw new IllegalArgumentException(label+" must be an absolute HTTP(S) URL without embedded credentials"+(health?" or a fragment.":"."));
        }
    }
    public static String provider(String input) {
        String value=text(input,80,"Provider",false).toLowerCase(Locale.ROOT);
        if(value.isEmpty())return "self-hosted";
        if(!value.matches("[a-z0-9][a-z0-9-]{0,79}"))throw new IllegalArgumentException("Invalid provider identifier.");
        return value;
    }
    public static String tags(List<String> input) {
        if(input==null)return "";
        if(input.size()>10)throw new IllegalArgumentException("Use at most 10 tags.");
        Set<String> values=new LinkedHashSet<>();
        for(String s:input) {
            String tag=text(s,48,"Tag",false);
            if(tag.contains(",")||tag.contains("\n")||tag.contains("\r"))throw new IllegalArgumentException("Tags cannot contain commas or newlines.");
            if(!tag.isEmpty())values.add(tag);
        }
        return String.join(",",values);
    }
    public static int interval(Integer seconds) {
        int value=seconds==null?300:seconds;
        if(!Set.of(60,300,900,1800,3600).contains(value))throw new IllegalArgumentException("Choose a supported check interval.");
        return value;
    }
    public static Set<String> approvedUrls(String config) {
        Set<String> urls=new LinkedHashSet<>();
        if(config!=null)for(String value:config.split("[,\\r\\n]+")) {
            if(!value.isBlank())urls.add(url(value,"Approved health check URL",true,true));
        }
        return Collections.unmodifiableSet(urls);
    }
    public static String status(boolean enabled,boolean allowed,String lastStatus) {
        if(!enabled)return "DISABLED";
        if(!allowed)return "BLOCKED";
        return lastStatus==null?"PENDING":lastStatus;
    }
}
