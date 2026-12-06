package com.kamalkavin96.backend.cloudflare.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.kamalkavin96.backend.cloudflare.dto.request.dns.CloudflareDnsRecordRequest;
import com.kamalkavin96.backend.cloudflare.dto.request.dns.CloudflareTunnelDnsRequest;
import com.kamalkavin96.backend.cloudflare.dto.response.dns.CloudflareDnsRecordResponse;
import com.kamalkavin96.backend.cloudflare.services.CloudflareDnsRecordService;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import tools.jackson.databind.JsonNode;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/cloudflare/dns-records")
public class CloudflareDnsRecordController {

    private static final String ZONE_PATH =
            "/account/{accountId}/zone/{zoneId}";

    private static final String RECORD_PATH =
            ZONE_PATH + "/{recordId}";

    private final CloudflareDnsRecordService
            cloudflareDnsRecordService;

    // ==================================================
    // CREATE DNS RECORD
    // ==================================================

    @PostMapping(ZONE_PATH)
    public ResponseEntity<CloudflareDnsRecordResponse> createDnsRecord(
            @PathVariable String accountId,
            @PathVariable String zoneId,
            @RequestBody CloudflareDnsRecordRequest request) {

        return ResponseEntity.status(HttpStatus.CREATED)

                .body(
                        cloudflareDnsRecordService.createDnsRecord(
                                accountId,
                                zoneId,
                                request
                        )
                );
    }

    // ==================================================
    // UPDATE DNS RECORD
    // ==================================================

    @PatchMapping(RECORD_PATH)
    public ResponseEntity<CloudflareDnsRecordResponse> updateDnsRecord(
            @PathVariable String accountId,
            @PathVariable String zoneId,
            @PathVariable String recordId,
            @RequestBody CloudflareDnsRecordRequest request) {

        return ResponseEntity.ok(

                cloudflareDnsRecordService.updateDnsRecord(
                        accountId,
                        zoneId,
                        recordId,
                        request
                )
        );
    }

    // ==================================================
    // REPLACE DNS RECORD
    // ==================================================

    @PutMapping(RECORD_PATH)
    public ResponseEntity<CloudflareDnsRecordResponse> replaceDnsRecord(
            @PathVariable String accountId,
            @PathVariable String zoneId,
            @PathVariable String recordId,
            @RequestBody CloudflareDnsRecordRequest request) {

        return ResponseEntity.ok(

                cloudflareDnsRecordService.replaceDnsRecord(
                        accountId,
                        zoneId,
                        recordId,
                        request
                )
        );
    }

    // ==================================================
    // DELETE DNS RECORD
    // ==================================================

    @DeleteMapping(RECORD_PATH)
    public ResponseEntity<Void> deleteDnsRecord(
            @PathVariable String accountId,
            @PathVariable String zoneId,
            @PathVariable String recordId) {

        cloudflareDnsRecordService.deleteDnsRecord(
                accountId,
                zoneId,
                recordId
        );

        return ResponseEntity.noContent().build();
    }

    // ==================================================
    // GET ALL DNS RECORDS
    // ==================================================

    @GetMapping
    public ResponseEntity<List<CloudflareDnsRecordResponse>>
            getAllDnsRecords() {

        return ResponseEntity.ok(

                cloudflareDnsRecordService.getAllDnsRecords()
        );
    }

    // ==================================================
    // GET BY DATABASE ID
    // ==================================================

    @GetMapping("/id/{id}")
    public ResponseEntity<CloudflareDnsRecordResponse> getDnsRecordById(
            @PathVariable Long id) {

        return ResponseEntity.ok(

                cloudflareDnsRecordService.getDnsRecordById(id)
        );
    }

    // ==================================================
    // GET RECORDS BY ACCOUNT
    // ==================================================

    @GetMapping("/account/{accountId}")
    public ResponseEntity<List<CloudflareDnsRecordResponse>>
            getDnsRecordsByAccount(
                    @PathVariable String accountId) {

        return ResponseEntity.ok(

                cloudflareDnsRecordService
                        .getDnsRecordsByAccount(accountId)
        );
    }

    // ==================================================
    // GET RECORDS BY ZONE
    // ==================================================

    @GetMapping(ZONE_PATH)
    public ResponseEntity<List<CloudflareDnsRecordResponse>>
            getDnsRecordsByZone(
                    @PathVariable String accountId,
                    @PathVariable String zoneId) {

        return ResponseEntity.ok(

                cloudflareDnsRecordService.getDnsRecordsByZone(
                        accountId,
                        zoneId
                )
        );
    }

    // ==================================================
    // GET INDIVIDUAL DNS RECORD
    // ==================================================

    @GetMapping(RECORD_PATH)
    public ResponseEntity<CloudflareDnsRecordResponse> getDnsRecord(
            @PathVariable String accountId,
            @PathVariable String zoneId,
            @PathVariable String recordId) {

        return ResponseEntity.ok(

                cloudflareDnsRecordService.getDnsRecord(
                        accountId,
                        zoneId,
                        recordId
                )
        );
    }

    // ==================================================
    // GET RECORDS BY TYPE
    // ==================================================

    @GetMapping(ZONE_PATH + "/type/{type}")
    public ResponseEntity<List<CloudflareDnsRecordResponse>>
            getDnsRecordsByType(
                    @PathVariable String accountId,
                    @PathVariable String zoneId,
                    @PathVariable String type) {

        return ResponseEntity.ok(

                cloudflareDnsRecordService.getDnsRecordsByType(
                        accountId,
                        zoneId,
                        type
                )
        );
    }

    // ==================================================
    // GET RAW RECORD DETAILS
    // ==================================================

    @GetMapping(RECORD_PATH + "/details")
    public ResponseEntity<Map<String, Object>> getDnsRecordDetails(
            @PathVariable String accountId,
            @PathVariable String zoneId,
            @PathVariable String recordId) {

        return ResponseEntity.ok(

                cloudflareDnsRecordService.getDnsRecordDetails(
                        accountId,
                        zoneId,
                        recordId
                )
        );
    }

    // ==================================================
    // SYNC ALL DNS RECORDS
    // ==================================================

    @PostMapping(ZONE_PATH + "/sync")
    public ResponseEntity<List<CloudflareDnsRecordResponse>>
            syncDnsRecords(
                    @PathVariable String accountId,
                    @PathVariable String zoneId,
                    @RequestParam(defaultValue = "false")
                    boolean removeMissing) {

        return ResponseEntity.ok(

                cloudflareDnsRecordService.syncDnsRecords(
                        accountId,
                        zoneId,
                        removeMissing
                )
        );
    }

    // ==================================================
    // SYNC INDIVIDUAL RECORD
    // ==================================================

    @PostMapping(RECORD_PATH + "/sync")
    public ResponseEntity<CloudflareDnsRecordResponse> syncDnsRecord(
            @PathVariable String accountId,
            @PathVariable String zoneId,
            @PathVariable String recordId) {

        return ResponseEntity.ok(

                cloudflareDnsRecordService.syncDnsRecord(
                        accountId,
                        zoneId,
                        recordId
                )
        );
    }

    // ==================================================
    // UPDATE PROXY
    // ==================================================

    @PatchMapping(RECORD_PATH + "/proxy")
    public ResponseEntity<CloudflareDnsRecordResponse> updateProxy(
            @PathVariable String accountId,
            @PathVariable String zoneId,
            @PathVariable String recordId,
            @RequestParam boolean proxied) {

        return ResponseEntity.ok(

                cloudflareDnsRecordService.updateProxy(
                        accountId,
                        zoneId,
                        recordId,
                        proxied
                )
        );
    }

    // ==================================================
    // CREATE TUNNEL DNS RECORD
    // ==================================================

    @PostMapping(ZONE_PATH + "/tunnel")
    public ResponseEntity<CloudflareDnsRecordResponse>
            createTunnelDnsRecord(
                    @PathVariable String accountId,
                    @PathVariable String zoneId,
                    @Valid @RequestBody
                    CloudflareTunnelDnsRequest request) {

        return ResponseEntity.status(HttpStatus.CREATED)

                .body(
                        cloudflareDnsRecordService
                                .createTunnelDnsRecord(
                                        accountId,
                                        zoneId,
                                        request
                                )
                );
    }

    // ==================================================
    // BATCH DNS OPERATIONS
    // ==================================================

    @PostMapping(ZONE_PATH + "/batch")
    public ResponseEntity<JsonNode> batchDnsRecords(
            @PathVariable String accountId,
            @PathVariable String zoneId,
            @RequestBody Map<String, Object> request) {

        return ResponseEntity.ok(

                cloudflareDnsRecordService.batchDnsRecords(
                        accountId,
                        zoneId,
                        request
                )
        );
    }
}