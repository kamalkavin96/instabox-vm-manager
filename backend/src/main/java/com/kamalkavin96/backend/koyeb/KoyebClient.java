package com.kamalkavin96.backend.koyeb;

import com.kamalkavin96.backend.hosting.api.HostingProblem;
import com.kamalkavin96.backend.hosting.client.HostingHttp;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import java.net.URI;
import java.util.*;

@Component
public class KoyebClient {
    private final HostingHttp http;
    public KoyebClient(HostingHttp http){this.http=http;}
    public String raw(String token,String method,String path,Map<String,Object> body){
        if(token==null||token.isBlank()||token.length()>8192||token.contains("\r")||token.contains("\n"))throw new HostingProblem(400,"A valid Koyeb API token is required.");
        return http.send(http.request(URI.create("https://app.koyeb.com/v1"+path),method,http.body(body)).header("Authorization","Bearer "+token).build());
    }
    public JsonNode call(String token,String method,String path,Map<String,Object> body){return http.parse(raw(token,method,path,body));}
    public JsonNode currentOrganization(String token){
        var response=call(token,"GET","/account/organization",null);
        var org=response.path("organization");
        if(!org.isObject())org=response;
        HostingHttp.required(org,"id");return org;
    }
    public List<JsonNode> list(String token,String path,String key){
        List<JsonNode> result=new ArrayList<>();Set<String> ids=new HashSet<>();
        for(int offset=0;offset<100000;){
            JsonNode page=call(token,"GET",path+HostingHttp.query(Map.of("limit","100","offset",Integer.toString(offset))),null);
            var items=HostingHttp.array(page,key);
            if(items.isEmpty())return result;
            for(JsonNode item:items){
                String id=HostingHttp.required(item,"id");
                if(!ids.add(id))throw new HostingProblem(502,"Koyeb pagination returned duplicate resources; synchronize again.");
                result.add(item);
            }
            offset+=items.size();
            if(items.size()<100&&page.path("count").asLong(offset)<=offset)return result;
        }
        throw new HostingProblem(502,"Koyeb inventory exceeded the pagination limit.");
    }
}
