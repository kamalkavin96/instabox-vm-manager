package com.kamalkavin96.backend.tools.apps.service;

import java.io.IOException;
import java.net.URI;
import java.net.http.*;
import java.time.Duration;
import java.util.concurrent.TimeUnit;

/** Internal HTTP-only transport; caller must enforce ToolAppHealthPolicy before probing. */
public final class ToolAppHttpProbe {
    public record Outcome(String status,Integer httpStatus,long latencyMs,String message) {}
    private final HttpClient client=HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(5)).followRedirects(HttpClient.Redirect.NEVER).build();

    public Outcome execute(String target){
        long start=System.nanoTime();
        try{
            var req=HttpRequest.newBuilder(URI.create(target)).timeout(Duration.ofSeconds(10))
                .header("User-Agent","CloudManager-Health/1.0").header("Accept","*/*").GET().build();
            var res=client.send(req,HttpResponse.BodyHandlers.ofInputStream());
            long ms=elapsed(start);
            // Close immediately; only observe response headers, not arbitrary remote content.
            try{res.body().close();}catch(IOException ignored){}
            int code=res.statusCode();
            if(code>=200&&code<300)return new Outcome("UP",code,ms,"HTTP success");
            if(code>=300&&code<400)return new Outcome("DEGRADED",code,ms,"Redirect not followed");
            if(code==401||code==403)return new Outcome("DEGRADED",code,ms,"Authentication or authorization required");
            return new Outcome("DOWN",code,ms,"HTTP error response");
        }catch(HttpTimeoutException ex){return new Outcome("DOWN",null,elapsed(start),"Request timed out");}
        catch(InterruptedException ex){Thread.currentThread().interrupt();return new Outcome("DEGRADED",null,elapsed(start),"Check interrupted");}
        catch(IOException|IllegalArgumentException ex){return new Outcome("DOWN",null,elapsed(start),"Network or TLS connection failed");}
    }
    private static long elapsed(long start){return Math.max(0,TimeUnit.NANOSECONDS.toMillis(System.nanoTime()-start));}
}
