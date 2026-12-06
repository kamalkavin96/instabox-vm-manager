package com.kamalkavin96.backend.cloudflare.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.kamalkavin96.backend.cloudflare.dto.request.worker.CloudflareWorkerCreateRequest;
import com.kamalkavin96.backend.cloudflare.dto.request.worker.CloudflareWorkerUpdateRequest;
import com.kamalkavin96.backend.cloudflare.dto.request.worker.CloudflareWorkerSourceRequest;
import com.kamalkavin96.backend.cloudflare.dto.request.worker.CloudflareWorkerSecretRequest;
import com.kamalkavin96.backend.cloudflare.dto.response.worker.CloudflareWorkerResponse;
import com.kamalkavin96.backend.cloudflare.services.CloudflareWorkerService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Max;

import lombok.RequiredArgsConstructor;

import tools.jackson.databind.JsonNode;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/cloudflare/workers")
public class CloudflareWorkerController {

    private final CloudflareWorkerService
            cloudflareWorkerService;

    // ==================================================
    // CRUD
    // ==================================================

    @PostMapping("/account/{accountId}")
    public ResponseEntity<CloudflareWorkerResponse> createWorker(

            @PathVariable String accountId,

            @Valid
            @RequestBody CloudflareWorkerCreateRequest request

    ) {

        return ResponseEntity.status(HttpStatus.CREATED)

                .body(
                        cloudflareWorkerService.createWorker(
                                accountId,
                                request
                        )
                );
    }

    @PatchMapping("/account/{accountId}/{workerId}")
    public ResponseEntity<CloudflareWorkerResponse> updateWorker(

            @PathVariable String accountId,

            @PathVariable String workerId,

            @Valid
            @RequestBody CloudflareWorkerUpdateRequest request

    ) {

        return ResponseEntity.ok(

                cloudflareWorkerService.updateWorker(

                        accountId,

                        workerId,

                        request
                )
        );
    }

    @DeleteMapping("/account/{accountId}/{workerId}")
    public ResponseEntity<Void> deleteWorker(

            @PathVariable String accountId,

            @PathVariable String workerId

    ) {

        cloudflareWorkerService.deleteWorker(

                accountId,

                workerId
        );

        return ResponseEntity.noContent().build();
    }

    @GetMapping
    public ResponseEntity<List<CloudflareWorkerResponse>>
            getAllWorkers() {

        return ResponseEntity.ok(

                cloudflareWorkerService.getAllWorkers()
        );
    }

    @GetMapping("/id/{id}")
    public ResponseEntity<CloudflareWorkerResponse> getWorkerById(

            @PathVariable Long id

    ) {

        return ResponseEntity.ok(

                cloudflareWorkerService.getWorkerById(id)
        );
    }

    @GetMapping("/account/{accountId}")
    public ResponseEntity<List<CloudflareWorkerResponse>>
            getWorkersByAccountId(

                    @PathVariable String accountId

            ) {

        return ResponseEntity.ok(

                cloudflareWorkerService
                        .getWorkersByAccountId(accountId)
        );
    }

    @GetMapping("/account/{accountId}/{workerId}")
    public ResponseEntity<CloudflareWorkerResponse> getWorker(

            @PathVariable String accountId,

            @PathVariable String workerId

    ) {

        return ResponseEntity.ok(

                cloudflareWorkerService.getWorker(

                        accountId,

                        workerId
                )
        );
    }

    @GetMapping("/account/{accountId}/{workerId}/details")
    public ResponseEntity<Map<String, Object>> getWorkerDetails(

            @PathVariable String accountId,

            @PathVariable String workerId

    ) {

        return ResponseEntity.ok(

                cloudflareWorkerService.getWorkerDetails(

                        accountId,

                        workerId
                )
        );
    }

    // ==================================================
    // SYNCHRONIZATION
    // ==================================================

    @PostMapping("/account/{accountId}/sync")
    public ResponseEntity<List<CloudflareWorkerResponse>>
            syncWorkers(

                    @PathVariable String accountId,

                    @RequestParam(defaultValue = "false")
                    boolean removeMissing

            ) {

        return ResponseEntity.ok(

                cloudflareWorkerService.syncWorkers(

                        accountId,

                        removeMissing
                )
        );
    }

    @PostMapping("/account/{accountId}/{workerId}/sync")
    public ResponseEntity<CloudflareWorkerResponse> syncWorker(

            @PathVariable String accountId,

            @PathVariable String workerId

    ) {

        return ResponseEntity.ok(

                cloudflareWorkerService.syncWorker(

                        accountId,

                        workerId
                )
        );
    }

    // ==================================================
    // SOURCE CODE
    // ==================================================

    @GetMapping("/account/{accountId}/{workerId}/source")
    public ResponseEntity<byte[]> downloadSource(

            @PathVariable String accountId,

            @PathVariable String workerId

    ) {

        ResponseEntity<byte[]> response =
                cloudflareWorkerService.downloadSource(

                        accountId,

                        workerId
                );

        MediaType contentType =
                response.getHeaders().getContentType();

        return ResponseEntity.ok()

                .contentType(
                        contentType != null
                                ? contentType
                                : MediaType.APPLICATION_OCTET_STREAM
                )

                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"worker-source\""
                )

                .header("X-Content-Type-Options", "nosniff")

                .header(HttpHeaders.CACHE_CONTROL, "no-store")

                .body(response.getBody());
    }

    @PutMapping("/account/{accountId}/{workerId}/source")
    public ResponseEntity<CloudflareWorkerResponse> uploadSource(

            @PathVariable String accountId,

            @PathVariable String workerId,

            @Valid
            @RequestBody CloudflareWorkerSourceRequest request

    ) {

        return ResponseEntity.ok(

                cloudflareWorkerService.uploadSource(

                        accountId,

                        workerId,

                        request
                )
        );
    }

    // ==================================================
    // SETTINGS
    // ==================================================

    @GetMapping("/account/{accountId}/{workerId}/script-settings")
    public ResponseEntity<JsonNode> getScriptSettings(

            @PathVariable String accountId,

            @PathVariable String workerId

    ) {

        return ResponseEntity.ok(

                cloudflareWorkerService.getScriptSettings(

                        accountId,

                        workerId
                )
        );
    }

    @GetMapping("/account/{accountId}/{workerId}/settings")
    public ResponseEntity<JsonNode> getSettings(

            @PathVariable String accountId,

            @PathVariable String workerId

    ) {

        return ResponseEntity.ok(

                cloudflareWorkerService.getSettings(

                        accountId,

                        workerId
                )
        );
    }

    @PatchMapping("/account/{accountId}/{workerId}/settings")
    public ResponseEntity<JsonNode> updateSettings(

            @PathVariable String accountId,

            @PathVariable String workerId,

            @RequestBody Map<String, Object> settings

    ) {

        return ResponseEntity.ok(

                cloudflareWorkerService.updateSettings(

                        accountId,

                        workerId,

                        settings
                )
        );
    }

    // ==================================================
    // SECRETS
    // ==================================================

    @GetMapping("/account/{accountId}/{workerId}/secrets")
    public ResponseEntity<List<Map<String, String>>> getSecrets(

            @PathVariable String accountId,

            @PathVariable String workerId

    ) {

        return ResponseEntity.ok(

                cloudflareWorkerService.getSecrets(

                        accountId,

                        workerId
                )
        );
    }

    @PutMapping("/account/{accountId}/{workerId}/secrets")
    public ResponseEntity<Void> putSecret(

            @PathVariable String accountId,

            @PathVariable String workerId,

            @Valid
            @RequestBody CloudflareWorkerSecretRequest request

    ) {

        cloudflareWorkerService.putSecret(

                accountId,

                workerId,

                request
        );

        return ResponseEntity.noContent().build();
    }

    @DeleteMapping(
            "/account/{accountId}/{workerId}/secrets/{secretName}"
    )
    public ResponseEntity<Void> deleteSecret(

            @PathVariable String accountId,

            @PathVariable String workerId,

            @PathVariable String secretName

    ) {

        cloudflareWorkerService.deleteSecret(

                accountId,

                workerId,

                secretName
        );

        return ResponseEntity.noContent().build();
    }

    // ==================================================
    // VERSIONS
    // ==================================================

    @GetMapping("/account/{accountId}/{workerId}/versions")
    public ResponseEntity<JsonNode> getVersions(

            @PathVariable String accountId,

            @PathVariable String workerId,

            @RequestParam(defaultValue = "1")
            @Min(1)
            int page,

            @RequestParam(defaultValue = "20")
            @Min(1)
            @Max(100)
            int perPage

    ) {

        return ResponseEntity.ok(

                cloudflareWorkerService.getVersions(

                        accountId,

                        workerId,

                        page,

                        perPage
                )
        );
    }

    @GetMapping(
            "/account/{accountId}/{workerId}/versions/{versionId}"
    )
    public ResponseEntity<JsonNode> getVersion(

            @PathVariable String accountId,

            @PathVariable String workerId,

            @PathVariable String versionId

    ) {

        return ResponseEntity.ok(

                cloudflareWorkerService.getVersion(

                        accountId,

                        workerId,

                        versionId
                )
        );
    }

    // ==================================================
    // DEPLOYMENTS
    // ==================================================

    @GetMapping("/account/{accountId}/{workerId}/deployments")
    public ResponseEntity<JsonNode> getDeployments(

            @PathVariable String accountId,

            @PathVariable String workerId

    ) {

        return ResponseEntity.ok(

                cloudflareWorkerService.getDeployments(

                        accountId,

                        workerId
                )
        );
    }

    // ==================================================
    // SCHEDULES
    // ==================================================

    @GetMapping("/account/{accountId}/{workerId}/schedules")
    public ResponseEntity<JsonNode> getSchedules(

            @PathVariable String accountId,

            @PathVariable String workerId

    ) {

        return ResponseEntity.ok(

                cloudflareWorkerService.getSchedules(

                        accountId,

                        workerId
                )
        );
    }

    // ==================================================
    // SUBDOMAINS
    // ==================================================

    @GetMapping("/account/{accountId}/{workerId}/subdomain")
    public ResponseEntity<JsonNode> getSubdomain(

            @PathVariable String accountId,

            @PathVariable String workerId

    ) {

        return ResponseEntity.ok(

                cloudflareWorkerService.getSubdomain(

                        accountId,

                        workerId
                )
        );
    }

    @GetMapping("/account/{accountId}/account-subdomain")
    public ResponseEntity<JsonNode> getAccountSubdomain(

            @PathVariable String accountId

    ) {

        return ResponseEntity.ok(

                cloudflareWorkerService.getAccountSubdomain(
                        accountId
                )
        );
    }

    // ==================================================
    // DOMAINS
    // ==================================================

    @GetMapping("/account/{accountId}/domains")
    public ResponseEntity<JsonNode> getDomains(

            @PathVariable String accountId

    ) {

        return ResponseEntity.ok(

                cloudflareWorkerService.getDomains(accountId)
        );
    }
}