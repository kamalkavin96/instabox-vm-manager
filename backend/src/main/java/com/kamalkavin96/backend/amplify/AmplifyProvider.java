package com.kamalkavin96.backend.amplify;

import com.kamalkavin96.backend.hosting.api.HostingProblem;
import com.kamalkavin96.backend.hosting.client.*;
import com.kamalkavin96.backend.hosting.inventory.*;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import java.util.*;
import java.util.function.Function;
import static com.kamalkavin96.backend.hosting.client.ProviderAdapter.*;
import static com.kamalkavin96.backend.hosting.client.HostingHttp.seg;

@Component
public class AmplifyProvider implements ProviderAdapter {
    private final AmplifyClient api;private final HostingHttp http;
    public AmplifyProvider(AmplifyClient api,HostingHttp http){this.api=api;this.http=http;}
    public String provider(){return "amplify";}
    private Remote row(String kind,UUID parent,JsonNode data,String idKey,String nameKey,String statusKey){
        String id=HostingHttp.required(data,idKey);
        return new Remote(kind,id,data.path(nameKey).asText(id),data.path(statusKey).asText(""),parent,data);
    }
    private UUID id(HostingScope s,Remote row){return localId(s.id,row.parent(),row.kind(),row.id());}
    public Snapshot scan(HostingAccount account,HostingScope scope){
        List<Remote> rows=new ArrayList<>();Set<String> complete=new HashSet<>(List.of("app","branch","job","domain","webhook","backend-environment"));List<String>warnings=new ArrayList<>();
        try(var s=api.session(account,scope.remoteId)){
            for(JsonNode a:s.list("/apps","apps",50)){
                Remote app=row("app",scope.id,a,"appId","name","platform");rows.add(app);UUID aid=id(scope,app);String base="/apps/"+seg(app.id());
                for(JsonNode b:s.list(base+"/branches","branches",50)){
                    Remote branch=row("branch",aid,b,"branchName","branchName","stage");rows.add(branch);
                    for(JsonNode j:s.list(base+"/branches/"+seg(branch.id())+"/jobs","jobSummaries",50))rows.add(row("job",id(scope,branch),j,"jobId","jobId","status"));
                }
                optional(rows,complete,warnings,"domain",()->s.list(base+"/domains","domainAssociations",50).stream().map(n->row("domain",aid,n,"domainName","domainName","domainStatus")).toList());
                optional(rows,complete,warnings,"webhook",()->s.list(base+"/webhooks","webhooks",50).stream().map(n->row("webhook",aid,n,"webhookId","branchName","")).toList());
                optional(rows,complete,warnings,"backend-environment",()->s.list(base+"/backendenvironments","backendEnvironments",50).stream().map(n->row("backend-environment",aid,n,"environmentName","environmentName","")).toList());
            }
        }
        return new Snapshot(rows,complete,warnings);
    }
    private void optional(List<Remote> rows,Set<String> complete,List<String>warnings,String kind,java.util.function.Supplier<List<Remote>> task){
        try{rows.addAll(task.get());}catch(HostingProblem e){complete.remove(kind);if(!warnings.contains(kind+" could not be synchronized; existing entries retained."))warnings.add(kind+" could not be synchronized; existing entries retained.");}
    }
    public List<Operation> operations(String kind){
        var actions=switch(kind){
            case "scope"->List.of(action("create-app","Create app",false,map("name","","platform","WEB"),"Optional repository, accessToken, buildSpec, environmentVariables, customRules and tags. For GitHub, authorize Amplify access first."));
            case "app"->List.of(
                action("edit","Edit app",false,map("description",""),"Use documented UpdateApp fields; environmentVariables replaces the map."),
                action("create-branch","Create branch",false,map("branchName","main","enableAutoBuild",true,"stage","PRODUCTION"),"Choose a repository branch or a manual deployment branch."),
                action("create-domain","Attach domain",false,map("domainName","","subDomainSettings",List.of(map("prefix","www","branchName","main"))),"Complete DNS validation at your DNS provider."),
                action("create-webhook","Create webhook",false,map("branchName","main","description",""),"Creates a deploy trigger. Keep its URL private."),
                action("create-backend-environment","Create Gen 1 backend environment",false,map("environmentName","dev"),"Gen 1 only; does not provision arbitrary backend infrastructure."),
                action("access-logs","Generate access logs",false,map("domainName",""),"Optional startTime and endTime are Unix seconds. Returns a temporary log URL."),
                action("delete","Delete app",true,Map.of(),"Deletes the remote app, not just the local entry."));
            case "branch"->List.of(
                action("edit","Edit branch / environment variables",false,map("enableAutoBuild",true),"Use UpdateBranch fields; environmentVariables is a full replacement."),
                action("release","Deploy latest commit",false,Map.of(),"Git-connected apps only."),
                action("manual-deploy","Deploy ZIP / S3 source",false,map("sourceUrl","","sourceUrlType","ZIP"),"Manual apps only. Use HTTPS ZIP or S3 prefix."),
                action("prepare-upload","Prepare ZIP upload",false,Map.of(),"Returns one presigned upload URL; upload raw ZIP bytes before starting."),
                action("start-upload","Start uploaded deployment",false,map("jobId",""),"Job ID from Prepare ZIP upload."),
                action("delete","Delete branch",true,Map.of(),"Removes the hosted branch."));
            case "job"->List.of(action("job-detail","Build steps, logs and artifacts",false,Map.of(),"Fetch temporary links from GetJob."),
                action("retry","Retry deployment",false,Map.of(),"Starts a new retry job."),action("stop","Stop job",true,Map.of(),"Stops this deployment job."),
                action("artifacts","List artifacts",false,Map.of(),"List available build outputs."),action("artifact-url","Get artifact URL",false,map("artifactId",""),"Artifact ID from the list."),
                action("delete","Delete job",true,Map.of(),"Deletes the selected job."));
            case "domain"->List.of(action("edit","Edit domain mapping",false,map("subDomainSettings",List.of(map("prefix","www","branchName","main"))),"Use UpdateDomainAssociation fields."),action("delete","Remove domain",true,Map.of(),"Removes custom domain association."));
            case "webhook"->List.of(action("edit","Edit webhook",false,map("description",""),"Use UpdateWebhook fields."),action("webhook-detail","Get webhook URL",false,Map.of(),"Sensitive temporary display; do not share."),action("delete","Delete webhook",true,Map.of(),"Removes deployment trigger."));
            case "backend-environment"->List.of(action("delete","Delete backend environment",true,Map.of(),"Gen 1 backend environment deletion."));
            default->List.<Operation>of();
        };
        if(kind.equals("scope")||actions.isEmpty())return actions;
        var all=new ArrayList<>(actions);all.add(action("live-detail","Refresh provider details",false,Map.of(),"Reads current metadata from AWS; sensitive fields redacted."));
        if(Set.of("app","branch","domain").contains(kind)){
            all.add(action("list-tags","View tags",false,Map.of(),"Read resource tags."));
            all.add(action("tag","Add or update tags",false,map("tags",map("environment","development")),"Merge tags onto this resource."));
            all.add(action("untag","Remove tags",true,map("tagKeys",List.of("environment")),"Remove the specified tag keys."));
        }
        return all;
    }
    public Object execute(HostingAccount account,HostingScope scope,HostingResource r,String action,Map<String,Object> body,Function<UUID,HostingResource> parent){
        String kind=r==null?"scope":r.kind;
        if(operations(kind).stream().noneMatch(o->o.id().equals(action)))throw new HostingProblem(400,"Unsupported Amplify operation.");
        String base="";
        if(r!=null){
            String x=seg(r.remoteId);
            if(kind.equals("app"))base="/apps/"+x;
            else if(kind.equals("webhook"))base="/webhooks/"+x;
            else if(kind.equals("job")){
                var branch=parent.apply(r.parentId);var app=parent.apply(branch.parentId);
                base="/apps/"+seg(app.remoteId)+"/branches/"+seg(branch.remoteId)+"/jobs/"+x;
            }else{
                var app=parent.apply(r.parentId);
                base="/apps/"+seg(app.remoteId)+"/"+switch(kind){case "branch"->"branches/";case "domain"->"domains/";case "backend-environment"->"backendenvironments/";default->throw new HostingProblem(400,"Invalid resource kind.");}+x;
            }
        }
        try(var s=api.session(account,scope.remoteId)){
            if(Set.of("list-tags","tag","untag").contains(action)){
                String arnKey=switch(kind){case "app"->"appArn";case "branch"->"branchArn";case "domain"->"domainAssociationArn";default->throw new HostingProblem(400,"Tags unavailable.");};
                String arn=HostingHttp.required(http.json.readTree(r.detail),arnKey);
                String tagsPath="/tags/"+seg(arn);
                if(action.equals("list-tags"))return http.sanitize(s.call("GET",tagsPath,null));
                if(action.equals("tag"))return http.sanitize(s.call("POST",tagsPath,body));
                if(!(body.get("tagKeys") instanceof List<?> keys)||keys.isEmpty())throw new HostingProblem(400,"Provide at least one tag key.");
                var query=new StringJoiner("&","?","");for(Object key:keys){if(!(key instanceof String text))throw new HostingProblem(400,"Tag keys must be strings.");query.add("tagKeys="+seg(text));}
                return http.sanitize(s.call("DELETE",tagsPath+query,null));
            }
            if(action.equals("artifacts"))return Map.of("artifacts",s.list(base+"/artifacts","artifacts",50).stream().map(http::sanitize).toList());
            JsonNode result=switch(action){
                case "create-app"->s.call("POST","/apps",body);
                case "create-branch"->s.call("POST",base+"/branches",body);
                case "create-domain"->s.call("POST",base+"/domains",body);
                case "create-webhook"->s.call("POST",base+"/webhooks",body);
                case "create-backend-environment"->s.call("POST",base+"/backendenvironments",body);
                case "edit"->s.call("POST",base,body);
                case "delete"->s.call("DELETE",base,null);
                case "release"->s.call("POST",base+"/jobs",map("jobType","RELEASE"));
                case "retry"->s.call("POST",base.substring(0,base.lastIndexOf('/')),map("jobType","RETRY","jobId",r.remoteId));
                case "stop"->s.call("DELETE",base+"/stop",null);
                case "manual-deploy","start-upload"->s.call("POST",base+"/deployments/start",body);
                case "prepare-upload"->s.call("POST",base+"/deployments",Map.of());
                case "job-detail","webhook-detail","live-detail"->s.call("GET",base,null);
                case "access-logs"->s.call("POST",base+"/accesslogs",body);
                case "artifact-url"->{
                    String artifact=Objects.toString(body.get("artifactId"),"");
                    if(s.list(base+"/artifacts","artifacts",50).stream().noneMatch(n->artifact.equals(n.path("artifactId").asText(""))))throw new HostingProblem(404,"Artifact not found in this job.");
                    yield s.call("GET","/artifacts/"+seg(artifact),null);
                }
                default->throw new HostingProblem(400,"Unsupported action.");
            };
            // Signed URLs are returned only after an explicit action; never cached or stored.
            if(Set.of("prepare-upload","job-detail","webhook-detail","access-logs","artifact-url").contains(action))return http.json.readValue(result.toString(),Object.class);
            return http.sanitize(result);
        }
    }
}
