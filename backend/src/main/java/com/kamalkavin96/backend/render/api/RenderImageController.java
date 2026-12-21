package com.kamalkavin96.backend.render.api;

import com.kamalkavin96.backend.render.client.RenderClient;
import org.springframework.web.bind.annotation.*;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import java.net.URI;
import java.net.http.*;
import java.time.Duration;
import java.util.*;

@RestController
@RequestMapping("/api/v1/render/docker-hub")
public class RenderImageController {
    private final ObjectMapper mapper;
    private final HttpClient client=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).followRedirects(HttpClient.Redirect.NEVER).build();
    public RenderImageController(ObjectMapper mapper){this.mapper=mapper;}
    public record Image(String name,String description,long pulls,boolean official){}
    public record Search(List<Image> items,boolean fallback){}
    @GetMapping("/search")
    public Search search(@RequestParam String q){
        String search=q.trim().toLowerCase(Locale.ROOT);
        if(!search.matches("[a-z0-9][a-z0-9._/-]{0,99}"))throw new RenderProblem(400,"Enter a Docker Hub repository name");
        try{
            var raw=get("/v2/search/repositories/"+RenderClient.query(Map.of("query",search,"page_size","20")));
            List<Image> result=new ArrayList<>();
            for(var item:raw.path("results")){String name=item.path("repo_name").asText("");if(!name.isBlank())result.add(new Image(name,item.path("short_description").asText(""),item.path("pull_count").asLong(),item.path("is_official").asBoolean()));}
            if(!result.isEmpty())return new Search(result,false);
        }catch(RenderProblem ignored){}
        List<Image> result=new ArrayList<>();
        try{var parts=repository(search);var n=get("/v2/namespaces/"+parts[0]+"/repositories/"+parts[1]);result.add(new Image(search,n.path("description").asText(""),n.path("pull_count").asLong(),"library".equals(parts[0])));}catch(RenderProblem ignored){}
        if(result.isEmpty())for(String image:List.of("nginx","redis","postgres","mysql","mongo","httpd","node","python","eclipse-temurin","alpine","ubuntu","traefik","caddy","grafana/grafana","prom/prometheus"))if(image.contains(search))result.add(new Image(image,"Suggested repository; verify tag availability",0,!image.contains("/")));
        return new Search(result,true);
    }
    @GetMapping("/tags")
    public List<String> tags(@RequestParam String image){
        var parts=repository(image.toLowerCase(Locale.ROOT));var raw=get("/v2/namespaces/"+parts[0]+"/repositories/"+parts[1]+"/tags?page_size=50");
        List<String> output=new ArrayList<>();for(var item:raw.path("results")){String name=item.path("name").asText("");if(!name.isBlank())output.add(name);}return output;
    }
    private String[] repository(String image){
        String[] parts=image.split("/",-1);if(parts.length==1)parts=new String[]{"library",parts[0]};
        if(parts.length!=2||!parts[0].matches("[a-z0-9][a-z0-9_.-]{0,99}")||!parts[1].matches("[a-z0-9][a-z0-9_.-]{0,99}")||image.contains(".."))throw new RenderProblem(400,"Invalid Docker Hub repository");
        return parts;
    }
    private JsonNode get(String path){
        try{
            var response=client.send(HttpRequest.newBuilder(URI.create("https://hub.docker.com"+path)).timeout(Duration.ofSeconds(8)).header("Accept","application/json").GET().build(),HttpResponse.BodyHandlers.ofString());
            if(response.statusCode()!=200)throw new RenderProblem(502,"Docker Hub unavailable; enter an image reference manually");
            return mapper.readTree(response.body());
        }catch(InterruptedException e){Thread.currentThread().interrupt();throw new RenderProblem(503,"Docker Hub request interrupted");}catch(Exception e){throw new RenderProblem(502,"Docker Hub unavailable; enter an image reference manually");}
    }
}
