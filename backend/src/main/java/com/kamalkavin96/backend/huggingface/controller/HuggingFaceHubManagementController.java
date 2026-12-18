package com.kamalkavin96.backend.huggingface.controller;

import com.kamalkavin96.backend.huggingface.services.HuggingFaceHubManagementService;
import com.kamalkavin96.backend.huggingface.services.HuggingFaceHubManagementService.*;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import tools.jackson.databind.JsonNode;
import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/huggingface/manage")
public class HuggingFaceHubManagementController {
    private final HuggingFaceHubManagementService service;

    @GetMapping("/{kind}/account/{id}")
    public List<JsonNode> list(@PathVariable String kind, @PathVariable String id) {
        return service.list(id, kind);
    }
    @PostMapping("/{kind}/account/{id}")
    public Receipt create(@PathVariable String kind, @PathVariable String id, @RequestBody CreateRequest request) {
        return service.create(id, kind, request);
    }
    @GetMapping("/{kind}/account/{id}/{owner}/{name}")
    public JsonNode details(@PathVariable String kind, @PathVariable String id, @PathVariable String owner, @PathVariable String name) {
        return service.details(id, kind, owner, name);
    }
    @GetMapping("/{kind}/account/{id}/{owner}/{name}/refs")
    public JsonNode refs(@PathVariable String kind, @PathVariable String id, @PathVariable String owner, @PathVariable String name) {
        return service.refs(id, kind, owner, name);
    }
    @GetMapping("/{kind}/account/{id}/{owner}/{name}/files")
    public List<JsonNode> files(@PathVariable String kind, @PathVariable String id, @PathVariable String owner, @PathVariable String name, @RequestParam(defaultValue="main") String revision) {
        return service.files(id, kind, owner, name, revision);
    }
    @DeleteMapping("/{kind}/account/{id}/{owner}/{name}")
    public Receipt delete(@PathVariable String kind, @PathVariable String id, @PathVariable String owner, @PathVariable String name) {
        return service.delete(id, kind, owner, name);
    }
    @PatchMapping("/{kind}/account/{id}/{owner}/{name}/rename")
    public Receipt rename(@PathVariable String kind, @PathVariable String id, @PathVariable String owner, @PathVariable String name, @RequestBody RenameRequest req) {
        return service.rename(id, kind, owner, name, req);
    }
    @PutMapping("/{kind}/account/{id}/{owner}/{name}/visibility")
    public Receipt visibility(@PathVariable String kind, @PathVariable String id, @PathVariable String owner, @PathVariable String name, @RequestBody VisibilityRequest req) {
        return service.visibility(id, kind, owner, name, req);
    }
    @PostMapping("/spaces/account/{id}/{owner}/{name}/lifecycle/{action}")
    public Receipt lifecycle(@PathVariable String id, @PathVariable String owner, @PathVariable String name, @PathVariable String action) {
        return service.lifecycle(id, owner, name, action);
    }
    @PutMapping("/spaces/account/{id}/{owner}/{name}/sleep")
    public Receipt sleep(@PathVariable String id, @PathVariable String owner, @PathVariable String name, @RequestBody SleepRequest req) {
        return service.sleep(id, owner, name, req);
    }
    @PostMapping("/{kind}/account/{id}/{owner}/{name}/files/delete")
    public Receipt removeFile(@PathVariable String kind, @PathVariable String id, @PathVariable String owner, @PathVariable String name, @RequestBody FileRequest req) {
        return service.removeFile(id, kind, owner, name, req);
    }
    @PostMapping("/{kind}/account/{id}/{owner}/{name}/branches")
    public Receipt createBranch(@PathVariable String kind, @PathVariable String id, @PathVariable String owner, @PathVariable String name, @RequestBody BranchRequest req) {
        return service.createBranch(id, kind, owner, name, req);
    }
    @PostMapping("/{kind}/account/{id}/{owner}/{name}/branches/delete")
    public Receipt deleteBranch(@PathVariable String kind, @PathVariable String id, @PathVariable String owner, @PathVariable String name, @RequestBody BranchRequest req) {
        return service.deleteBranch(id, kind, owner, name, req);
    }
    @PutMapping("/{kind}/account/{id}/{owner}/{name}/files/text")
    public Receipt putTextFile(@PathVariable String kind, @PathVariable String id, @PathVariable String owner, @PathVariable String name, @RequestBody TextFileRequest req) {
        return service.putTextFile(id, kind, owner, name, req);
    }
}
