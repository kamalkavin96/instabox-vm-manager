package com.kamalkavin96.backend.hosting.client;
import com.kamalkavin96.backend.hosting.inventory.*;
import tools.jackson.databind.JsonNode;
import java.util.*;

public interface ProviderAdapter {
    record Remote(String kind,String id,String name,String status,UUID parent,JsonNode detail){}
    record Snapshot(List<Remote> resources,Set<String> completeKinds,List<String> warnings){}
    record Operation(String id,String label,boolean destructive,Map<String,Object> template,String hint){}
    String provider();
    Snapshot scan(HostingAccount account,HostingScope scope);
    List<Operation> operations(String kind);
    Object execute(HostingAccount account,HostingScope scope,HostingResource resource,String action,Map<String,Object> body,java.util.function.Function<UUID,HostingResource> parent);
    static UUID localId(UUID scope,UUID parent,String kind,String id){
        return UUID.nameUUIDFromBytes((scope+"|"+parent+"|"+kind+"|"+id).getBytes(java.nio.charset.StandardCharsets.UTF_8));
    }
    static Operation action(String id,String label,boolean destructive,Map<String,Object> template,String hint){return new Operation(id,label,destructive,template,hint);}
    static Map<String,Object> map(Object... pairs){Map<String,Object> m=new LinkedHashMap<>();for(int i=0;i<pairs.length;i+=2)m.put((String)pairs[i],pairs[i+1]);return m;}
}
