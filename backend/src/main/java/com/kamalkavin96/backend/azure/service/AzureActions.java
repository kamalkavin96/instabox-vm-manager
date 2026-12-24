package com.kamalkavin96.backend.azure.service;
import com.kamalkavin96.backend.azure.api.AzureProblem;
import com.kamalkavin96.backend.azure.client.AzureClient;
import com.kamalkavin96.backend.azure.inventory.*;
import org.springframework.stereotype.Service;
import java.time.Instant;
import java.util.*;
import static com.kamalkavin96.backend.azure.client.AzureClient.*;

@Service
public class AzureActions {
    private final AzureInventory inv;private final AzureTasks tasks;
    public AzureActions(AzureInventory inv,AzureTasks tasks){this.inv=inv;this.tasks=tasks;}
    public record Operation(String id,String label,boolean confirmation,boolean readOnly,Map<String,Object> template,String hint){}
    public record Input(String action,Map<String,Object> body,String confirm){}
    public record Result(Object result,UUID taskId,String status,String message){}
    private static Map<String,Object> map(Object... pairs){Map<String,Object> m=new LinkedHashMap<>();for(int i=0;i<pairs.length;i+=2)m.put((String)pairs[i],pairs[i+1]);return m;}
    private static Operation op(String id,String label,boolean confirm,boolean read,Map<String,Object> input,String hint){return new Operation(id,label,confirm,read,input,hint);}
    public static Map<String,Object> storageTemplate(){
        return map("$schema","https://schema.management.azure.com/schemas/2019-04-01/deploymentTemplate.json#","contentVersion","1.0.0.0","parameters",map("storageName",map("type","string")),"resources",List.of(map("type","Microsoft.Storage/storageAccounts","apiVersion","2023-05-01","name","[parameters('storageName')]","location","[resourceGroup().location]","kind","StorageV2","sku",map("name","Standard_LRS"),"properties",map("allowBlobPublicAccess",false,"minimumTlsVersion","TLS1_2","supportsHttpsTrafficOnly",true))));
    }
    private Map<String,Object> deployBody(){return map("deploymentName","cloud-manager-"+Instant.now().getEpochSecond(),"template",storageTemplate(),"parameters",map("storageName",map("value","replacewithuniquename")));}
    public List<Operation> operations(AzureNode n){
        List<Operation> ops=new ArrayList<>();
        ops.add(op("details","Read live details",false,true,Map.of(),"Read current ARM metadata. Sensitive known fields are redacted."));
        if(!n.availability.equals("PRESENT"))return ops;
        if(!n.kind.equals("deployment")){
            ops.add(op("get-tags","View tags",false,true,Map.of(),"Read tags at this scope."));
            ops.add(op("merge-tags","Add / update tags",false,false,map("tags",map("environment","development")),"Merge selected tags without replacing others."));
            ops.add(op("remove-tags","Remove tags",true,false,map("tags",map("environment","development")),"Remove matching names or name-value pairs."));
        }
        if(n.kind.equals("subscription")){
            ops.add(0,op("create-group","Create resource group",false,false,map("name","","location","eastus"),"Creates a new group. Existing groups are not overwritten."));
            ops.add(op("locations","Available regions",false,true,Map.of(),"List Azure locations for this subscription."));
            ops.add(op("providers","Resource providers",false,true,Map.of(),"List registered providers and available resource types."));
        }else if(n.kind.equals("group")){
            ops.add(0,op("deploy-template","Deploy ARM template",true,false,deployBody(),"Creates or updates resources in Incremental mode. Charges may apply. Replace the example or load your own template."));
            ops.add(op("validate-template","Validate ARM template",false,false,deployBody(),"Validates the template without applying it."));
            ops.add(op("what-if","Preview deployment changes",false,false,deployBody(),"Requests ARM what-if, including asynchronous results."));
            ops.add(op("delete","Delete resource group",true,false,Map.of(),"Permanently deletes this resource group AND all its resources."));
        }else if(n.kind.equals("deployment")){
            ops.add(op("deployment-operations","Deployment operations",false,true,Map.of(),"View resource deployment steps."));
            ops.add(op("cancel","Cancel deployment",true,false,Map.of(),"Cancels the active deployment."));
            ops.add(op("delete","Delete deployment history",true,false,Map.of(),"Removes deployment record, not deployed resources."));
        }else{
            ops.add(op("edit","Edit resource (PATCH)",true,false,map("properties",map()),"Use this resource provider's update schema. Unsupported PATCH operations are rejected by Azure."));
            ops.add(op("metric-definitions","Metric definitions",false,true,Map.of(),"List Azure Monitor metrics supported by this resource."));
            ops.add(op("metrics","Query metrics",false,true,map("metricNames",""),"Comma-separated metric names from definitions, last hour. Some resources require a metric namespace."));
            String type=n.resourceType.toLowerCase(Locale.ROOT);
            if(type.equals("microsoft.storage/storageaccounts")){
                ops.add(0,op("create-container","Create private blob container",false,false,map("name",""),"Creates a private container using Azure Resource Manager; blob contents require separate data-plane permissions."));
            }else if(type.equals("microsoft.compute/virtualmachines")){
                ops.add(op("instance-view","VM runtime status",false,true,Map.of(),"Read power state, agent and disk status."));
                ops.add(op("start","Start VM",false,false,Map.of(),"Starts the VM; compute billing may apply."));
                ops.add(op("deallocate","Stop / deallocate VM",true,false,Map.of(),"Stops and releases compute allocation."));
                ops.add(op("powerOff","Power off VM",true,false,Map.of(),"Stops VM without releasing compute allocation."));
                ops.add(op("restart","Restart VM",true,false,Map.of(),"Restarts the guest."));
                ops.add(op("run-command","Run VM command",true,false,map("commandId","RunShellScript","script",List.of("hostname")),"Non-interactive Azure VM agent command. Use RunPowerShellScript for Windows. Output may contain sensitive data."));
            }else if(type.equals("microsoft.web/sites")||type.equals("microsoft.web/sites/slots")){
                ops.add(op("start","Start app",false,false,Map.of(),"Starts App Service or Function App."));
                ops.add(op("stop","Stop app",true,false,Map.of(),"Stops application traffic."));
                ops.add(op("restart","Restart app",true,false,Map.of(),"Restarts application runtime."));
            }else if(type.equals("microsoft.app/containerapps")){
                ops.add(op("start","Start container app",false,false,Map.of(),"Starts container app."));
                ops.add(op("stop","Stop container app",true,false,Map.of(),"Stops container app."));
            }
            ops.add(op("delete","Delete resource",true,false,Map.of(),"Permanently deletes the remote resource. Review dependencies."));
        }
        return ops;
    }
    private static String string(Map<String,Object> m,String key,int max){return AzureInventory.required(m.get(key) instanceof String s?s:null,key,max);}
    private static Map<?,?> object(Map<String,Object> m,String key){if(!(m.get(key) instanceof Map<?,?> value))throw new AzureProblem(400,"Expected a JSON object for "+key+".");return value;}
    private String version(AzureClient.Session s,AzureNode n){
        return switch(n.kind){case "subscription"->SUB_VERSION;case "group"->RESOURCE_VERSION;case "deployment"->DEPLOY_VERSION;default->n.resourceType.equalsIgnoreCase("Microsoft.Storage/storageAccounts/blobServices/containers")?"2023-05-01":s.apiVersion(n.subscriptionId,n.resourceType);};
    }
    private String lifecycleVersion(AzureNode n){
        String t=n.resourceType.toLowerCase(Locale.ROOT);
        if(t.equals("microsoft.compute/virtualmachines"))return "2024-11-01";
        if(t.startsWith("microsoft.web/sites"))return "2024-11-01";
        if(t.equals("microsoft.app/containerapps"))return "2025-07-01";
        throw new AzureProblem(400,"Lifecycle action unsupported.");
    }
    private record Call(String method,String url,Object body){}
    private Call build(AzureClient.Session s,AzureNode n,String action,Map<String,Object> input){
        String base=path(n.remoteId);
        return switch(action){
            case "details"->new Call("GET",query(base,version(s,n)),null);
            case "get-tags"->new Call("GET",query(base+"/providers/Microsoft.Resources/tags/default",RESOURCE_VERSION),null);
            case "merge-tags","remove-tags"->new Call("PATCH",query(base+"/providers/Microsoft.Resources/tags/default",RESOURCE_VERSION),map("operation",action.equals("merge-tags")?"Merge":"Delete","properties",map("tags",object(input,"tags"))));
            case "locations"->new Call("GET",query(base+"/locations",SUB_VERSION),null);
            case "providers"->new Call("GET",query(base+"/providers",RESOURCE_VERSION),null);
            case "create-group"->{
                String name=string(input,"name",90),location=string(input,"location",120);
                if(!name.matches("[A-Za-z0-9_.()\\-]+")||name.endsWith("."))throw new AzureProblem(400,"Invalid resource group name.");
                String url=query(base+"/resourcegroups/"+segment(name),RESOURCE_VERSION);
                try{s.call("GET",url,null);throw new AzureProblem(409,"Resource group already exists.");}catch(AzureProblem e){if(e.getStatusCode().value()!=404)throw e;}
                yield new Call("PUT",url,map("location",location));
            }
            case "create-container"->{
                String name=string(input,"name",63);
                if(!name.matches("[a-z0-9][a-z0-9-]{1,61}[a-z0-9]")||name.contains("--"))throw new AzureProblem(400,"Container name must be 3–63 lower-case letters, digits or single hyphens.");
                String url=query(base+"/blobServices/default/containers/"+segment(name),"2023-05-01");
                try{s.call("GET",url,null);throw new AzureProblem(409,"Container already exists.");}catch(AzureProblem e){if(e.getStatusCode().value()!=404)throw e;}
                yield new Call("PUT",url,map("properties",map("publicAccess","None")));
            }
            case "deploy-template","validate-template","what-if"->{
                String name=string(input,"deploymentName",64);if(!name.matches("[A-Za-z0-9_.()\\-]+"))throw new AzureProblem(400,"Invalid deployment name.");
                String route=base+"/providers/Microsoft.Resources/deployments/"+segment(name)+(action.equals("validate-template")?"/validate":action.equals("what-if")?"/whatIf":"");
                yield new Call(action.equals("deploy-template")?"PUT":"POST",query(route,DEPLOY_VERSION),map("properties",map("mode","Incremental","template",object(input,"template"),"parameters",object(input,"parameters"))));
            }
            case "deployment-operations"->new Call("GET",query(base+"/operations",DEPLOY_VERSION),null);
            case "cancel"->new Call("POST",query(base+"/cancel",DEPLOY_VERSION),null);
            case "delete"->new Call("DELETE",query(base,version(s,n)),null);
            case "edit"->new Call("PATCH",query(base,version(s,n)),input);
            case "instance-view"->new Call("GET",query(base+"/instanceView",lifecycleVersion(n)),null);
            case "start","stop","restart","deallocate","powerOff"->new Call("POST",query(base+"/"+action,lifecycleVersion(n)),null);
            case "run-command"->{
                String cmd=string(input,"commandId",80);
                if(!Set.of("RunShellScript","RunPowerShellScript").contains(cmd)||!(input.get("script") instanceof List<?> lines)||lines.isEmpty()||lines.size()>500||lines.stream().anyMatch(x->!(x instanceof String v)||v.length()>10000))throw new AzureProblem(400,"Provide a Linux or Windows command script.");
                yield new Call("POST",query(base+"/runCommand",lifecycleVersion(n)),map("commandId",cmd,"script",lines));
            }
            case "metric-definitions"->new Call("GET",query(base+"/providers/Microsoft.Insights/metricDefinitions","2018-01-01"),null);
            case "metrics"->{
                String names=string(input,"metricNames",400),time=Instant.now().minusSeconds(3600)+"/"+Instant.now();
                String url=query(base+"/providers/Microsoft.Insights/metrics","2018-01-01")+"&metricnames="+enc(names)+"&timespan="+enc(time)+"&interval=PT5M";
                if(input.get("metricNamespace") instanceof String ns&&!ns.isBlank())url+="&metricnamespace="+enc(ns);
                yield new Call("GET",url,null);
            }
            default->throw new AzureProblem(400,"Unsupported action.");
        };
    }
    public Result execute(UUID id,Input input){
        var initial=inv.node(id);var lock=inv.lock(initial.accountId);
        if(!lock.tryLock())throw new AzureProblem(409,"Account is synchronizing or busy.");
        try{
            var n=inv.node(id);var operation=operations(n).stream().filter(o->o.id().equals(input.action())).findFirst().orElseThrow(()->new AzureProblem(400,"Unsupported action for this resource."));
            if(operation.confirmation()&&!n.name.equals(input.confirm()))throw new AzureProblem(400,"Type the resource name to confirm.");
            var session=inv.api.session(inv.account(n.accountId));var body=input.body()==null?Map.<String,Object>of():input.body();
            var call=build(session,n,operation.id(),body);
            AzureTask task=operation.readOnly()?null:tasks.begin(n,operation.id());
            try{
                if(Set.of("locations","providers","deployment-operations","metric-definitions").contains(operation.id())){
                    var list=session.list(call.url());return new Result(list.stream().map(inv.api::sanitize).toList(),null,"SUCCEEDED","Provider response received.");
                }
            }catch(RuntimeException e){if(task!=null)tasks.rejected(task,e);throw e;}
            AzureClient.Reply reply;
            try{reply=session.call(call.method(),call.url(),call.body());}catch(RuntimeException e){if(task!=null)tasks.rejected(task,e);throw e;}
            if(task!=null)tasks.accepted(task,reply);
            Object result=Set.of("run-command","get-tags","metrics").contains(operation.id())?inv.api.json.readValue(reply.body().toString(),Object.class):inv.api.sanitize(reply.body());
            return new Result(result,task==null?null:task.id,task==null?"SUCCEEDED":task.status,task==null?"Provider response received.":task.message);
        }finally{lock.unlock();}
    }
}
