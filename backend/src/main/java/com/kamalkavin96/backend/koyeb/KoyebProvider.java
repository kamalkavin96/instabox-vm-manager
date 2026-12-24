package com.kamalkavin96.backend.koyeb;

import com.kamalkavin96.backend.hosting.api.HostingProblem;
import com.kamalkavin96.backend.hosting.client.*;
import com.kamalkavin96.backend.hosting.inventory.*;
import com.kamalkavin96.backend.hosting.security.HostingCrypto;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import java.time.Instant;
import java.util.*;
import java.util.function.Function;
import static com.kamalkavin96.backend.hosting.client.ProviderAdapter.*;
import static com.kamalkavin96.backend.hosting.client.HostingHttp.seg;

@Component
public class KoyebProvider implements ProviderAdapter {
    private final KoyebClient api;private final HostingCrypto crypto;private final HostingHttp http;
    private static final Map<String,String> COLLECTIONS=Map.ofEntries(Map.entry("project","projects"),Map.entry("app","apps"),Map.entry("service","services"),Map.entry("deployment","deployments"),Map.entry("regional-deployment","regional_deployments"),Map.entry("instance","instances"),Map.entry("domain","domains"),Map.entry("secret","secrets"),Map.entry("volume","volumes"),Map.entry("snapshot","snapshots"));
    public KoyebProvider(KoyebClient api,HostingCrypto crypto,HostingHttp http){this.api=api;this.crypto=crypto;this.http=http;}
    public String provider(){return "koyeb";}
    public String token(HostingScope scope){return crypto.decrypt(scope.encryptedToken,scope.id.toString());}
    public Snapshot scan(HostingAccount account,HostingScope scope){
        String token=token(scope);
        String actual=HostingHttp.required(api.currentOrganization(token),"id");
        if(!actual.equals(scope.remoteId))throw new HostingProblem(409,"Koyeb token is scoped to a different organization.");
        List<Remote> rows=new ArrayList<>();Set<String> complete=new HashSet<>();List<String>warnings=new ArrayList<>();Map<String,UUID> ids=new HashMap<>();
        for(String kind:List.of("project","app","service","deployment","regional-deployment","instance","domain","secret","volume","snapshot")){
            String collection=COLLECTIONS.get(kind);
            List<JsonNode> data;
            try{data=api.list(token,"/"+collection,collection);}
            catch(HostingProblem e){
                if(Set.of("app","service","deployment","instance").contains(kind))throw e;
                if(!kind.equals("project")||e.getStatusCode().value()!=404)warnings.add(collection+" unavailable; existing entries retained.");continue;
            }
            // If the project API is unavailable, use the documented organization -> app hierarchy.
            for(JsonNode item:data){
                String remote=HostingHttp.required(item,"id");
                String organization=item.path("organization_id").asText("");
                if(!organization.isBlank()&&!organization.equals(scope.remoteId))throw new HostingProblem(502,"Provider returned another organization's resource.");
                UUID p=switch(kind){
                    case "app"->ids.get("project:"+item.path("project_id").asText(""));
                    case "service","domain"->ids.get("app:"+item.path("app_id").asText(""));
                    case "deployment"->ids.get("service:"+item.path("service_id").asText(""));
                    case "regional-deployment"->ids.get("deployment:"+item.path("deployment_id").asText(""));
                    case "instance"->ids.get("deployment:"+item.path("deployment_id").asText(""));
                    default->null;
                };
                if(p==null&&kind.equals("instance"))p=ids.get("service:"+item.path("service_id").asText(""));
                if(p==null)p=scope.id;
                String name=item.path("name").asText("");
                if(name.isBlank())name=item.path("definition").path("name").asText(remote);
                String status=item.path("status").asText(item.path("state").asText(""));
                var row=new Remote(kind,remote,name,status,p,item);
                rows.add(row);ids.put(kind+":"+remote,localId(scope.id,scope.id,kind,remote));
            }
            complete.add(kind);
        }
        return new Snapshot(rows,complete,warnings);
    }
    private static Operation op(String id,String label,boolean destructive,Map<String,Object> data,String hint){return action(id,label,destructive,data,hint);}
    private static Operation remove(String kind){return op("delete","Delete "+kind,true,Map.of(),"Permanently deletes the remote resource; check dependencies first.");}
    private static Operation edit(String kind,Map<String,Object> body,String hint){return op("edit","Edit "+kind,false,body,hint);}
    private static Operation createApp(){return op("create-app","Create app",false,map("name",""),"An app groups services and domains.");}
    private static Operation createService(){
        return op("create-service","Deploy service",false,map("definition",map("name","", "type","WEB", "docker",map("image","docker.io/library/nginx:alpine"),"regions",List.of("fra"),"instance_types",List.of(map("type","free")),"scalings",List.of(map("min",1,"max",1)),"ports",List.of(map("port",80,"protocol","http")),"routes",List.of(map("path","/","port",80)))),
            "Change image or replace docker with git, set regions, instance type, env, ports, routing, volumes, config files and health checks. Confirm plan and scaling before deployment.");
    }
    private static Operation logs(){return op("logs","Runtime / build logs",false,map("type","runtime"),"Fetch up to 500 recent log records. Use build for build logs.");}
    private static Operation metrics(){return op("metrics","Metrics",false,map("name","CPU_TOTAL_PERCENT"),"CPU_TOTAL_PERCENT or MEM_RSS for the last hour.");}
    public List<Operation> operations(String kind){
        var actions=switch(kind){
            case "scope"->List.of(createApp(),op("create-project","Create project",false,map("name",""),"Only where the organization exposes the project API."),
                    op("create-domain","Create domain",false,map("name",""),"Use the provider domain request schema, including app_id when applicable."),
                    op("create-secret","Create secret",false,map("name","","value",""),"Secret values are not stored by Cloud Manager."),
                    op("create-volume","Create volume",false,map("name","","region","fra","size",1),"Check volume size, availability and billing."),
                    op("catalog-regions","Region catalog",false,Map.of(),"Available deployment regions."),
                    op("catalog-instances","Instance catalog",false,Map.of(),"Available compute types and capacity."));
            case "project"->List.of(createApp(),edit("project",map("name",""),"Use provider project fields."),remove("project"));
            case "app"->List.of(createService(),edit("app",map("name",""),"Change app name."),
                    op("create-domain","Add domain",false,map("name",""),"The selected app is used as app_id."),op("pause","Pause app",true,Map.of(),"Pauses all services in this app."),
                    op("resume","Resume app",false,Map.of(),"Resumes the app."),logs(),remove("app"));
            case "service"->List.of(edit("service",map("definition",map()),"Provide the complete desired DeploymentDefinition, including source, type, routing, region, scaling and env. This creates a revision."),
                    op("pause","Pause service",true,Map.of(),"Stops serving traffic for this service."),op("resume","Resume service",false,Map.of(),"Resumes the service."),op("redeploy","Redeploy",false,Map.of(),"Deploy the currently configured source."),
                    op("get-scale","View scaling",false,Map.of(),"Read current scaling state."),op("set-scale","Set scale",false,map("scalings",List.of(map("min",1,"max",1))),"Use provider scale request schema."),
                    op("reset-scale","Reset scale override",false,Map.of(),"Remove manual scaling override."),logs(),metrics(),remove("service"));
            case "deployment"->List.of(op("cancel","Cancel deployment",true,Map.of(),"Cancel this deployment."),logs());
            case "regional-deployment"->List.of(logs());
            case "instance"->List.of(logs(),metrics());
            case "domain"->List.of(edit("domain",map(),"Use documented PatchDomain fields."),op("refresh-domain","Refresh DNS",false,Map.of(),"Refresh DNS verification."),remove("domain"));
            case "secret"->List.of(remove("secret"));
            case "volume"->List.of(edit("volume",map(),"Use documented UpdateVolume fields."),op("create-snapshot","Create snapshot",false,map("name",""),"Captures this volume."),remove("volume"));
            case "snapshot"->List.of(remove("snapshot"));
            default->List.<Operation>of();
        };
        if(kind.equals("scope")||actions.isEmpty())return actions;
        var all=new ArrayList<>(actions);all.add(op("live-detail","Refresh provider details",false,Map.of(),"Read current provider metadata; sensitive fields redacted."));return all;
    }
    public Object execute(HostingAccount account,HostingScope scope,HostingResource r,String action,Map<String,Object> body,Function<UUID,HostingResource> parent){
        String kind=r==null?"scope":r.kind;
        if(operations(kind).stream().noneMatch(o->o.id().equals(action)))throw new HostingProblem(400,"Unsupported Koyeb operation.");
        String token=token(scope);
        if(!HostingHttp.required(api.currentOrganization(token),"id").equals(scope.remoteId))throw new HostingProblem(409,"Koyeb token scope mismatch.");
        String path=r==null?"":"/"+COLLECTIONS.get(kind)+"/"+seg(r.remoteId);
        Map<String,Object> input=new LinkedHashMap<>(body);
        if(input.containsKey("organization_id"))throw new HostingProblem(400,"Organization scope is selected by the stored token.");
        JsonNode response;
        switch(action){
            case "create-app": if(r!=null)input.put("project_id",r.remoteId);response=api.call(token,"POST","/apps",input);break;
            case "create-project": response=api.call(token,"POST","/projects",input);break;
            case "create-service": input.remove("project_id");input.put("app_id",r.remoteId);response=api.call(token,"POST","/services",input);break;
            case "create-domain": if(r!=null)input.put("app_id",r.remoteId);response=api.call(token,"POST","/domains",input);break;
            case "create-secret": response=api.call(token,"POST","/secrets",input);break;
            case "create-volume": response=api.call(token,"POST","/volumes",input);break;
            case "create-snapshot": input.put("volume_id",r.remoteId);response=api.call(token,"POST","/snapshots",input);break;
            case "edit":
                input.remove("app_id");input.remove("project_id");input.remove("id");
                response=api.call(token,kind.equals("volume")?"POST":kind.equals("domain")?"PATCH":"PUT",path,input);break;
            case "live-detail":response=api.call(token,"GET",path,null);break;
            case "delete":response=api.call(token,"DELETE",path,null);break;
            case "pause","resume","redeploy","cancel":response=api.call(token,"POST",path+"/"+action,input);break;
            case "refresh-domain":response=api.call(token,"POST",path+"/refresh",Map.of());break;
            case "get-scale":response=api.call(token,"GET",path+"/scale",null);break;
            case "set-scale":response=api.call(token,"PUT",path+"/scale",input);break;
            case "reset-scale":response=api.call(token,"DELETE",path+"/scale",null);break;
            case "catalog-regions":response=api.call(token,"GET","/catalog/regions",null);break;
            case "catalog-instances":response=api.call(token,"GET","/catalog/instances",null);break;
            case "logs":{
                String filter=switch(kind){case "app"->"app_id";case "service"->"service_id";case "deployment"->"deployment_id";case "regional-deployment"->"regional_deployment_id";case "instance"->"instance_ids";default->throw new HostingProblem(400,"Logs unavailable.");};
                String type=Objects.toString(input.get("type"),"runtime");
                if(!Set.of("runtime","build").contains(type))throw new HostingProblem(400,"Invalid log type.");
                String raw=api.raw(token,"GET","/streams/logs/query"+HostingHttp.query(Map.of(filter,r.remoteId,"type",type,"limit","500","start",Instant.now().minusSeconds(3600).toString())),null);
                return Map.of("text",raw);
            }
            case "metrics":{
                String name=Objects.toString(input.get("name"),"CPU_TOTAL_PERCENT");
                if(!Set.of("CPU_TOTAL_PERCENT","MEM_RSS").contains(name))throw new HostingProblem(400,"Select CPU_TOTAL_PERCENT or MEM_RSS.");
                String raw=api.raw(token,"GET","/streams/metrics"+HostingHttp.query(Map.of(kind.equals("service")?"service_id":"instance_id",r.remoteId,"name",name,"start",Instant.now().minusSeconds(3600).toString(),"end",Instant.now().toString(),"step","60s")),null);
                return Map.of("text",raw);
            }
            default:throw new HostingProblem(400,"Unsupported Koyeb operation.");
        }
        return http.sanitize(response);
    }
}
