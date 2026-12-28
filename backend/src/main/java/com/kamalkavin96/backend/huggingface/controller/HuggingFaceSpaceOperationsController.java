package com.kamalkavin96.backend.huggingface.controller;

import com.kamalkavin96.backend.huggingface.services.HuggingFaceSpaceAccess;
import com.kamalkavin96.backend.huggingface.services.HuggingFaceLogAuthorization;
import com.kamalkavin96.backend.huggingface.services.HuggingFaceSpaceEnvironmentService;
import com.kamalkavin96.backend.huggingface.services.HuggingFaceSpaceLogService;
import jakarta.servlet.http.HttpServletRequest;
import java.io.IOException;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

/** Existing /api/v1/huggingface/** security scope protects all routes. */
@RestController
@RequestMapping("/api/v1/huggingface/spaces/account/{accountId}/{owner}/{spaceName}")
public class HuggingFaceSpaceOperationsController {
    private final HuggingFaceSpaceAccess access;
    private final HuggingFaceSpaceEnvironmentService environment;
    private final HuggingFaceSpaceLogService logs;
    private final HuggingFaceLogAuthorization logAuthorization;

    public HuggingFaceSpaceOperationsController(HuggingFaceSpaceAccess access,
            HuggingFaceSpaceEnvironmentService environment, HuggingFaceSpaceLogService logs, HuggingFaceLogAuthorization logAuthorization) {
        this.access = access;
        this.environment = environment;
        this.logs = logs;
        this.logAuthorization = logAuthorization;
    }

    @GetMapping(value = "/environment", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<HuggingFaceSpaceEnvironmentService.Environment> environment(
            @PathVariable String accountId, @PathVariable String owner, @PathVariable String spaceName) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(environment.list(access.resolve(accountId, owner, spaceName)));
    }

    @PostMapping(value = "/environment/bulk", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    @io.swagger.v3.oas.annotations.Operation(summary = "Upsert one or more Space variables/secrets",
            description = "All entries are validated before writes. Results are per key; secret values are write-only.",
            requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(required = true,
                    content = @io.swagger.v3.oas.annotations.media.Content(mediaType = "application/json",
                            schema = @io.swagger.v3.oas.annotations.media.Schema(implementation = BulkRequest.class))))
    public ResponseEntity<HuggingFaceSpaceEnvironmentService.BulkResult> upsert(
            @PathVariable String accountId, @PathVariable String owner, @PathVariable String spaceName,
            HttpServletRequest request) throws IOException {
        var target = access.resolve(accountId, owner, spaceName);
        if (request.getContentLengthLong() > HuggingFaceSpaceEnvironmentService.MAX_BODY)
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "Import exceeds 512 KiB");
        byte[] bytes = request.getInputStream().readNBytes(HuggingFaceSpaceEnvironmentService.MAX_BODY + 1);
        try {
            return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(environment.upsert(target, environment.parse(bytes)));
        } finally { java.util.Arrays.fill(bytes, (byte) 0); }
    }

    /** OpenAPI schema only; actual request decoding is size-bounded before JSON parsing. */
    public record BulkRequest(java.util.List<HuggingFaceSpaceEnvironmentService.Entry> entries) {}

    @GetMapping(value = "/logs/{type}", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public ResponseEntity<SseEmitter> logs(
            @PathVariable String accountId, @PathVariable String owner, @PathVariable String spaceName,
            @PathVariable String type, @RequestParam(defaultValue = "200") int tail, HttpServletRequest request) {
        var target = access.resolve(accountId, owner, spaceName);
        var authorized = logAuthorization.capture(request);
        SseEmitter emitter = logs.open(target, type, tail, () -> {
            if (!authorized.getAsBoolean()) return false;
            // Close a still-open provider connection if this Space/account is removed or its token changes.
            return target.equals(access.resolve(accountId, owner, spaceName));
        });
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .header("X-Accel-Buffering", "no").contentType(MediaType.TEXT_EVENT_STREAM).body(emitter);
    }
}
