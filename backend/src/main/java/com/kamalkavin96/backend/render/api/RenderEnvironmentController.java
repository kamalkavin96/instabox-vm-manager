package com.kamalkavin96.backend.render.api;

import com.kamalkavin96.backend.render.client.RenderClient;
import com.kamalkavin96.backend.render.inventory.*;
import com.kamalkavin96.backend.render.sync.RenderCoordinator;
import org.springframework.web.bind.annotation.*;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import java.util.*;

@RestController
@RequestMapping("/api/v1/render/resources/{id}")
public class RenderEnvironmentController {
    private final RenderInventory inventory;
    private final RenderClient api;
    private final ObjectMapper mapper;
    private final RenderCoordinator coordinator;
    public RenderEnvironmentController(RenderInventory inventory,RenderClient api,ObjectMapper mapper,RenderCoordinator coordinator){
        this.inventory=inventory;this.api=api;this.mapper=mapper;this.coordinator=coordinator;
    }
    public record Entry(String key,boolean hasValue){}
    public record Value(String value){}
    public record Link(String serviceId){}
    private RenderResource resource(UUID id){
        var r=inventory.resource(id);
        if(!Set.of("SERVICE","ENV_GROUP").contains(r.kind))throw new RenderProblem(400,"Environment configuration is unavailable for this resource");
        return r;
    }
    private String path(RenderResource r,String category){
        if(!Set.of("env-vars","secret-files").contains(category))throw new RenderProblem(400,"Invalid configuration category");
        return RenderKind.parse(r.kind).path+"/"+RenderClient.segment(r.remoteId)+"/"+category;
    }
    private List<JsonNode> entries(RenderResource r,String category){
        String key=inventory.key(r.ownerId);
        if(r.kind.equals("SERVICE"))return api.list(key,path(r,category),Map.of());
        var group=RenderClient.unwrap(api.get(key,"/env-groups/"+RenderClient.segment(r.remoteId),Map.of()));
        var array=group.path(category.equals("env-vars")?"envVars":"secretFiles");
        var result=new ArrayList<JsonNode>();if(array.isArray())array.forEach(result::add);return result;
    }
    private JsonNode unwrap(JsonNode n,String category){String wrapper=category.equals("env-vars")?"envVar":"secretFile";return n.path(wrapper).isObject()?n.path(wrapper):n;}
    private String field(String category){return category.equals("env-vars")?"value":"content";}
    private String name(JsonNode n,String category){return category.equals("env-vars")?RenderInventory.str(n,"key"):RenderInventory.first(RenderInventory.str(n,"name"),RenderInventory.str(n,"filename"));}
    @GetMapping("/configuration/{category}")
    public List<Entry> list(@PathVariable UUID id,@PathVariable String category){
        var r=resource(id);path(r,category);
        var rows=new ArrayList<Entry>();
        for(var raw:entries(r,category)){var n=unwrap(raw,category);var key=name(n,category);if(key!=null)rows.add(new Entry(key,n.hasNonNull(field(category))));}
        rows.sort(Comparator.comparing(Entry::key));return rows;
    }
    @GetMapping("/configuration/{category}/{entry}")
    public Value reveal(@PathVariable UUID id,@PathVariable String category,@PathVariable String entry){
        var r=resource(id);path(r,category);RenderClient.segment(entry);
        var n=unwrap(api.get(inventory.key(r.ownerId),path(r,category)+"/"+RenderClient.segment(entry),Map.of()),category);
        if(n.hasNonNull(field(category)))return new Value(n.path(field(category)).asText());
        throw new RenderProblem(404,"Value not available from Render");
    }
    @PutMapping("/configuration/{category}/{entry}")
    public Map<String,Boolean> set(@PathVariable UUID id,@PathVariable String category,@PathVariable String entry,@RequestBody Value input){
        if(entry==null||entry.isBlank()||entry.length()>256||entry.contains("..")||entry.contains("/")||entry.contains("\\"))throw new RenderProblem(400,"Invalid configuration entry name");
        if(input.value()==null||input.value().length()>65536)throw new RenderProblem(400,"Value must be at most 65536 characters");
        return coordinator.workspace(resource(id).ownerId,()->{var r=resource(id);var body=mapper.createObjectNode().put(field(category),input.value());api.call(inventory.key(r.ownerId),"PUT",path(r,category)+"/"+RenderClient.segment(entry),Map.of(),body);return Map.of("saved",true);});
    }
    @DeleteMapping("/configuration/{category}/{entry}")
    public Map<String,Boolean> delete(@PathVariable UUID id,@PathVariable String category,@PathVariable String entry){
        return coordinator.workspace(resource(id).ownerId,()->{var r=resource(id);api.call(inventory.key(r.ownerId),"DELETE",path(r,category)+"/"+RenderClient.segment(entry),Map.of(),null);return Map.of("deleted",true);});
    }
    public record GroupLink(String id,String name,String aliasName,String remoteId,boolean linked){}
    private Set<String> linked(JsonNode group){
        var result=new HashSet<String>();
        for(var item:group.path("serviceLinks")){String remote=RenderInventory.first(RenderInventory.str(item,"id"),RenderInventory.str(item,"serviceId"),RenderInventory.str(item.path("service"),"id"),item.isTextual()?item.asText():null);if(remote!=null)result.add(remote);}
        return result;
    }
    @GetMapping("/environment-links")
    public List<GroupLink> links(@PathVariable UUID id){
        var r=resource(id);var output=new ArrayList<GroupLink>();String key=inventory.key(r.ownerId);
        if(r.kind.equals("ENV_GROUP")){
            var linked=linked(RenderClient.unwrap(api.get(key,"/env-groups/"+RenderClient.segment(r.remoteId),Map.of())));
            for(var s:inventory.ownerResources(r.ownerId))if(s.kind.equals("SERVICE")&&s.syncStatus.equals("SYNCED")&&(r.environmentId==null||Objects.equals(r.environmentId,s.environmentId)))output.add(new GroupLink(s.id.toString(),s.name,s.aliasName,s.remoteId,linked.contains(s.remoteId)));
        }else{
            for(var g:inventory.ownerResources(r.ownerId))if(g.kind.equals("ENV_GROUP")&&g.syncStatus.equals("SYNCED")&&(g.environmentId==null||Objects.equals(g.environmentId,r.environmentId))){
                var linked=linked(RenderClient.unwrap(api.get(key,"/env-groups/"+RenderClient.segment(g.remoteId),Map.of())));
                output.add(new GroupLink(g.id.toString(),g.name,g.aliasName,g.remoteId,linked.contains(r.remoteId)));
            }
        }
        return output;
    }
    @PutMapping("/environment-links/{otherId}")
    public Map<String,Boolean> link(@PathVariable UUID id,@PathVariable UUID otherId){return changeLink(id,otherId,true);}
    @DeleteMapping("/environment-links/{otherId}")
    public Map<String,Boolean> unlink(@PathVariable UUID id,@PathVariable UUID otherId){return changeLink(id,otherId,false);}
    private Map<String,Boolean> changeLink(UUID id,UUID otherId,boolean link){
        return coordinator.workspace(resource(id).ownerId,()->{
            var a=resource(id);var b=resource(otherId);
            var group=a.kind.equals("ENV_GROUP")?a:b;var service=a.kind.equals("SERVICE")?a:b;
            if(!group.kind.equals("ENV_GROUP")||!service.kind.equals("SERVICE")||!group.ownerId.equals(service.ownerId)||(group.environmentId!=null&&!Objects.equals(group.environmentId,service.environmentId)))throw new RenderProblem(400,"Service and group must belong to a compatible workspace/environment");
            api.call(inventory.key(group.ownerId),link?"POST":"DELETE","/env-groups/"+RenderClient.segment(group.remoteId)+"/services/"+RenderClient.segment(service.remoteId),Map.of(),null);
            return Map.of("linked",link);
        });
    }
}
