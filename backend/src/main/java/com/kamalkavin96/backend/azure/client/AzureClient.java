package com.kamalkavin96.backend.azure.client;

import com.kamalkavin96.backend.azure.api.AzureProblem;
import com.kamalkavin96.backend.azure.inventory.AzureAccount;
import org.springframework.stereotype.Component;
import tools.jackson.databind.*;
import java.net.*;
import java.net.http.*;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.io.ByteArrayOutputStream;
import java.time.*;
import java.util.*;
import java.util.concurrent.*;

@Component
public class AzureClient {
    public static final String ARM="https://management.azure.com";
    public static final String RESOURCE_VERSION="2021-04-01", SUB_VERSION="2022-12-01", DEPLOY_VERSION="2025-04-01";
    private final HttpClient http=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(8)).followRedirects(HttpClient.Redirect.NEVER).build();
    public final ObjectMapper json;
    private final AzureCrypto crypto;
    public AzureClient(ObjectMapper json,AzureCrypto crypto){this.json=json;this.crypto=crypto;}
    public record Reply(int status,JsonNode body,HttpHeaders headers){}
    private static final class LimitedBody implements HttpResponse.BodySubscriber<byte[]> {
        final CompletableFuture<byte[]> body=new CompletableFuture<>();
        final ByteArrayOutputStream out=new ByteArrayOutputStream();
        Flow.Subscription sub;
        public CompletionStage<byte[]> getBody(){return body;}
        public void onSubscribe(Flow.Subscription s){sub=s;s.request(1);}
        public void onNext(List<ByteBuffer> data){
            try{byte[] block=new byte[8192];for(var chunk:data){
                if(chunk.remaining()>16*1024*1024-out.size())throw new AzureProblem(502,"Azure response exceeded the 16 MiB limit.");
                while(chunk.hasRemaining()){int n=Math.min(chunk.remaining(),block.length);chunk.get(block,0,n);out.write(block,0,n);}
            }sub.request(1);}catch(RuntimeException e){sub.cancel();body.completeExceptionally(e);}
        }
        public void onError(Throwable t){body.completeExceptionally(t);}
        public void onComplete(){body.complete(out.toByteArray());}
    }
    private Reply send(HttpRequest request){
        var future=http.sendAsync(request,info->new LimitedBody());
        try{
            var r=future.get(45,TimeUnit.SECONDS);JsonNode data;
            try{data=json.readTree(r.body().length==0?"{}":new String(r.body(),StandardCharsets.UTF_8));}
            catch(RuntimeException e){if(r.statusCode()>=200&&r.statusCode()<300)throw new AzureProblem(502,"Unexpected Azure response.");data=json.readTree("{}");}
            if(r.statusCode()<200||r.statusCode()>=300){
                String code=data.path("error").path("code").asText("");
                if(!code.matches("[A-Za-z0-9_.-]{1,100}"))code="";
                int status=r.statusCode();throw new AzureProblem(status>=400&&status<500?status:502,"Azure HTTP "+status+(code.isEmpty()?"":" ("+code+")")+". Check permissions, resource configuration and limits.");
            }
            return new Reply(r.statusCode(),data,r.headers());
        }catch(InterruptedException e){future.cancel(true);Thread.currentThread().interrupt();throw new AzureProblem(503,"Azure request interrupted; a mutation may have completed.");}
        catch(ExecutionException|TimeoutException e){future.cancel(true);throw new AzureProblem(502,"Azure request did not finish. Check resource state before retrying a mutation.");}
    }
    public static String enc(String v){return URLEncoder.encode(v,StandardCharsets.UTF_8).replace("+","%20").replace("*","%2A");}
    public static String segment(String v){
        if(v==null||v.isBlank()||v.length()>500||v.equals(".")||v.equals("..")||v.contains("/")||v.contains("\\")||v.codePoints().anyMatch(Character::isISOControl))throw new AzureProblem(400,"Invalid Azure resource name.");
        return enc(v);
    }
    public static String guid(String s){
        if(s==null||!s.matches("(?i)[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}"))throw new AzureProblem(400,"Expected a GUID.");
        return s.toLowerCase(Locale.ROOT);
    }
    public static String path(String remote){
        if(remote==null||!remote.startsWith("/")||remote.length()>4096)throw new AzureProblem(400,"Invalid ARM ID.");
        return "/"+String.join("/",Arrays.stream(remote.substring(1).split("/",-1)).map(AzureClient::segment).toList());
    }
    public static URI armUri(String raw){
        try{
            URI u=URI.create(raw.startsWith("/")?ARM+raw:raw);
            if(!"https".equalsIgnoreCase(u.getScheme())||!"management.azure.com".equalsIgnoreCase(u.getHost())||u.getUserInfo()!=null||u.getFragment()!=null||(u.getPort()!=-1&&u.getPort()!=443)||u.toString().length()>16384)throw new IllegalArgumentException();
            return u;
        }catch(IllegalArgumentException e){throw new AzureProblem(502,"Untrusted Azure continuation URL rejected.");}
    }
    public static String query(String path,String version){return path+"?api-version="+enc(version);}
    public static String text(JsonNode n,String key){String s=n.path(key).asText("");if(s.isBlank())throw new AzureProblem(502,"Azure response missing "+key+".");return s;}
    public Session session(AzureAccount account){return new Session(account.tenantId,account.clientId,crypto.decrypt(account.encryptedSecret,account.id.toString()));}
    public Session verify(String tenant,String client,String secret){return new Session(guid(tenant),guid(client),secret);}
    public final class Session {
        final String tenant,client,secret;
        String token;Instant expiry=Instant.EPOCH;
        final Map<String,JsonNode> providerCache=new HashMap<>();
        Session(String tenant,String client,String secret){this.tenant=guid(tenant);this.client=guid(client);this.secret=secret;}
        private String token(){
            if(token!=null&&expiry.isAfter(Instant.now().plusSeconds(90)))return token;
            String form="grant_type=client_credentials&client_id="+enc(client)+"&client_secret="+enc(secret)+"&scope="+enc("https://management.azure.com/.default");
            var r=send(HttpRequest.newBuilder(URI.create("https://login.microsoftonline.com/"+tenant+"/oauth2/v2.0/token")).timeout(Duration.ofSeconds(35)).header("Content-Type","application/x-www-form-urlencoded").POST(HttpRequest.BodyPublishers.ofString(form)).build());
            token=text(r.body(),"access_token");expiry=Instant.now().plusSeconds(Math.max(1,Math.min(3600,r.body().path("expires_in").asLong(3600))));return token;
        }
        public Reply call(String method,String url,Object data){
            URI uri=armUri(url);var b=HttpRequest.newBuilder(uri).timeout(Duration.ofSeconds(35)).header("Authorization","Bearer "+token()).header("Accept","application/json");
            if(data!=null)b.header("Content-Type","application/json");
            return send(b.method(method,data==null?HttpRequest.BodyPublishers.noBody():HttpRequest.BodyPublishers.ofByteArray(json.writeValueAsBytes(data))).build());
        }
        public List<JsonNode> list(String url){
            List<JsonNode> result=new ArrayList<>();Set<String> seen=new HashSet<>();
            for(int i=0;i<1000;i++){
                String page=armUri(url).toString();if(!seen.add(page))throw new AzureProblem(502,"Azure repeated a pagination cursor.");
                var root=call("GET",page,null).body();var values=root.path("value");
                if(!values.isArray())throw new AzureProblem(502,"Azure list response has no value array. Previous inventory retained.");
                for(JsonNode n:values){result.add(n);if(result.size()>100000)throw new AzureProblem(502,"Azure list exceeds safety limit.");}
                url=root.path("nextLink").asText("");if(url.isBlank())return result;
            }throw new AzureProblem(502,"Azure list exceeded pagination limit.");
        }
        public String apiVersion(String subscription,String type){
            int slash=type.indexOf('/');if(slash<=0)throw new AzureProblem(400,"Invalid resource type.");
            String namespace=type.substring(0,slash),name=type.substring(slash+1);
            String cacheKey=subscription+"/"+namespace.toLowerCase(Locale.ROOT);
            var provider=providerCache.computeIfAbsent(cacheKey,k->call("GET",query("/subscriptions/"+guid(subscription)+"/providers/"+segment(namespace),RESOURCE_VERSION),null).body());
            for(var rt:provider.path("resourceTypes"))if(name.equalsIgnoreCase(rt.path("resourceType").asText(""))){
                List<String> stable=new ArrayList<>();for(var v:rt.path("apiVersions")){String s=v.asText("");if(s.matches("\\d{4}-\\d{2}-\\d{2}"))stable.add(s);}
                return stable.stream().max(Comparator.naturalOrder()).orElseThrow(()->new AzureProblem(409,"No stable API version advertised for this resource type."));
            }
            throw new AzureProblem(409,"Azure provider metadata does not advertise this resource type.");
        }
    }
    // Inventory and action response fields can contain secrets. Retain metadata only; do not store configurations, template parameters, or outputs.
    public Object sanitize(JsonNode n){return redact(json.readValue(n.toString(),Object.class));}
    private Object redact(Object v){
        if(v instanceof Map<?,?> map){Map<String,Object> out=new LinkedHashMap<>();for(var e:map.entrySet()){
            String key=String.valueOf(e.getKey());String k=key.toLowerCase(Locale.ROOT).replace("_","").replace("-","");
            if(k.contains("secret")||k.contains("password")||k.contains("token")||k.contains("key")||k.contains("credential")||k.contains("connectionstring")||k.contains("authorization")||k.equals("env")||k.equals("environmentvariables")||k.equals("appsettings")||(k.equals("value")&&!(e.getValue() instanceof List<?>))||k.equals("parameters")||k.equals("outputs")||k.equals("template")||k.equals("command")||k.equals("script")||k.equals("customdata")||k.equals("protectedsettings")||k.equals("configuration")||k.equals("tags")){out.put(key,"[redacted]");continue;}
            out.put(key,redact(e.getValue()));
        }return out;}
        if(v instanceof List<?> list)return list.stream().map(this::redact).toList();
        if(v instanceof String s&&s.contains("://")&&(s.contains("?")||s.matches(".*://[^/]*@.*")))return "[redacted URL]";
        return v;
    }
}
