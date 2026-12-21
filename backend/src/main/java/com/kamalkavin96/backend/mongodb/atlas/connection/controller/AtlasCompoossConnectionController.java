package com.kamalkavin96.backend.mongodb.atlas.connection.controller;

import com.kamalkavin96.backend.mongodb.atlas.common.AtlasConstants;
import com.kamalkavin96.backend.mongodb.atlas.connection.service.AtlasCompoossConnectionService;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping(AtlasConstants.API_BASE_PATH)
public class AtlasCompoossConnectionController {
    private final AtlasCompoossConnectionService service;

    public AtlasCompoossConnectionController(AtlasCompoossConnectionService service) {
        this.service = service;
    }

    @GetMapping("/connection-tools/compooss")
    public ResponseEntity<Map<String, Object>> configuration() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(Map.of("url", service.hostedUrl(), "exportEnabled", service.exportAvailable()));
    }

    @PostMapping(value = "/clusters/{clusterId}/connections/{connectionId}/export-uri",
            produces = MediaType.TEXT_PLAIN_VALUE)
    public ResponseEntity<String> exportUri(
            @PathVariable UUID clusterId,
            @PathVariable UUID connectionId,
            @RequestHeader(value = "X-Atlas-Export-Key", required = false) String exportKey) {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .header("Pragma", "no-cache")
                .contentType(MediaType.TEXT_PLAIN)
                .body(service.exportUri(clusterId, connectionId, exportKey));
    }
}
