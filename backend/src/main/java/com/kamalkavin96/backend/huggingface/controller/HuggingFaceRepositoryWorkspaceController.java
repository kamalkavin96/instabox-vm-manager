package com.kamalkavin96.backend.huggingface.controller;

import com.kamalkavin96.backend.huggingface.services.HuggingFaceRepositoryWorkspaceService;
import com.kamalkavin96.backend.huggingface.services.HuggingFaceRepositoryWorkspaceService.*;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import tools.jackson.databind.JsonNode;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;

@RestController
@RequestMapping("/api/v1/huggingface/manage/{kind}/account/{id}/{owner}/{name}/workspace")
public class HuggingFaceRepositoryWorkspaceController {
    private final HuggingFaceRepositoryWorkspaceService service;
    public HuggingFaceRepositoryWorkspaceController(HuggingFaceRepositoryWorkspaceService service) { this.service = service; }

    @GetMapping("/preview")
    public ResponseEntity<Preview> preview(@PathVariable String kind, @PathVariable String id, @PathVariable String owner,
            @PathVariable String name, @RequestParam String revision, @RequestParam String path) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.preview(service.context(id,kind,owner,name), revision,path));
    }

    @GetMapping("/download")
    public void download(@PathVariable String kind, @PathVariable String id, @PathVariable String owner,
            @PathVariable String name, @RequestParam String revision, @RequestParam String path, HttpServletResponse response) throws IOException {
        var upstream = service.download(service.context(id,kind,owner,name), revision,path);
        try (var stream = upstream.body()) {
            response.setContentType("application/octet-stream");
            response.setHeader("Cache-Control", "no-store");
            response.setHeader("X-Content-Type-Options", "nosniff");
            response.setHeader("Content-Disposition", ContentDisposition.attachment()
                    .filename(path.substring(path.lastIndexOf('/') + 1), StandardCharsets.UTF_8).build().toString());
            upstream.headers().firstValueAsLong("Content-Length").ifPresent(response::setContentLengthLong);
            stream.transferTo(response.getOutputStream());
        }
    }

    @GetMapping("/pull-requests")
    public JsonNode pullRequests(@PathVariable String kind,@PathVariable String id,@PathVariable String owner,@PathVariable String name,@RequestParam(defaultValue="0") int page) {
        return service.pullRequests(service.context(id,kind,owner,name),page);
    }
    @GetMapping("/pull-requests/{number}")
    public JsonNode pullRequest(@PathVariable String kind,@PathVariable String id,@PathVariable String owner,@PathVariable String name,@PathVariable int number) {
        return service.pullRequest(service.context(id,kind,owner,name),number);
    }
    @PostMapping("/pull-requests/{number}")
    public JsonNode updatePullRequest(@PathVariable String kind,@PathVariable String id,@PathVariable String owner,@PathVariable String name,@PathVariable int number,@RequestBody PullRequestAction request) {
        return service.updatePullRequest(service.context(id,kind,owner,name),number,request);
    }

    @GetMapping("/logs")
    public ResponseEntity<java.util.Map<String,String>> logs(@PathVariable String kind, @PathVariable String id, @PathVariable String owner,
            @PathVariable String name, @RequestParam(defaultValue="build") String type) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.logs(service.context(id,kind,owner,name), type));
    }

    @GetMapping("/history")
    public List<JsonNode> history(@PathVariable String kind, @PathVariable String id, @PathVariable String owner,
            @PathVariable String name, @RequestParam String revision) {
        return service.history(service.context(id,kind,owner,name), revision);
    }

    @PostMapping("/commit")
    public JsonNode commit(@PathVariable String kind, @PathVariable String id, @PathVariable String owner,
            @PathVariable String name, @RequestBody CommitRequest request) {
        return service.commit(service.context(id,kind,owner,name), request);
    }

    @PostMapping("/tags")
    public JsonNode createTag(@PathVariable String kind, @PathVariable String id, @PathVariable String owner,
            @PathVariable String name, @RequestBody TagRequest request) {
        return service.tag(service.context(id,kind,owner,name), request,false);
    }

    @PostMapping("/tags/delete")
    public JsonNode deleteTag(@PathVariable String kind, @PathVariable String id, @PathVariable String owner,
            @PathVariable String name, @RequestBody TagRequest request) {
        return service.tag(service.context(id,kind,owner,name), request,true);
    }

    // Raw body sidesteps servlet multipart buffering/limits. Only two staging or publishing jobs at once.
    @PostMapping(value="/upload", consumes=MediaType.APPLICATION_OCTET_STREAM_VALUE)
    public ResponseEntity<JobStatus> upload(@PathVariable String kind, @PathVariable String id, @PathVariable String owner,
            @PathVariable String name, @RequestParam String revision, @RequestParam String parentCommit,
            @RequestParam String path, @RequestParam String message, @RequestParam long size, HttpServletRequest request) throws IOException {
        return ResponseEntity.accepted().body(service.upload(service.context(id,kind,owner,name),revision,parentCommit,path,message,size,request.getInputStream()));
    }

    @GetMapping("/uploads/{jobId}")
    public ResponseEntity<JobStatus> status(@PathVariable String kind, @PathVariable String id, @PathVariable String owner,
            @PathVariable String name, @PathVariable String jobId) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.status(service.context(id,kind,owner,name),jobId));
    }
}
