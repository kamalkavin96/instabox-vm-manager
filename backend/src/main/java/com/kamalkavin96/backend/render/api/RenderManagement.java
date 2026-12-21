package com.kamalkavin96.backend.render.api;

import com.kamalkavin96.backend.render.inventory.*;
import com.kamalkavin96.backend.render.client.RenderClient;
import com.kamalkavin96.backend.render.sync.*;
import org.springframework.stereotype.Service;
import tools.jackson.databind.*;
import tools.jackson.databind.node.ObjectNode;
import java.time.Instant;
import java.util.*;
import java.util.function.Supplier;
import static com.kamalkavin96.backend.render.client.RenderClient.segment;
import static com.kamalkavin96.backend.render.inventory.RenderInventory.*;

@Service
public class RenderManagement {
    private final RenderInventory inventory;
    private final RenderClient api;
    private final ObjectMapper mapper;
    private final RenderCoordinator coordinator;
    private final RenderActivityRepository activity;
    public RenderManagement(RenderInventory inventory,RenderClient api,ObjectMapper mapper,RenderCoordinator coordinator,RenderActivityRepository activity){
        this.inventory=inventory;this.api=api;this.mapper=mapper;this.coordinator=coordinator;this.activity=activity;
    }
    public List<RenderActivity> activity(){return activity.findTop100ByOrderByCreatedAtDesc();}
    public record Create(String kind,UUID workspaceId,UUID projectId,UUID environmentId,UUID serviceId,JsonNode body,boolean confirmed,String aliasName){}
    public record Change(JsonNode body,String confirmation){}
    public record Execute(String childId,JsonNode body,Map<String,String> query,String confirmation){}
    public record Result(boolean accepted,String message,UUID resourceId,JsonNode data){}
    private ObjectNode object(JsonNode n){
        if(n==null||!n.isObject())throw new RenderProblem(400,"Request body must be a JSON object");
        return (ObjectNode)n.deepCopy();
    }
    private RenderResource require(UUID id,RenderKind kind,String owner){
        if(id==null)throw new RenderProblem(400,"Parent resource is required");
        var r=inventory.resource(id);
        if(!r.kind.equals(kind.name())||(owner!=null&&!r.ownerId.equals(owner)))throw new RenderProblem(400,"Invalid parent resource or workspace mismatch");
        if(!"SYNCED".equals(r.syncStatus))throw new RenderProblem(409,"Parent resource is not synchronized");
        return r;
    }
    public record ChildCreate(String kind,UUID environmentId,JsonNode body,boolean confirmed,String aliasName){}
    public Result createChild(UUID parentId,ChildCreate req){
        var parent=inventory.resource(parentId);
        var kind=RenderKind.parse(req.kind());
        var ws=inventory.workspace(parent.ownerId);
        UUID project=null,env=null;
        if(parent.kind.equals("WORKSPACE")){
            if(!Set.of(RenderKind.PROJECT,RenderKind.ENV_GROUP,RenderKind.REGISTRY,RenderKind.WEBHOOK).contains(kind))throw new RenderProblem(400,"Create services and databases inside a project");
        }else if(parent.kind.equals("PROJECT")){
            project=parent.id;
            if(kind!=RenderKind.ENVIRONMENT&&!kind.compute()&&kind!=RenderKind.ENV_GROUP)throw new RenderProblem(400,"Unsupported project resource");
            if(kind!=RenderKind.ENVIRONMENT)env=req.environmentId();
        }else if(parent.kind.equals("ENVIRONMENT")){
            if(!kind.compute()&&kind!=RenderKind.ENV_GROUP)throw new RenderProblem(400,"Unsupported environment resource");
            env=parent.id;
            project=inventory.ownerResources(parent.ownerId).stream().filter(x->x.kind.equals("PROJECT")&&x.remoteId.equals(parent.projectId)).map(x->x.id).findFirst().orElseThrow(()->new RenderProblem(409,"Synchronize the parent project first"));
        }else throw new RenderProblem(400,"Invalid parent resource");
        return create(new Create(req.kind(),ws.id,project,env,null,req.body(),req.confirmed(),req.aliasName()));
    }
    public Result create(Create req){
        return coordinator.workspace(inventory.resource(req.workspaceId()).ownerId,()->{
            if(!req.confirmed())throw new RenderProblem(400,"Creation confirmation required");
            RenderKind kind=RenderKind.parse(req.kind());
            if(!Set.of(RenderKind.PROJECT,RenderKind.ENVIRONMENT,RenderKind.SERVICE,RenderKind.POSTGRES,RenderKind.KEY_VALUE,RenderKind.ENV_GROUP,RenderKind.REGISTRY,RenderKind.WEBHOOK,RenderKind.WORKFLOW).contains(kind))
                throw new RenderProblem(400,"Creation is not supported for this resource type");
            var ws=require(req.workspaceId(),RenderKind.WORKSPACE,null);
            String owner=ws.ownerId;
            var project=req.projectId()==null?null:require(req.projectId(),RenderKind.PROJECT,owner);
            var env=req.environmentId()==null?null:require(req.environmentId(),RenderKind.ENVIRONMENT,owner);
            var service=req.serviceId()==null?null:require(req.serviceId(),RenderKind.SERVICE,owner);
            if(project!=null&&env!=null&&!project.remoteId.equals(env.projectId))throw new RenderProblem(400,"Environment does not belong to selected project");
            if(kind==RenderKind.ENVIRONMENT&&project==null)throw new RenderProblem(400,"Project is required");
            if(kind==RenderKind.DISK&&service==null)throw new RenderProblem(400,"Service is required for disk attachment");
            if((kind.compute()||kind==RenderKind.ENV_GROUP)&&project!=null&&env==null)throw new RenderProblem(400,"Select an environment for the project");
            if(service!=null&&kind!=RenderKind.DISK)throw new RenderProblem(400,"Unexpected service selection");
            ObjectNode body=object(req.body());body.remove("id");body.remove("ownerId");body.remove("projectId");body.remove("environmentId");body.remove("serviceId");
            if(kind!=RenderKind.ENVIRONMENT&&kind!=RenderKind.DISK)body.put("ownerId",owner);
            if(kind==RenderKind.ENVIRONMENT)body.put("projectId",project.remoteId);
            if(kind==RenderKind.SERVICE&&body.path("image").isObject())((ObjectNode)body.path("image")).put("ownerId",owner);
            if(kind==RenderKind.DISK)body.put("serviceId",service.remoteId);
            if(env!=null&&kind!=RenderKind.WORKFLOW&&(kind.compute()||kind==RenderKind.ENV_GROUP))body.put("environmentId",env.remoteId);
            if(kind==RenderKind.PROJECT&&(!body.path("environments").isArray()||body.path("environments").isEmpty()))throw new RenderProblem(400,"A project requires at least one environment");
            required(str(body,"name"),"Resource name");
            if(kind.compute()&&project==null)throw new RenderProblem(400,"A project is required for compute and databases");
            if(body.has("disk")||body.has("diskId")||body.path("serviceDetails").has("disk")||body.path("serviceDetails").has("diskId"))throw new RenderProblem(400,"Persistent disk creation is disabled");
            if(req.aliasName()!=null&&req.aliasName().length()>160)throw new RenderProblem(400,"Alias must be at most 160 characters");
            return audit(ws,"CREATE "+kind.name(),()->{
                JsonNode result=api.call(inventory.key(owner),"POST",kind.path,Map.of(),body);
                try{
                    var n=RenderClient.unwrap(result);
                    if(str(n,"id")!=null){
                        boolean attached=true;
                        if(kind==RenderKind.WORKFLOW&&env!=null){
                            try{var attachment=mapper.createObjectNode();attachment.putArray("resourceIds").add(str(n,"id"));
                                api.call(inventory.key(owner),"POST","/environments/"+segment(env.remoteId)+"/resources",Map.of(),attachment);}
                            catch(RenderProblem e){attached=false;}
                        }
                        var r=inventory.upsert(ws.accountId,owner,kind,n,attached&&project!=null?project.remoteId:null,attached&&env!=null?env.remoteId:null,service==null?null:service.remoteId).resource();
                        if(kind.compute()&&req.aliasName()!=null&&!req.aliasName().isBlank()){r.aliasName=req.aliasName().trim();inventory.saveResource(r);}
                        return new Result(true,attached?"Resource creation accepted; refresh the parent inventory":"Workflow created, but environment attachment failed. Check Render Dashboard before retrying.",r.id,null);
                    }
                }catch(RuntimeException ignored){}
                return new Result(true,"Render accepted creation; run workspace synchronization to discover the resource",null,null);
            });
        });
    }
    public Result update(UUID id,Change change){
        return coordinator.workspace(inventory.resource(id).ownerId,()->{
            var r=inventory.resource(id);RenderKind kind=RenderKind.parse(r.kind);
            if(kind==RenderKind.DISK)throw new RenderProblem(400,"Persistent disk management is disabled");
            if(kind==RenderKind.WORKSPACE)throw new RenderProblem(400,"Edit workspace in Render Dashboard");
            if(!r.name.equals(change.confirmation()))throw new RenderProblem(400,"Type the resource name to confirm");
            ObjectNode body=object(change.body());
            for(String field:List.of("id","ownerId","projectId","environmentId","serviceId"))body.remove(field);
            if(body.has("disk")||body.has("diskId")||body.path("serviceDetails").has("disk")||body.path("serviceDetails").has("diskId"))throw new RenderProblem(400,"Persistent disk management is disabled");
            return audit(r,"UPDATE",()->{
                api.call(inventory.key(r.ownerId),"PATCH",kind.path+"/"+segment(r.remoteId),Map.of(),body);
                refreshAfterWrite(r);
                return new Result(true,"Update accepted; synchronize to confirm current provider state",r.id,null);
            });
        });
    }
    public Result delete(UUID id,String confirmation){
        return coordinator.workspace(inventory.resource(id).ownerId,()->{
            var r=inventory.resource(id);var kind=RenderKind.parse(r.kind);
            if(!r.name.equals(confirmation))throw new RenderProblem(400,"Type the resource name to confirm deletion");
            if(kind==RenderKind.DISK)throw new RenderProblem(400,"Persistent disk management is disabled");
            if(kind==RenderKind.WORKSPACE)throw new RenderProblem(400,"Use Disconnect to remove a workspace locally");
            if(kind==RenderKind.PROJECT||kind==RenderKind.ENVIRONMENT){
                long children=inventory.ownerResources(r.ownerId).stream().filter(s->!s.id.equals(r.id)&&!s.kind.equals("ENVIRONMENT")&&!s.syncStatus.equals("UNAVAILABLE")&&(kind==RenderKind.PROJECT?Objects.equals(r.remoteId,s.projectId):Objects.equals(r.remoteId,s.environmentId))).count();
                if(children>0)throw new RenderProblem(409,"Move or delete child resources before deletion. Synchronize the project first.");
            }
            return audit(r,"DELETE",()->{
                api.call(inventory.key(r.ownerId),"DELETE",kind.path+"/"+segment(r.remoteId),Map.of(),null);
                r.syncStatus="UNAVAILABLE";r.status="DELETION_REQUESTED";inventory.saveResource(r);
                return new Result(true,"Render accepted deletion; the record is marked unavailable",r.id,null);
            });
        });
    }
    public JsonNode execute(UUID id,String opId,Execute req){
        var r=inventory.resource(id);var op=RenderOperations.find(r,opId);
        if(op.method().equals("GET"))return invoke(r,op,req);
        return coordinator.workspace(r.ownerId,()->{
            var current=inventory.resource(id);
            if(op.dangerous()&&!current.name.equals(req.confirmation()))throw new RenderProblem(400,"Type the resource name to confirm");
            if(!op.dangerous()&&!"CONFIRM".equals(req.confirmation()))throw new RenderProblem(400,"Confirm the operation");
            return audit(current,op.label(),()->{
                JsonNode result=invoke(current,op,req);
                refreshAfterWrite(current);
                return result;
            });
        });
    }
    private JsonNode invoke(RenderResource r,RenderOperations.Operation op,Execute req){
        String path=op.path().replace("{id}",segment(r.remoteId));
        if(op.child()){
            String child=required(req.childId(),"Child resource identifier");
            if(op.label().equals("Link service")||op.label().equals("Unlink service")){
                boolean found=inventory.ownerResources(r.ownerId).stream().anyMatch(x->x.kind.equals("SERVICE")&&x.remoteId.equals(child)&&x.syncStatus.equals("SYNCED"));
                if(!found)throw new RenderProblem(400,"Select a synchronized service in the same workspace");
            }
            path=path.replace("{child}",segment(child));
        }
        var query=new LinkedHashMap<String,String>();
        if(req.query()!=null){var allowed=Arrays.asList(op.queryKeys().split(","));
            req.query().forEach((k,v)->{if(!allowed.contains(k)||v==null||v.length()>500)throw new RenderProblem(400,"Unsupported operation query parameter");query.put(k,v);});}
        if(path.equals("/logs")){query.put("ownerId",r.ownerId);query.put("resource",r.remoteId);query.putIfAbsent("limit","100");}
        if(path.startsWith("/metrics/"))query.put("resource",r.remoteId);
        if(path.equals("/dedicated-ips")||path.equals("/maintenance"))query.put("ownerId",r.ownerId);
        if(path.equals("/tasks")||path.equals("/task-runs")){query.put("ownerId",r.ownerId);query.put("workflowId",r.remoteId);}
        JsonNode body=null;
        if(!op.method().equals("GET")&&!op.template().isEmpty()){
            body=req.body();
            if(body==null||(!body.isObject()&&!body.isArray()))throw new RenderProblem(400,"Operation requires a JSON body");
            if(body.toString().length()>1_000_000)throw new RenderProblem(400,"Request body exceeds size limit");
        }
        return api.call(inventory.key(r.ownerId),op.method(),path,query,body);
    }
    public Result move(UUID resourceId,UUID environmentId,String confirmation){
        return coordinator.workspace(inventory.resource(resourceId).ownerId,()->{
            var r=inventory.resource(resourceId);var env=require(environmentId,RenderKind.ENVIRONMENT,r.ownerId);
            if(r.projectId!=null&&!Objects.equals(r.projectId,env.projectId))throw new RenderProblem(400,"Destination environment must be within the existing project");
            if(!RenderKind.parse(r.kind).compute()&&!r.kind.equals("ENV_GROUP"))throw new RenderProblem(400,"Resource cannot be moved");
            if(!r.name.equals(confirmation))throw new RenderProblem(400,"Type the resource name to confirm");
            return audit(r,"MOVE",()->{
                ObjectNode body=mapper.createObjectNode();body.putArray("resourceIds").add(r.remoteId);
                api.call(inventory.key(r.ownerId),"POST","/environments/"+segment(env.remoteId)+"/resources",Map.of(),body);
                refreshAfterWrite(r);
                return new Result(true,"Move requested; synchronize the destination project",r.id,null);
            });
        });
    }
    private void refreshAfterWrite(RenderResource r){
        try{
            var kind=RenderKind.parse(r.kind);
            inventory.upsert(r.accountId,r.ownerId,kind,api.get(inventory.key(r.ownerId),kind.path+"/"+segment(r.remoteId),Map.of()),kind==RenderKind.ENVIRONMENT?r.projectId:null,null,null);
        }catch(RuntimeException ignored){r.syncStatus="PENDING";inventory.saveResource(r);}
    }
    private <T> T audit(RenderResource r,String action,Supplier<T> work){
        var event=new RenderActivity();event.accountId=r.accountId;event.ownerId=r.ownerId;event.resourceId=r.remoteId;event.action=action;event.status="REQUESTED";activity.save(event);
        try{T value=work.get();event.status="ACCEPTED";activity.save(event);return value;}
        catch(RuntimeException e){event.status="FAILED_OR_UNKNOWN";activity.save(event);throw e;}
    }
}
