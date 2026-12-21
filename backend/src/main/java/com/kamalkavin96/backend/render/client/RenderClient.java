package com.kamalkavin96.backend.render.client;

import com.kamalkavin96.backend.render.api.RenderProblem;
import com.kamalkavin96.backend.render.config.RenderSettings;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Component;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.*;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.ThreadLocalRandom;

@Component
public class RenderClient {
    private final RenderSettings settings;
    private final ObjectMapper mapper;
    private final HttpClient http=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).followRedirects(HttpClient.Redirect.NEVER).build();
    private long nextGet=0,nextLogs=0;
    public RenderClient(RenderSettings settings,ObjectMapper mapper){this.settings=settings;this.mapper=mapper;}
    public static String segment(String value){
        if(value==null||value.isBlank()||value.equals(".")||value.equals("..")||value.length()>512||value.contains("/")||value.contains("\\"))throw new RenderProblem(400,"Invalid resource identifier");
        return URLEncoder.encode(value,StandardCharsets.UTF_8).replace("+","%20");
    }
    public static String query(Map<String,String> params){
        if(params.isEmpty())return "";
        var parts=new ArrayList<String>();
        params.forEach((k,v)->{if(v!=null&&!v.isBlank())parts.add(URLEncoder.encode(k,StandardCharsets.UTF_8)+"="+URLEncoder.encode(v,StandardCharsets.UTF_8));});
        return parts.isEmpty()?"":"?"+String.join("&",parts);
    }
    public JsonNode get(String key,String path,Map<String,String> params){return call(key,"GET",path,params,null);}
    private synchronized void pace(boolean logs)throws InterruptedException{
        long now=System.currentTimeMillis();long due=Math.max(now,nextGet);
        if(logs)due=Math.max(due,nextLogs);
        nextGet=due+170;if(logs)nextLogs=due+2100;
        if(due>now)Thread.sleep(due-now);
    }
    public JsonNode call(String key,String method,String path,Map<String,String> params,JsonNode body){
        URI base=URI.create(settings.baseUrl);
        if(!"https".equalsIgnoreCase(base.getScheme())||!"api.render.com".equalsIgnoreCase(base.getHost())||base.getUserInfo()!=null||base.getPort()!=-1||!"/v1".equals(base.getPath())||base.getQuery()!=null||base.getFragment()!=null)
            throw new RenderProblem(503,"Render API base URL must be https://api.render.com/v1");
        if(!path.startsWith("/")||path.contains("..")||path.contains("?")||path.contains("#"))throw new RenderProblem(400,"Invalid provider path");
        boolean read=method.equals("GET");
        for(int attempt=0;attempt<(read?3:1);attempt++){
            try{
                pace(path.startsWith("/logs"));
                HttpRequest.BodyPublisher payload=body==null?HttpRequest.BodyPublishers.noBody():HttpRequest.BodyPublishers.ofString(body.toString());
                var req=HttpRequest.newBuilder(URI.create(settings.baseUrl+path+query(params)))
                    .timeout(Duration.ofSeconds(Math.max(5,settings.timeoutSeconds)))
                    .header("Authorization","Bearer "+key).header("Accept","application/json")
                    .header("Content-Type","application/json").method(method,payload).build();
                var response=http.send(req,HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
                int code=response.statusCode();
                if(code>=200&&code<300){
                    if(response.body().isBlank())return mapper.createObjectNode();
                    return mapper.readTree(response.body());
                }
                if(read&&attempt<2&&(code==429||code==502||code==503||code==504)){
                    long delay=800L*(1L<<attempt)+ThreadLocalRandom.current().nextLong(400);
                    if(code==429){
                        var reset=response.headers().firstValue("RateLimit-Reset").orElse("");
                        try{long val=Long.parseLong(reset);long seconds=val>1_000_000_000L?val-Instant.now().getEpochSecond():val;delay=Math.max(delay,seconds*1000);}catch(NumberFormatException ignored){}
                        if(delay>30_000)throw new RenderProblem(429,"Render rate limit reached; retry later");
                    }
                    Thread.sleep(delay);continue;
                }
                throw new RenderProblem(code>=400&&code<600?code:502,switch(code){
                    case 401->"Render rejected the API credential";
                    case 403->"Render denied this operation: check API key scopes, workspace role and plan";
                    case 404->"Render resource not found or not accessible";
                    case 409->"Render resource conflicts with its current state or contains child resources";
                    case 429->"Render rate limit reached; retry later";
                    case 400,422->"Render rejected the request parameters; review the resource type and API documentation";
                    default->"Render API returned HTTP "+code;
                });
            }catch(RenderProblem e){throw e;}
            catch(InterruptedException e){Thread.currentThread().interrupt();throw new RenderProblem(503,"Render request interrupted");}
            catch(Exception e){if(read&&attempt<2)continue;throw new RenderProblem(502,read?"Render API request failed":"Render operation outcome is unknown; synchronize before retrying");}
        }
        throw new RenderProblem(502,"Render API request failed");
    }
    public List<JsonNode> list(String key,String path,Map<String,String> params){
        var output=new ArrayList<JsonNode>();var cursors=new HashSet<String>();var q=new LinkedHashMap<>(params);q.put("limit","100");
        for(int page=0;page<2000;page++){
            JsonNode result=get(key,path,q);
            if(!result.isArray())throw new RenderProblem(502,"Unexpected Render inventory response");
            if(result.isEmpty())return output;
            String cursor="";
            for(JsonNode row:result){
                cursor=row.path("cursor").asText("");
                output.add(unwrap(row));
            }
            if(cursor.isBlank()){
                if(result.size()>=100)throw new RenderProblem(502,"Render pagination cursor missing");
                return output;
            }
            if(!cursors.add(cursor))throw new RenderProblem(502,"Repeated Render pagination cursor");
            q.put("cursor",cursor);
        }
        throw new RenderProblem(502,"Render inventory exceeded safety page limit");
    }
    public static JsonNode unwrap(JsonNode n){
        if(n.hasNonNull("id"))return n;
        for(String name:List.of("owner","workspace","user","project","environment","service","postgres","keyValue","redis","disk","envGroup","environmentGroup","registryCredential","blueprint","webhook","workflow","dedicatedIP","dedicatedIp","maintenance","deploy","customDomain")){
            JsonNode v=n.path(name);if(v.isObject()&&v.hasNonNull("id"))return v;
        }
        if(n.isObject())for(JsonNode value:n){if(value.isObject()&&value.hasNonNull("id"))return value;}
        return n;
    }
}
