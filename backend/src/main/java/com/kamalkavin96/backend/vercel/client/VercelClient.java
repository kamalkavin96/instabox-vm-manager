package com.kamalkavin96.backend.vercel.client;

import com.kamalkavin96.backend.vercel.api.VercelProblem;
import com.kamalkavin96.backend.vercel.config.VercelSettings;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import java.util.*;
import java.net.*;
import java.net.http.*;
import java.nio.charset.StandardCharsets;
import java.time.Duration;

@Component
public class VercelClient {
    private final ObjectMapper mapper;
    private final VercelSettings settings;
    private final HttpClient http=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10))
        .followRedirects(HttpClient.Redirect.NEVER).build();
    public VercelClient(ObjectMapper mapper,VercelSettings settings) {
        this.mapper=mapper; this.settings=settings;
    }
    public static String segment(String value) {
        if(value==null || value.isBlank() || value.length()>512 || value.equals(".") || value.equals("..")
            || value.contains("/") || value.contains("\\") || value.chars().anyMatch(Character::isISOControl))
            throw new VercelProblem(400,"Invalid Vercel resource identifier");
        return URLEncoder.encode(value,StandardCharsets.UTF_8).replace("+","%20");
    }
    private String query(Map<String,String> q) {
        var pairs=new ArrayList<String>();
        q.forEach((k,v)->pairs.add(URLEncoder.encode(k,StandardCharsets.UTF_8)+"="+URLEncoder.encode(v,StandardCharsets.UTF_8)));
        return pairs.isEmpty()?"":"?"+String.join("&",pairs);
    }
    public JsonNode get(String token,String path,Map<String,String> q) {
        return call(token,"GET",path,q,null);
    }
    public JsonNode call(String token,String method,String path,Map<String,String> q,JsonNode body) {
        if(!path.startsWith("/v") || path.contains("?") || path.contains("#")) throw new VercelProblem(400,"Invalid API path");
        boolean read=method.equals("GET");
        for(int attempt=0;attempt<(read?3:1);attempt++){
            try {
                var request=HttpRequest.newBuilder(URI.create("https://api.vercel.com"+path+query(q)))
                    .timeout(Duration.ofSeconds(Math.max(5, Math.min(120,settings.timeoutSeconds))))
                    .header("Authorization","Bearer "+token).header("Accept","application/json")
                    .header("Content-Type","application/json")
                    .method(method,body==null?HttpRequest.BodyPublishers.noBody():HttpRequest.BodyPublishers.ofString(body.toString())).build();
                var response=http.send(request,HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
                int status=response.statusCode();
                if(status>=200 && status<300) {
                    if(response.body().isBlank())return mapper.createObjectNode();
                    return mapper.readTree(response.body());
                }
                if(read && attempt<2 && Set.of(429,502,503,504).contains(status)) {
                    long wait=500L*(1L<<attempt);
                    if(status==429) {
                        try {wait=Math.max(wait,Math.multiplyExact(1000L,Long.parseLong(response.headers().firstValue("Retry-After").orElse("2"))));}
                        catch(ArithmeticException|NumberFormatException ignored){}
                        if(wait>30000)throw new VercelProblem(429,"Vercel rate limit reached; retry later");
                    }
                    Thread.sleep(wait); continue;
                }
                throw new VercelProblem(status>=400&&status<600?status:502,switch(status){
                    case 400,422 -> "Vercel rejected the request. Check the input, resource state and API requirements.";
                    case 401 -> "Vercel rejected the access token.";
                    case 403 -> "Vercel denied the operation. Check token scope, team role and plan.";
                    case 404 -> "Vercel resource is missing or not visible to this token.";
                    case 409 -> "Vercel resource conflicts with its current state.";
                    case 429 -> "Vercel rate limit reached; retry later.";
                    default -> "Vercel returned HTTP "+status;
                });
            }catch(VercelProblem e){throw e;}
            catch(InterruptedException e){Thread.currentThread().interrupt();throw new VercelProblem(503,"Vercel request interrupted");}
            catch(Exception e){if(read&&attempt<2)continue;throw new VercelProblem(502,read?"Vercel API request failed":"Vercel operation outcome unknown. Sync before retrying.");}
        }
        throw new VercelProblem(502,"Vercel API request failed");
    }
    public List<JsonNode> pages(String token,String path,Map<String,String> params,String array) {
        var q=new LinkedHashMap<>(params); q.put("limit","100");
        var output=new ArrayList<JsonNode>(); var seen=new HashSet<String>();
        for(int i=0;i<1000;i++){
            JsonNode result=get(token,path,q);
            // The project-list API documents both a bare array and a paginated envelope.
            if ("projects".equals(array) && result.isArray()) {
                if(i!=0 || result.size()>=100)
                    throw new VercelProblem(502,"Project array has no continuation cursor; refusing incomplete reconciliation");
                result.forEach(output::add);return output;
            }
            JsonNode rows=result.path(array);
            if(!rows.isArray() || !result.path("pagination").isObject())
                throw new VercelProblem(502,"Unexpected Vercel pagination response for "+array);
            rows.forEach(output::add);
            JsonNode next=result.path("pagination").path("next");
            if(next.isNull() || (next.isNumber() && next.asLong()==0))return output;
            if(next.isMissingNode())throw new VercelProblem(502,"Vercel pagination cursor missing");
            String cursor=next.asText("");
            if(cursor.isBlank() || !seen.add(cursor))throw new VercelProblem(502,"Invalid or repeated Vercel pagination cursor");
            q.put("until",cursor);
        }
        throw new VercelProblem(502,"Vercel pagination safety limit reached");
    }
    public List<JsonNode> environment(String token,String project,Map<String,String> q){
        JsonNode response=get(token,"/v10/projects/"+segment(project)+"/env",q);
        JsonNode rows=response.isArray()?response:response.path("envs");
        if(!rows.isArray())throw new VercelProblem(502,"Unexpected Vercel environment response");
        var result=new ArrayList<JsonNode>();rows.forEach(result::add);return result;
    }
}
