package com.kamalkavin96.backend.instabox.controller;

import com.kamalkavin96.backend.instabox.dto.secrets.InstaboxSecretMetadata;
import com.kamalkavin96.backend.instabox.services.InstaboxSecretsService;
import com.kamalkavin96.backend.instabox.services.InstaboxSecretsService.MachineSecrets;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tools.jackson.databind.JsonNode;

import java.util.List;

@RestController
@RequestMapping("/api/v1/instabox")
public class InstaboxSecretsController {
    private final InstaboxSecretsService service;
    public InstaboxSecretsController(InstaboxSecretsService service) { this.service=service; }

    @GetMapping("/organizations/{orgId}/secrets")
    public ResponseEntity<List<InstaboxSecretMetadata>> list(@PathVariable String orgId) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.list(orgId));
    }

    @PutMapping("/organizations/{orgId}/secrets/{name}")
    public ResponseEntity<Void> put(@PathVariable String orgId,@PathVariable String name,@RequestBody JsonNode body) {
        service.put(orgId,name,body);
        return ResponseEntity.noContent().cacheControl(CacheControl.noStore()).build();
    }

    @PostMapping("/organizations/{orgId}/secrets/import")
    public ResponseEntity<Void> importSecrets(@PathVariable String orgId,@RequestBody JsonNode body) {
        service.importSecrets(orgId,body);
        return ResponseEntity.noContent().cacheControl(CacheControl.noStore()).build();
    }

    @DeleteMapping("/organizations/{orgId}/secrets/{name}")
    public ResponseEntity<Void> delete(@PathVariable String orgId,@PathVariable String name) {
        service.delete(orgId,name);
        return ResponseEntity.noContent().cacheControl(CacheControl.noStore()).build();
    }

    @GetMapping("/machines/{id}/secrets")
    public ResponseEntity<MachineSecrets> machine(@PathVariable String id) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.machine(id));
    }

    @PatchMapping("/machines/{id}/secrets")
    public ResponseEntity<MachineSecrets> select(@PathVariable String id,@RequestBody JsonNode body) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.select(id,body));
    }

    @PostMapping("/machines/{id}/secrets")
    public ResponseEntity<MachineSecrets> refresh(@PathVariable String id) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.refresh(id));
    }
}
