package com.kamalkavin96.backend.vercel.api;

import com.kamalkavin96.backend.vercel.client.VercelClient;
import com.kamalkavin96.backend.vercel.inventory.*;
import com.kamalkavin96.backend.vercel.security.VercelCrypto;
import com.kamalkavin96.backend.vercel.sync.VercelSyncService;
import org.springframework.stereotype.Service;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.node.ObjectNode;
import java.util.*;
import static com.kamalkavin96.backend.vercel.client.VercelClient.segment;

@Service
public class VercelManagement {
    private final VercelInventory inventory;
    private final VercelClient client;
    private final VercelSyncService sync;
    private final VercelCrypto crypto;
    private final ObjectMapper mapper;
    public VercelManagement(VercelInventory inventory,VercelClient client,VercelSyncService sync,VercelCrypto crypto,ObjectMapper mapper){
        this.inventory=inventory;this.client=client;this.sync=sync;this.crypto=crypto;this.mapper=mapper;
    }
    public record Result(String message,String warning){}
    public record Create(UUID parentId,VercelKind kind,String name,String slug,String repository,String gitProvider,
                         String target,String value,String envType,String deploymentId,String html){}
    public record Change(String name,String value){}
    public record Action(String action,String confirmation){}
    public record AccountUpdate(Boolean enabled){}
    public VercelAccount updateAccount(UUID id,AccountUpdate req){
        return sync.exclusive(()->{
            var a=inventory.account(id);
            if(req.enabled()!=null)a.enabled=req.enabled();
            inventory.saveAccountStatus(a);
            return a;
        });
    }
    private static String require(String value,int max,String label){
        if(value==null||value.isBlank()||value.length()>max)throw new VercelProblem(400,label+" is required (maximum "+max+" characters)");
        return value;
    }
    private static void confirm(String expected,String supplied){
        if(!expected.equals(supplied))throw new VercelProblem(400,"Confirmation must match the resource name");
    }
    private static String tokenValue(String token){
        token=require(token,4096,"Access token").trim();
        if(token.chars().anyMatch(Character::isWhitespace))throw new VercelProblem(400,"Invalid access token");
        return token;
    }
    public VercelAccount connect(UUID existing,String raw){
        return sync.exclusive(()->{
            String token=tokenValue(raw);
            var a=existing==null?new VercelAccount():inventory.account(existing);
            inventory.profile(a,client.get(token,"/v2/user",Map.of()).path("user"));
            // Validate team discovery before storing. Account names are derived from provider identity.
            client.pages(token,"/v2/teams",Map.of(),"teams");
            a.syncStatus="PENDING";
            return inventory.saveAccount(a,crypto.encrypt(token,a.id.toString()));
        });
    }
    public Result disconnect(UUID id,String confirmation){
        return sync.exclusive(()->{
            var a=inventory.account(id);confirm(a.name,confirmation);inventory.deleteAccount(id);
            return new Result("Account disconnected; remote resources were not deleted",null);
        });
    }
    private VercelResource active(UUID id){
        if(id==null)throw new VercelProblem(400,"Select a parent resource");
        var r=inventory.resource(id);
        if("MISSING".equals(r.syncStatus))throw new VercelProblem(409,"Resource is missing from the last inventory; sync before making changes");
        return r;
    }
    private static String projectPath(VercelResource project){return "/v9/projects/"+segment(project.remoteId);}
    private static String byKind(VercelResource r){
        return switch(r.kind){
            case TEAM->"/v1/teams/"+segment(r.remoteId);
            case PROJECT->projectPath(r);
            case DEPLOYMENT->"/v13/deployments/"+segment(r.remoteId);
            case DOMAIN->"/v9/projects/"+segment(r.projectId)+"/domains/"+segment(r.remoteId);
            case ENVIRONMENT->"/v9/projects/"+segment(r.projectId)+"/env/"+segment(r.remoteId);
        };
    }
    private Result refresh(VercelAccount a,VercelResource parent,VercelKind kind,String token,String message){
        try{
            for(var row:sync.children(token,parent,kind))inventory.upsert(a,parent,kind,row);
            return new Result(message,null);
        }catch(RuntimeException ex){
            return new Result(message,"Vercel accepted the operation, but inventory refresh failed. Use Sync before retrying.");
        }
    }
    public Result create(Create req){
        if(req==null||req.kind()==null||req.parentId()==null)throw new VercelProblem(400,"Resource kind and parent required");
        return sync.exclusive(()->{
            VercelKind kind=req.kind();
            VercelResource parent=kind==VercelKind.TEAM?null:active(req.parentId());
            if(parent!=null&&parent.kind!=kind.parent())throw new VercelProblem(400,"Selected parent is not valid for this resource");
            var a=inventory.account(parent==null?req.parentId():parent.accountId);
            String token=sync.token(a.id);
            Map<String,String> q=parent==null?Map.of():sync.scope(parent);
            ObjectNode body=mapper.createObjectNode();
            String path;
            switch(kind){
                case TEAM->{
                    path="/v1/teams";body.put("slug",require(req.slug(),100,"Team slug"));
                    if(req.name()!=null&&!req.name().isBlank())body.put("name",require(req.name(),100,"Team name"));
                }
                case PROJECT->{
                    path="/v11/projects";body.put("name",require(req.name(),100,"Project name"));
                    if(req.repository()!=null&&!req.repository().isBlank()){
                        String type=require(req.gitProvider(),20,"Git provider");
                        if(!Set.of("github","gitlab","bitbucket").contains(type))throw new VercelProblem(400,"Unsupported Git provider");
                        body.putObject("gitRepository").put("type",type).put("repo",require(req.repository(),512,"Repository"));
                    }
                }
                case DEPLOYMENT->{
                    path="/v13/deployments";
                    body.put("name",parent.name);body.put("project",parent.remoteId);
                    if("production".equals(req.target()))body.put("target","production");
                    else if(!"preview".equals(req.target()))throw new VercelProblem(400,"Select preview or production");
                    if(req.deploymentId()!=null&&!req.deploymentId().isBlank()){
                        String source=segment(req.deploymentId());
                        boolean exists=inventory.find(parent.id,VercelKind.DEPLOYMENT,source).filter(r->!"MISSING".equals(r.syncStatus)).isPresent();
                        if(!exists)throw new VercelProblem(400,"Source deployment must belong to the selected project; sync first");
                        body.put("deploymentId",source);
                    }else{
                        String html=require(req.html(),200000,"HTML source or existing deployment ID");
                        body.putArray("files").addObject().put("file","index.html").put("data",html);
                        body.putObject("projectSettings").putNull("framework");
                    }
                }
                case DOMAIN->{
                    path="/v10/projects/"+segment(parent.remoteId)+"/domains";body.put("name",require(req.name(),253,"Domain name"));
                }
                case ENVIRONMENT->{
                    path="/v10/projects/"+segment(parent.remoteId)+"/env";
                    String name=require(req.name(),256,"Variable key");
                    if(!name.matches("[A-Za-z_][A-Za-z0-9_]*"))throw new VercelProblem(400,"Invalid environment variable key");
                    String target=require(req.target(),20,"Target environment");
                    if(!Set.of("production","preview","development").contains(target))throw new VercelProblem(400,"Invalid environment target");
                    String type=require(req.envType(),20,"Variable type");
                    if(!Set.of("encrypted","sensitive","plain").contains(type)||("development".equals(target)&&"sensitive".equals(type)))throw new VercelProblem(400,"Invalid variable type for this environment");
                    if(req.value()==null||req.value().length()>65536)throw new VercelProblem(400,"Environment variable value is required (maximum 65536 characters)");
                    body.put("key",name);body.put("value",req.value());body.put("type",type);body.putArray("target").add(target);
                }
                default->throw new VercelProblem(400,"Unsupported kind");
            }
            JsonNode result=client.call(token,"POST",path,q,body);
            if(kind==VercelKind.ENVIRONMENT&&result.path("failed").isArray()&&!result.path("failed").isEmpty())
                throw new VercelProblem(422,"Vercel did not create the environment variable. Check for duplicate keys and target restrictions.");
            return refresh(a,parent,kind,token,"Resource created");
        });
    }
    public Result delete(UUID id,String confirmation){
        return sync.exclusive(()->{
            var r=active(id);confirm(r.name,confirmation);
            String token=sync.token(r.accountId);
            client.call(token,"DELETE",byKind(r),r.kind==VercelKind.TEAM?Map.of():sync.scope(r),null);
            inventory.deleteTree(r.id);
            return new Result("Resource deleted from Vercel and local inventory",null);
        });
    }
    public Result update(UUID id,Change change){
        return sync.exclusive(()->{
            var r=active(id);var a=inventory.account(r.accountId);
            String token=sync.token(a.id);var body=mapper.createObjectNode();
            String path;
            switch(r.kind){
                case TEAM->{path="/v2/teams/"+segment(r.remoteId);body.put("name",require(change.name(),100,"Team name"));}
                case PROJECT->{path=projectPath(r);body.put("name",require(change.name(),100,"Project name"));}
                case ENVIRONMENT->{
                    path=byKind(r);
                    if(change.value()==null||change.value().length()>65536)throw new VercelProblem(400,"Enter replacement value");
                    body.put("value",change.value());
                }
                default->throw new VercelProblem(400,"This resource cannot be edited");
            }
            client.call(token,"PATCH",path,r.kind==VercelKind.TEAM?Map.of():sync.scope(r),body);
            return refresh(a,r.kind==VercelKind.TEAM?null:inventory.resource(r.parentId),r.kind,token,"Resource updated");
        });
    }
    public Result action(UUID id,Action request){
        return sync.exclusive(()->{
            var r=active(id);var a=inventory.account(r.accountId);
            String token=sync.token(a.id);String method="POST",path;
            switch(require(request.action(),30,"Action")){
                case "pause","unpause"->{
                    if(r.kind!=VercelKind.PROJECT)throw new VercelProblem(400,"Only projects support pause");
                    confirm(r.name,request.confirmation());
                    path="/v1/projects/"+segment(r.remoteId)+"/"+request.action();
                }
                case "cancel"->{
                    if(r.kind!=VercelKind.DEPLOYMENT)throw new VercelProblem(400,"Only deployments can be canceled");
                    confirm(r.name,request.confirmation());method="PATCH";path="/v12/deployments/"+segment(r.remoteId)+"/cancel";
                }
                case "promote","rollback"->{
                    if(r.kind!=VercelKind.DEPLOYMENT||!"production".equals(r.target)||!"READY".equals(r.status))
                        throw new VercelProblem(400,"Select a READY production deployment");
                    confirm(r.name,request.confirmation());
                    path=("promote".equals(request.action())?"/v10/projects/":"/v1/projects/")
                        +segment(r.projectId)+"/"+request.action()+"/"+segment(r.remoteId);
                }
                case "verify"->{
                    if(r.kind!=VercelKind.DOMAIN)throw new VercelProblem(400,"Only domains support verification");
                    path=byKind(r)+"/verify";
                }
                default->throw new VercelProblem(400,"Unsupported action");
            }
            client.call(token,method,path,sync.scope(r),null);
            return refresh(a,inventory.resource(r.parentId),r.kind,token,"Operation accepted");
        });
    }
    public List<Map<String,String>> events(UUID id){
        var r=inventory.resource(id);
        if(r.kind!=VercelKind.DEPLOYMENT)throw new VercelProblem(400,"Build events are available for deployments only");
        JsonNode response=client.get(sync.token(r.accountId),"/v3/deployments/"+segment(r.remoteId)+"/events",Map.of("teamId",r.teamId,"limit","100","follow","0"));
        if(!response.isArray())throw new VercelProblem(502,"Unexpected build events response");
        var result=new ArrayList<Map<String,String>>();
        for(var row:response){
            var text=VercelInventory.str(row,"text");
            if(text.isBlank())text=VercelInventory.str(row.path("payload"),"text");
            result.add(Map.of("type",VercelInventory.str(row,"type"),"text",text,"created",VercelInventory.str(row,"created")));
        }
        return result;
    }
}
