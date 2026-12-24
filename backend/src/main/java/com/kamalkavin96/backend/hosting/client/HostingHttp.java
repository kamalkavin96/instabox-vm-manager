package com.kamalkavin96.backend.hosting.client;

import com.kamalkavin96.backend.hosting.api.HostingProblem;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import java.io.*;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.*;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.*;
import java.nio.ByteBuffer;
import java.util.concurrent.*;
import java.util.concurrent.Flow;

@Component
public class HostingHttp {
    public final ObjectMapper json;
    private final HttpClient http=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(8)).followRedirects(HttpClient.Redirect.NEVER).build();
    public HostingHttp(ObjectMapper json){this.json=json;}
    public static String seg(String input){
        if(input==null||input.isBlank()||input.equals(".")||input.equals("..")||input.length()>4096)throw new HostingProblem(400,"Invalid provider resource identifier.");
        return URLEncoder.encode(input,StandardCharsets.UTF_8).replace("+","%20").replace("*","%2A");
    }
    public static String query(Map<String,String> fields){
        var join=new StringJoiner("&","?","");
        fields.forEach((k,v)->{if(v!=null&&!v.isEmpty())join.add(seg(k)+"="+seg(v));});
        return join.length()==1?"":join.toString();
    }
    public byte[] body(Map<String,Object> data){return data==null?new byte[0]:json.writeValueAsBytes(data);}
    public HttpRequest.Builder request(URI uri,String method,byte[] bytes){
        var b=HttpRequest.newBuilder(uri).timeout(Duration.ofSeconds(35)).header("Accept","application/json").method(method,bytes.length==0?HttpRequest.BodyPublishers.noBody():HttpRequest.BodyPublishers.ofByteArray(bytes));
        if(bytes.length>0)b.header("Content-Type","application/json");
        return b;
    }
    private static final int RESPONSE_LIMIT=16*1024*1024;
    // Limit memory while receiving the response; the future completes only after the final byte.
    private static final class LimitedBody implements HttpResponse.BodySubscriber<byte[]> {
        private final CompletableFuture<byte[]> body=new CompletableFuture<>();
        private final ByteArrayOutputStream out=new ByteArrayOutputStream();
        private Flow.Subscription subscription;
        public CompletionStage<byte[]> getBody(){return body;}
        public void onSubscribe(Flow.Subscription s){subscription=s;s.request(1);}
        public void onNext(List<ByteBuffer> chunks){
            try{
                byte[] block=new byte[8192];
                for(ByteBuffer chunk:chunks){
                    if(chunk.remaining()>RESPONSE_LIMIT-out.size())throw new HostingProblem(502,"Provider response exceeded the 16 MiB limit.");
                    while(chunk.hasRemaining()){int n=Math.min(block.length,chunk.remaining());chunk.get(block,0,n);out.write(block,0,n);}
                }
                subscription.request(1);
            }catch(RuntimeException e){subscription.cancel();body.completeExceptionally(e);}
        }
        public void onError(Throwable t){body.completeExceptionally(t);}
        public void onComplete(){body.complete(out.toByteArray());}
    }
    public String send(HttpRequest request){
        var future=http.sendAsync(request,info->new LimitedBody());
        try{
            var response=future.get(45,TimeUnit.SECONDS);
            int status=response.statusCode();
            if(status<200||status>=300)throw new HostingProblem(status>=400&&status<500?status:502,"Provider rejected the request (HTTP "+status+"). Check permissions, configuration and provider limits.");
            return new String(response.body(),StandardCharsets.UTF_8);
        }catch(HostingProblem e){throw e;}
        catch(InterruptedException e){future.cancel(true);Thread.currentThread().interrupt();throw new HostingProblem(503,"Provider request interrupted.");}
        catch(ExecutionException|TimeoutException e){future.cancel(true);if(e.getCause() instanceof HostingProblem problem)throw problem;throw new HostingProblem(502,"Provider unavailable or request timed out. Mutations may have completed; synchronize before retrying.");}
    }
    public JsonNode parse(String text){
        try{return json.readTree(text.isBlank()?"{}":text);}
        catch(RuntimeException ex){throw new HostingProblem(502,"Unexpected provider response format.");}
    }
    public static JsonNode array(JsonNode response,String key){
        JsonNode value=response.path(key);
        if(!value.isArray())throw new HostingProblem(502,"Provider list response missing "+key+". Existing inventory retained.");
        return value;
    }
    public static String required(JsonNode n,String key){
        String v=n.path(key).asText("");if(v.isBlank())throw new HostingProblem(502,"Provider response missing "+key+".");return v;
    }
    // Never persist credentials, env values, signed links or arbitrary config-file contents.
    public Object sanitize(JsonNode n){return redact(json.readValue(n.toString(),Object.class));}
    private Object redact(Object obj){
        if(obj instanceof Map<?,?> map){
            Map<String,Object> out=new LinkedHashMap<>();
            for(var entry:map.entrySet()){
                String key=String.valueOf(entry.getKey());String k=key.toLowerCase(Locale.ROOT).replace("_","").replace("-","");
                if(k.contains("token")||k.contains("password")||k.contains("credential")||k.contains("secret")||k.contains("authorization")||k.contains("webhookurl")||k.contains("logurl")||k.contains("artifacturl")||k.contains("uploadurl")||k.equals("sourceurl")||k.equals("env")||k.equals("environmentvariables")||k.equals("configfiles")||k.equals("value")||k.equals("privatekey")||k.equals("basicauth")||k.equals("apikey")||k.equals("accesskey")||k.equals("buildspec")||k.equals("connectionuri")||k.equals("connectionstring")){out.put(key,"[redacted]");continue;}
                out.put(key,redact(entry.getValue()));
            }return out;
        }
        if(obj instanceof List<?> list)return list.stream().map(this::redact).toList();
        if(obj instanceof String s && (s.contains("://")&&(s.contains("?")||s.matches(".*://[^/]*@.*"))))return "[redacted URL]";
        return obj;
    }
}
