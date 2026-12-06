package com.kamalkavin96.backend.cloudflare.services;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.cloudflare.client.CloudflareDnsRecordApiClient;
import com.kamalkavin96.backend.cloudflare.client.CloudflareZoneApiClient;
import com.kamalkavin96.backend.cloudflare.client.CloudflareTunnelApiClient;

import com.kamalkavin96.backend.cloudflare.dto.request.dns.CloudflareDnsRecordRequest;
import com.kamalkavin96.backend.cloudflare.dto.request.dns.CloudflareTunnelDnsRequest;

import com.kamalkavin96.backend.cloudflare.dto.response.dns.CloudflareDnsRecordResponse;
import com.kamalkavin96.backend.cloudflare.dto.response.dns.CloudflareDnsRecordResponseDto;

import com.kamalkavin96.backend.cloudflare.entity.CloudflareAccountEntity;
import com.kamalkavin96.backend.cloudflare.entity.CloudflareZoneEntity;
import com.kamalkavin96.backend.cloudflare.entity.CloudflareDnsRecordEntity;

import com.kamalkavin96.backend.cloudflare.mapper.CloudflareDnsRecordMapper;

import com.kamalkavin96.backend.cloudflare.repository.CloudflareAccountRepository;
import com.kamalkavin96.backend.cloudflare.repository.CloudflareZoneRepository;
import com.kamalkavin96.backend.cloudflare.repository.CloudflareDnsRecordRepository;

import lombok.RequiredArgsConstructor;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Service
@RequiredArgsConstructor
public class CloudflareDnsRecordService {

    private final CloudflareDnsRecordApiClient
            cloudflareDnsRecordApiClient;

    private final CloudflareZoneApiClient
            cloudflareZoneApiClient;

    private final CloudflareTunnelApiClient
            cloudflareTunnelApiClient;

    private final CloudflareAccountRepository
            cloudflareAccountRepository;

    private final CloudflareZoneRepository
            cloudflareZoneRepository;

    private final CloudflareDnsRecordRepository
            cloudflareDnsRecordRepository;

    private final CloudflareDnsRecordPersistenceService
            cloudflareDnsRecordPersistenceService;

    private final ObjectMapper objectMapper;

    // ==================================================
    // CREATE DNS RECORD
    // ==================================================

    public CloudflareDnsRecordResponse createDnsRecord(
            String accountId,
            String zoneId,
            CloudflareDnsRecordRequest request) {

        DnsContext context =
                getVerifiedContext(accountId, zoneId);

        validateCreateRequest(request);

        JsonNode response =
                cloudflareDnsRecordApiClient.createDnsRecord(
                        zoneId,
                        context.apiToken(),
                        buildPayload(request)
                );

        return saveRecord(context, response, null);
    }

    // ==================================================
    // UPDATE DNS RECORD
    // ==================================================

    public CloudflareDnsRecordResponse updateDnsRecord(
            String accountId,
            String zoneId,
            String recordId,
            CloudflareDnsRecordRequest request) {

        DnsContext context =
                getVerifiedContext(accountId, zoneId);

        Map<String, Object> payload =
                buildPayload(request);

        if (payload.isEmpty()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "At least one DNS property is required"
            );
        }

        JsonNode response =
                cloudflareDnsRecordApiClient.updateDnsRecord(
                        zoneId,
                        recordId,
                        context.apiToken(),
                        payload
                );

        return saveRecord(
                context,
                response,
                recordId
        );
    }

    // ==================================================
    // REPLACE DNS RECORD
    // ==================================================

    public CloudflareDnsRecordResponse replaceDnsRecord(
            String accountId,
            String zoneId,
            String recordId,
            CloudflareDnsRecordRequest request) {

        DnsContext context =
                getVerifiedContext(accountId, zoneId);

        validateCreateRequest(request);

        JsonNode response =
                cloudflareDnsRecordApiClient.replaceDnsRecord(
                        zoneId,
                        recordId,
                        context.apiToken(),
                        buildPayload(request)
                );

        return saveRecord(context, response, recordId);
    }

    // ==================================================
    // DELETE DNS RECORD
    // ==================================================

    public void deleteDnsRecord(
            String accountId,
            String zoneId,
            String recordId) {

        DnsContext context =
                getVerifiedContext(accountId, zoneId);

        cloudflareDnsRecordApiClient.deleteDnsRecord(
                zoneId,
                recordId,
                context.apiToken()
        );

        cloudflareDnsRecordPersistenceService.deleteDnsRecord(
                accountId,
                zoneId,
                recordId,
                context.apiToken()
        );
    }

    // ==================================================
    // GET ALL LOCAL RECORDS
    // ==================================================

    @Transactional(readOnly = true)
    public List<CloudflareDnsRecordResponse> getAllDnsRecords() {

        return CloudflareDnsRecordMapper.toResponseList(

                cloudflareDnsRecordRepository
                        .findAllByOrderByNameAsc()
        );
    }

    // ==================================================
    // GET RECORDS BY ACCOUNT
    // ==================================================

    @Transactional(readOnly = true)
    public List<CloudflareDnsRecordResponse> getDnsRecordsByAccount(
            String accountId) {

        getAccount(accountId);

        return CloudflareDnsRecordMapper.toResponseList(

                cloudflareDnsRecordRepository
                        .findByAccountIdOrderByNameAsc(
                                accountId
                        )
        );
    }

    // ==================================================
    // GET RECORDS BY ZONE
    // ==================================================

    @Transactional(readOnly = true)
    public List<CloudflareDnsRecordResponse> getDnsRecordsByZone(
            String accountId,
            String zoneId) {

        getZone(accountId, zoneId);

        return CloudflareDnsRecordMapper.toResponseList(

                cloudflareDnsRecordRepository
                        .findByAccountIdAndZoneIdOrderByNameAsc(
                                accountId,
                                zoneId
                        )
        );
    }

    // ==================================================
    // GET RECORDS BY TYPE
    // ==================================================

    @Transactional(readOnly = true)
    public List<CloudflareDnsRecordResponse> getDnsRecordsByType(
            String accountId,
            String zoneId,
            String type) {

        getZone(accountId, zoneId);

        return CloudflareDnsRecordMapper.toResponseList(

                cloudflareDnsRecordRepository
                        .findByAccountIdAndZoneIdAndType(
                                accountId,
                                zoneId,
                                type.toUpperCase(Locale.ROOT)
                        )
        );
    }

    // ==================================================
    // GET DNS RECORD BY DATABASE ID
    // ==================================================

    @Transactional(readOnly = true)
    public CloudflareDnsRecordResponse getDnsRecordById(
            Long id) {

        return cloudflareDnsRecordRepository.findById(id)

                .map(CloudflareDnsRecordMapper::toResponse)

                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "DNS record not found"
                        ));
    }

    // ==================================================
    // GET INDIVIDUAL DNS RECORD
    // ==================================================

    @Transactional(readOnly = true)
    public CloudflareDnsRecordResponse getDnsRecord(
            String accountId,
            String zoneId,
            String recordId) {

        return CloudflareDnsRecordMapper.toResponse(

                getDnsRecordEntity(
                        accountId,
                        zoneId,
                        recordId
                )
        );
    }

    // ==================================================
    // GET RAW DNS DETAILS
    // ==================================================

    @Transactional(readOnly = true)
    public Map<String, Object> getDnsRecordDetails(
            String accountId,
            String zoneId,
            String recordId) {

        return getDnsRecordEntity(
                accountId,
                zoneId,
                recordId
        ).getRecordDetails();
    }

    // ==================================================
    // SYNC ALL DNS RECORDS IN ZONE
    // ==================================================

    public List<CloudflareDnsRecordResponse> syncDnsRecords(
            String accountId,
            String zoneId,
            boolean removeMissing) {

        DnsContext context =
                getVerifiedContext(accountId, zoneId);

        return syncDnsRecords(context, removeMissing);
    }

    private List<CloudflareDnsRecordResponse> syncDnsRecords(
            DnsContext context,
            boolean removeMissing) {

        List<JsonNode> records =
                cloudflareDnsRecordApiClient.getDnsRecords(
                        context.zoneId(),
                        context.apiToken()
                );

        List<CloudflareDnsRecordEntity> entities =
                records.stream()

                        .map(record ->
                                toEntity(
                                        context,
                                        record,
                                        null
                                ))

                        .toList();

        return cloudflareDnsRecordPersistenceService
                .reconcileDnsRecords(
                        context.accountId(),
                        context.zoneId(),
                        entities,
                        context.apiToken(),
                        removeMissing
                );
    }

    // ==================================================
    // SYNC INDIVIDUAL DNS RECORD
    // ==================================================

    public CloudflareDnsRecordResponse syncDnsRecord(
            String accountId,
            String zoneId,
            String recordId) {

        DnsContext context =
                getVerifiedContext(accountId, zoneId);

        JsonNode response =
                cloudflareDnsRecordApiClient.getDnsRecord(
                        zoneId,
                        recordId,
                        context.apiToken()
                );

        return saveRecord(
                context,
                response,
                recordId
        );
    }

    // ==================================================
    // ENABLE OR DISABLE PROXY
    // ==================================================

    public CloudflareDnsRecordResponse updateProxy(
            String accountId,
            String zoneId,
            String recordId,
            boolean proxied) {

        DnsContext context =
                getVerifiedContext(accountId, zoneId);

        JsonNode currentRecord =
                cloudflareDnsRecordApiClient.getDnsRecord(
                        zoneId,
                        recordId,
                        context.apiToken()
                );

        if (proxied
                && !currentRecord.path("proxiable")
                        .asBoolean(false)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "This DNS record does not support proxying"
            );
        }

        JsonNode response =
                cloudflareDnsRecordApiClient.updateDnsRecord(
                        zoneId,
                        recordId,
                        context.apiToken(),
                        Map.of("proxied", proxied)
                );

        return saveRecord(
                context,
                response,
                recordId
        );
    }

    // ==================================================
    // CREATE CLOUDFLARE TUNNEL CNAME
    // ==================================================

    public CloudflareDnsRecordResponse createTunnelDnsRecord(
            String accountId,
            String zoneId,
            CloudflareTunnelDnsRequest request) {

        DnsContext context =
                getVerifiedContext(accountId, zoneId);

        JsonNode tunnel =
                cloudflareTunnelApiClient.getTunnel(
                        accountId,
                        request.tunnelId(),
                        context.apiToken()
                );

        if (!request.tunnelId().equals(
                    tunnel.path("id").asText(""))
                || !tunnel.path("deleted_at").isMissingNode()
                    && !tunnel.path("deleted_at").isNull()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid or deleted Cloudflare tunnel"
            );
        }

        Map<String, Object> payload =
                new LinkedHashMap<>();

        payload.put("type", "CNAME");

        payload.put(
                "name",
                request.hostname()
        );

        payload.put(
                "content",
                request.tunnelId() + ".cfargotunnel.com"
        );

        payload.put("proxied", true);

        payload.put("ttl", 1);

        if (request.comment() != null) {

            payload.put(
                    "comment",
                    request.comment()
            );
        }

        JsonNode response =
                cloudflareDnsRecordApiClient.createDnsRecord(
                        zoneId,
                        context.apiToken(),
                        payload
                );

        return saveRecord(context, response, null);
    }

    // ==================================================
    // BATCH DNS OPERATIONS
    // ==================================================

    public JsonNode batchDnsRecords(
            String accountId,
            String zoneId,
            Map<String, Object> request) {

        DnsContext context =
                getVerifiedContext(accountId, zoneId);

        if (request == null || request.isEmpty()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Batch request cannot be empty"
            );
        }

        if (!SetHolder.BATCH_KEYS.containsAll(
                request.keySet())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Unsupported DNS batch operation"
            );
        }

        JsonNode response =
                cloudflareDnsRecordApiClient.batchDnsRecords(
                        zoneId,
                        context.apiToken(),
                        request
                );

        // Refresh the complete local inventory after
        // successful remote batch execution.
        syncDnsRecords(context, true);

        return response;
    }

    private static final class SetHolder {

        private static final java.util.Set<String> BATCH_KEYS =
                java.util.Set.of(
                        "deletes",
                        "patches",
                        "puts",
                        "posts"
                );
    }

    // ==================================================
    // PRIVATE METHODS
    // ==================================================

    private CloudflareDnsRecordResponse saveRecord(
            DnsContext context,
            JsonNode response,
            String expectedRecordId) {

        CloudflareDnsRecordEntity entity =
                toEntity(
                        context,
                        response,
                        expectedRecordId
                );

        return cloudflareDnsRecordPersistenceService
                .upsertDnsRecord(
                        entity,
                        context.apiToken()
                );
    }

    private CloudflareDnsRecordEntity toEntity(
            DnsContext context,
            JsonNode recordDetails,
            String expectedRecordId) {

        if (recordDetails == null
                || !recordDetails.isObject()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Invalid Cloudflare DNS response"
            );
        }

        CloudflareDnsRecordResponseDto record =
                objectMapper.treeToValue(
                        recordDetails,
                        CloudflareDnsRecordResponseDto.class
                );

        if (record == null
                || record.id() == null
                || record.id().isBlank()
                || record.name() == null
                || record.name().isBlank()
                || record.type() == null
                || record.type().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Invalid DNS record metadata"
            );
        }

        if (expectedRecordId != null
                && !expectedRecordId.equals(record.id())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Unexpected DNS record identifier"
            );
        }

        Map<String, Object> details =
                objectMapper.convertValue(
                        recordDetails,
                        new TypeReference<Map<String, Object>>() {
                        }
                );

        return CloudflareDnsRecordMapper.toEntity(
                context.accountId(),
                context.zoneId(),
                context.zoneName(),
                record,
                details
        );
    }

    private CloudflareAccountEntity getAccount(
            String accountId) {

        return cloudflareAccountRepository

                .findByAccountId(accountId)

                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Cloudflare account not found"
                        ));
    }

    private CloudflareZoneEntity getZone(
            String accountId,
            String zoneId) {

        return cloudflareZoneRepository

                .findByAccountIdAndZoneId(
                        accountId,
                        zoneId
                )

                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Cloudflare zone not found"
                        ));
    }

    private CloudflareDnsRecordEntity getDnsRecordEntity(
            String accountId,
            String zoneId,
            String recordId) {

        return cloudflareDnsRecordRepository

                .findByAccountIdAndZoneIdAndRecordId(
                        accountId,
                        zoneId,
                        recordId
                )

                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "DNS record not found"
                        ));
    }

    // ==================================================
    // VERIFY ACCOUNT AND ZONE OWNERSHIP
    // ==================================================

    private DnsContext getVerifiedContext(
            String accountId,
            String zoneId) {

        CloudflareAccountEntity account =
                getAccount(accountId);

        CloudflareZoneEntity zone =
                getZone(accountId, zoneId);

        JsonNode remoteZone =
                cloudflareZoneApiClient.getZone(
                        zoneId,
                        account.getApiToken()
                );

        String remoteAccountId =
                remoteZone.path("account")
                        .path("id")
                        .asText("");

        String remoteZoneId =
                remoteZone.path("id").asText("");

        if (!accountId.equals(remoteAccountId)
                || !zoneId.equals(remoteZoneId)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Zone does not belong to the requested account"
            );
        }

        return new DnsContext(
                accountId,
                zoneId,
                remoteZone.path("name").asText(zone.getName()),
                account.getApiToken()
        );
    }

    // ==================================================
    // BUILD CLOUDFLARE REQUEST PAYLOAD
    // ==================================================

    private Map<String, Object> buildPayload(
            CloudflareDnsRecordRequest request) {

        Map<String, Object> payload =
                new LinkedHashMap<>();

        if (request.type() != null) {

            payload.put(
                    "type",
                    request.type().trim()
                            .toUpperCase(Locale.ROOT)
            );
        }

        if (request.name() != null) {
            payload.put("name", request.name().trim());
        }

        if (request.content() != null) {
            payload.put("content", request.content());
        }

        if (request.ttl() != null) {
            payload.put("ttl", request.ttl());
        }

        if (request.proxied() != null) {
            payload.put("proxied", request.proxied());
        }

        if (request.priority() != null) {
            payload.put("priority", request.priority());
        }

        if (request.comment() != null) {
            payload.put("comment", request.comment());
        }

        if (request.tags() != null) {
            payload.put("tags", request.tags());
        }

        if (request.data() != null) {
            payload.put("data", request.data());
        }

        if (request.settings() != null) {
            payload.put("settings", request.settings());
        }

        return payload;
    }

    private void validateCreateRequest(
            CloudflareDnsRecordRequest request) {

        if (request.type() == null
                || request.type().isBlank()
                || request.name() == null
                || request.name().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "DNS record type and name are required"
            );
        }

        if (request.content() == null
                && (request.data() == null
                    || request.data().isEmpty())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "DNS record content or data is required"
            );
        }
    }

    // Internal context; never returned to frontend.
    private record DnsContext(
            String accountId,
            String zoneId,
            String zoneName,
            String apiToken
    ) {

        @Override
        public String toString() {

            return "DnsContext[accountId=" + accountId
                    + ", zoneId=" + zoneId
                    + ", apiToken=REDACTED]";
        }
    }
}