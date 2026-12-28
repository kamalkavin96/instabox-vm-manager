package com.kamalkavin96.backend.tools.apps.controller;

import com.kamalkavin96.backend.tools.apps.dto.ToolAppDtos;
import com.kamalkavin96.backend.tools.apps.service.*;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import java.time.Duration;
import org.springframework.web.bind.annotation.*;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/tools/apps")
public class ToolAppController {
    private final ToolAppService apps;
    private final ToolAppProbeService probes;
    public ToolAppController(ToolAppService apps,ToolAppProbeService probes){this.apps=apps;this.probes=probes;}
    @ModelAttribute void headers(HttpServletResponse response){response.setHeader("Cache-Control","no-store");}
    @GetMapping
    public ToolAppDtos.Page<ToolAppDtos.App> list(
        @RequestParam(name="search",required=false) String search,
        @RequestParam(name="provider",required=false) String provider,
        @RequestParam(name="category",required=false) String category,
        @RequestParam(name="tag",required=false) String tag,
        @RequestParam(name="environment",required=false) String environment,
        @RequestParam(name="region",required=false) String region,
        @RequestParam(name="account",required=false) String account,
        @RequestParam(name="resource",required=false) String resource,
        @RequestParam(name="monitor",required=false) Boolean monitor,
        @RequestParam(name="searchField",required=false) String searchField,
        @RequestParam(name="searchMatch",required=false) String searchMatch,
        @RequestParam(name="favorite",required=false) String favorite,
        @RequestParam(name="hasDescription",required=false) Boolean hasDescription,
        @RequestParam(name="hasLogo",required=false) Boolean hasLogo,
        @RequestParam(name="pinned",defaultValue="false") boolean pinned,
        @RequestParam(name="status",required=false) String status,
        @RequestParam(name="sort",defaultValue="name") String sort,
        @RequestParam(name="page",defaultValue="0") int page,
        @RequestParam(name="size",defaultValue="24") int size){
        return apps.list(search,provider,pinned,status,sort,page,size,category,tag,environment,region,
            account,resource,monitor,new AppCatalogSearch.Advanced(searchField,searchMatch,favorite,hasDescription,hasLogo));
    }
    @GetMapping("/filters") public ToolAppDtos.Filters filters(){return apps.filters();}
    @GetMapping("/summary") public ToolAppDtos.Summary summary(){return apps.summary();}
    @GetMapping("/{id}") public ToolAppDtos.App get(@PathVariable("id") UUID id){return apps.get(id);}
    @GetMapping(value="/{id}/logo/{version}",produces=MediaType.IMAGE_PNG_VALUE)
    public ResponseEntity<byte[]> logo(@PathVariable("id") UUID id,@PathVariable("version") UUID version){
        return ResponseEntity.ok().contentType(MediaType.IMAGE_PNG)
            .cacheControl(CacheControl.maxAge(Duration.ofDays(1)).cachePrivate())
            .header("X-Content-Type-Options","nosniff").body(apps.readLogo(id,version));
    }
    @PostMapping @ResponseStatus(HttpStatus.CREATED)
    public ToolAppDtos.App create(@RequestBody ToolAppDtos.Input input){return apps.create(input);}
    @PutMapping("/{id}") public ToolAppDtos.App update(@PathVariable("id") UUID id,@RequestBody ToolAppDtos.Input input){return apps.update(id,input);}
    @PatchMapping("/{id}/pin") public ToolAppDtos.App pin(@PathVariable("id") UUID id,@RequestBody ToolAppDtos.Pin input){return apps.pin(id,input);}
    @DeleteMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable("id") UUID id,@RequestParam(name="revision") long revision){apps.delete(id,revision);}
    @GetMapping("/{id}/checks") public ToolAppDtos.History history(@PathVariable("id") UUID id,
        @RequestParam(name="hours",defaultValue="24") int hours,@RequestParam(name="page",defaultValue="0") int page,
        @RequestParam(name="size",defaultValue="50") int size){return apps.history(id,hours,page,size);}
    @PostMapping("/{id}/check") @ResponseStatus(HttpStatus.ACCEPTED)
    public ToolAppDtos.Accepted check(@PathVariable("id") UUID id){probes.submit(id,true);return new ToolAppDtos.Accepted("Health check queued.");}
}
