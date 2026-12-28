package com.kamalkavin96.backend.tools.useful.controller;

import com.kamalkavin96.backend.tools.useful.dto.UsefulAppDtos;
import com.kamalkavin96.backend.tools.useful.service.UsefulAppService;
import com.kamalkavin96.backend.tools.apps.service.AppCatalogSearch;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.time.Duration;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/tools/useful-apps")
public class UsefulAppController {
    private final UsefulAppService apps;
    public UsefulAppController(UsefulAppService apps){this.apps=apps;}
    @ModelAttribute void headers(HttpServletResponse response){response.setHeader("Cache-Control","no-store");}
    @GetMapping
    public UsefulAppDtos.Page list(@RequestParam(name="search",required=false) String search,
        @RequestParam(name="category",required=false) String category,@RequestParam(name="tag",required=false) String tag,
        @RequestParam(name="searchField",required=false) String searchField,
        @RequestParam(name="searchMatch",required=false) String searchMatch,
        @RequestParam(name="favorite",required=false) String favorite,
        @RequestParam(name="hasDescription",required=false) Boolean hasDescription,
        @RequestParam(name="hasLogo",required=false) Boolean hasLogo,
        @RequestParam(name="pinned",defaultValue="false") boolean pinned,@RequestParam(name="sort",defaultValue="name") String sort,
        @RequestParam(name="page",defaultValue="0") int page,@RequestParam(name="size",defaultValue="60") int size){
        return apps.list(search,category,tag,pinned,sort,page,size,
            new AppCatalogSearch.Advanced(searchField,searchMatch,favorite,hasDescription,hasLogo));
    }
    @GetMapping("/catalog") public UsefulAppDtos.Catalog catalog(){return apps.catalog();}
    @GetMapping("/{id}") public UsefulAppDtos.App get(@PathVariable("id") UUID id){return apps.get(id);}
    @PostMapping @ResponseStatus(HttpStatus.CREATED) public UsefulAppDtos.App create(@RequestBody UsefulAppDtos.Input in){return apps.create(in);}
    @PutMapping("/{id}") public UsefulAppDtos.App update(@PathVariable("id") UUID id,@RequestBody UsefulAppDtos.Input in){return apps.update(id,in);}
    @PatchMapping("/{id}/pin") public UsefulAppDtos.App pin(@PathVariable("id") UUID id,@RequestBody UsefulAppDtos.Pin in){return apps.pin(id,in);}
    @DeleteMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable("id") UUID id,@RequestParam(name="revision") long revision){apps.delete(id,revision);}
    @GetMapping(value="/{id}/logo/{version}",produces=MediaType.IMAGE_PNG_VALUE)
    public ResponseEntity<byte[]> logo(@PathVariable("id") UUID id,@PathVariable("version") UUID version){
        return ResponseEntity.ok().contentType(MediaType.IMAGE_PNG)
            .cacheControl(CacheControl.maxAge(Duration.ofDays(1)).cachePrivate())
            .header("X-Content-Type-Options","nosniff").body(apps.logo(id,version));
    }
}
