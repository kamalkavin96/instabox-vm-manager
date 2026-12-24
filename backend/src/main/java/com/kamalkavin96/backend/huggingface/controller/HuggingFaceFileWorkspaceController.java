package com.kamalkavin96.backend.huggingface.controller;

import com.kamalkavin96.backend.huggingface.workspace.HuggingFaceFileWorkspaceService;
import com.kamalkavin96.backend.huggingface.workspace.HuggingFaceFileWorkspaceService.Selection;
import com.kamalkavin96.backend.huggingface.workspace.HuggingFaceFileWorkspaceService.Operation;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/huggingface/file-workspace")
public class HuggingFaceFileWorkspaceController {
    private final HuggingFaceFileWorkspaceService service;
    public HuggingFaceFileWorkspaceController(HuggingFaceFileWorkspaceService service) { this.service=service; }

    @GetMapping("/spaces/{accountId}/{owner}/{name}/mounts")
    public ResponseEntity<?> mounts(@PathVariable String accountId,@PathVariable String owner,@PathVariable String name) {
        return response(service.mounts(accountId,owner,name));
    }

    // Spring binds this query model from the query string and the URI variables.
    public record MountQuery(String mount,String bucket,String root) {
        Selection select(String scope,String accountId,String owner,String name) {
            return new Selection(scope,accountId,owner,name,mount==null?"":mount,bucket==null?"":bucket,root==null?"":root);
        }
    }
    @GetMapping("/{scope}/{accountId}/{owner}/{name}/files")
    public ResponseEntity<?> files(@PathVariable String scope,@PathVariable String accountId,@PathVariable String owner,
            @PathVariable String name,@ModelAttribute MountQuery query,@RequestParam(defaultValue="") String prefix) {
        return response(service.files(query.select(scope,accountId,owner,name),prefix));
    }
    @PostMapping("/{scope}/{accountId}/{owner}/{name}/download")
    public ResponseEntity<?> download(@PathVariable String scope,@PathVariable String accountId,@PathVariable String owner,
            @PathVariable String name,@ModelAttribute MountQuery query,@RequestParam String path) {
        return response(service.download(query.select(scope,accountId,owner,name),path));
    }
    @PostMapping(path="/{scope}/{accountId}/{owner}/{name}/operation",consumes=MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<?> operation(@PathVariable String scope,@PathVariable String accountId,@PathVariable String owner,
            @PathVariable String name,@ModelAttribute MountQuery query,@RequestBody Operation operation) {
        return response(service.operation(query.select(scope,accountId,owner,name),operation));
    }
    @PostMapping(path="/{scope}/{accountId}/{owner}/{name}/upload",consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> upload(@PathVariable String scope,@PathVariable String accountId,@PathVariable String owner,
            @PathVariable String name,@ModelAttribute MountQuery query,@RequestParam String path,
            @RequestParam(defaultValue="false") boolean replace,@RequestPart("file") MultipartFile file) {
        return response(service.upload(query.select(scope,accountId,owner,name),path,replace,file));
    }
    private static ResponseEntity<?> response(Object body) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(body);
    }
}
