package com.kamalkavin96.backend.cloudflare.services;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.cloudflare.client.CloudflareWorkerApiClient;
import com.kamalkavin96.backend.cloudflare.client.CloudflareWorkerScriptApiClient;
import com.kamalkavin96.backend.cloudflare.dto.request.worker.CloudflareWorkerCreateRequest;
import com.kamalkavin96.backend.cloudflare.dto.request.worker.CloudflareWorkerUpdateRequest;
import com.kamalkavin96.backend.cloudflare.dto.request.worker.CloudflareWorkerSourceRequest;
import com.kamalkavin96.backend.cloudflare.dto.request.worker.CloudflareWorkerSecretRequest;
import com.kamalkavin96.backend.cloudflare.dto.response.worker.CloudflareWorkerResponse;
import com.kamalkavin96.backend.cloudflare.dto.response.worker.CloudflareWorkerResponseDto;
import com.kamalkavin96.backend.cloudflare.entity.CloudflareAccountEntity;
import com.kamalkavin96.backend.cloudflare.entity.CloudflareWorkerEntity;
import com.kamalkavin96.backend.cloudflare.mapper.CloudflareWorkerMapper;
import com.kamalkavin96.backend.cloudflare.repository.CloudflareAccountRepository;
import com.kamalkavin96.backend.cloudflare.repository.CloudflareWorkerRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Service
@Slf4j
@RequiredArgsConstructor
public class CloudflareWorkerService {

    private final CloudflareWorkerApiClient
            cloudflareWorkerApiClient;

    private final CloudflareWorkerScriptApiClient
            cloudflareWorkerScriptApiClient;

    private final CloudflareAccountRepository
            cloudflareAccountRepository;

    private final CloudflareWorkerRepository
            cloudflareWorkerRepository;

    private final CloudflareWorkerPersistenceService
            cloudflareWorkerPersistenceService;

    private final ObjectMapper objectMapper;

    // ==================================================
    // CRUD OPERATIONS
    // ==================================================

    public CloudflareWorkerResponse createWorker(

            String accountId,

            CloudflareWorkerCreateRequest request

    ) {

        CloudflareAccountEntity account =
                getAccount(accountId);

        Map<String, Object> payload =
                new LinkedHashMap<>();

        payload.put("name", request.name());

        putIfNotNull(
                payload,
                "logpush",
                request.logpush()
        );

        putIfNotNull(
                payload,
                "tags",
                request.tags()
        );

        putIfNotNull(
                payload,
                "observability",
                request.observability()
        );

        putIfNotNull(
                payload,
                "subdomain",
                request.subdomain()
        );

        JsonNode response =
                cloudflareWorkerApiClient.createWorker(

                        accountId,

                        account.getApiToken(),

                        payload
                );

        CloudflareWorkerEntity entity =
                toEntity(accountId, response, null);

        return cloudflareWorkerPersistenceService.upsertWorker(

                entity,

                account.getApiToken()
        );
    }

    public CloudflareWorkerResponse updateWorker(

            String accountId,

            String workerId,

            CloudflareWorkerUpdateRequest request

    ) {

        CloudflareAccountEntity account =
                getAccount(accountId);

        Map<String, Object> payload =
                new LinkedHashMap<>();

        putIfNotNull(payload, "name", request.name());

        putIfNotNull(payload, "logpush", request.logpush());

        putIfNotNull(payload, "tags", request.tags());

        putIfNotNull(
                payload,
                "observability",
                request.observability()
        );

        putIfNotNull(
                payload,
                "subdomain",
                request.subdomain()
        );

        putIfNotNull(
                payload,
                "tail_consumers",
                request.tailConsumers()
        );

        if (payload.isEmpty()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "At least one update field is required"
            );
        }

        JsonNode response =
                cloudflareWorkerApiClient.updateWorker(

                        accountId,

                        workerId,

                        account.getApiToken(),

                        payload
                );

        CloudflareWorkerEntity entity =
                toEntity(accountId, response, workerId);

        return cloudflareWorkerPersistenceService.upsertWorker(

                entity,

                account.getApiToken()
        );
    }

    public void deleteWorker(

            String accountId,

            String workerId

    ) {

        CloudflareAccountEntity account =
                getAccount(accountId);

        cloudflareWorkerApiClient.deleteWorker(

                accountId,

                workerId,

                account.getApiToken()
        );

        cloudflareWorkerPersistenceService.deleteWorker(

                accountId,

                workerId,

                account.getApiToken()
        );
    }

    @Transactional(readOnly = true)
    public List<CloudflareWorkerResponse> getAllWorkers() {

        return CloudflareWorkerMapper.toResponseList(

                cloudflareWorkerRepository
                        .findAllByOrderByNameAsc()
        );
    }

    @Transactional(readOnly = true)
    public List<CloudflareWorkerResponse> getWorkersByAccountId(
            String accountId) {

        getAccount(accountId);

        return CloudflareWorkerMapper.toResponseList(

                cloudflareWorkerRepository
                        .findByAccountIdOrderByNameAsc(accountId)
        );
    }

    @Transactional(readOnly = true)
    public CloudflareWorkerResponse getWorkerById(Long id) {

        return cloudflareWorkerRepository.findById(id)

                .map(CloudflareWorkerMapper::toResponse)

                .orElseThrow(() ->
                        new ResponseStatusException(

                                HttpStatus.NOT_FOUND,

                                "Cloudflare Worker not found: " + id
                        )
                );
    }

    @Transactional(readOnly = true)
    public CloudflareWorkerResponse getWorker(

            String accountId,

            String workerId

    ) {

        return CloudflareWorkerMapper.toResponse(

                getWorkerEntity(accountId, workerId)
        );
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getWorkerDetails(

            String accountId,

            String workerId

    ) {

        return getWorkerEntity(accountId, workerId)

                .getWorkerDetails();
    }

    // ==================================================
    // SYNCHRONIZATION
    // ==================================================

    public List<CloudflareWorkerResponse> syncWorkers(

            String accountId,

            boolean removeMissing

    ) {

        CloudflareAccountEntity account =
                getAccount(accountId);

        List<JsonNode> workers =
                cloudflareWorkerApiClient.getWorkers(

                        accountId,

                        account.getApiToken()
                );

        List<CloudflareWorkerEntity> entities =
                workers.stream()

                        .map(worker ->
                                toEntity(accountId, worker, null))

                        .toList();

        return cloudflareWorkerPersistenceService.reconcileWorkers(

                accountId,

                entities,

                account.getApiToken(),

                removeMissing
        );
    }

    public CloudflareWorkerResponse syncWorker(

            String accountId,

            String workerId

    ) {

        CloudflareAccountEntity account =
                getAccount(accountId);

        JsonNode response =
                cloudflareWorkerApiClient.getWorker(

                        accountId,

                        workerId,

                        account.getApiToken()
                );

        CloudflareWorkerEntity entity =
                toEntity(accountId, response, workerId);

        return cloudflareWorkerPersistenceService.upsertWorker(

                entity,

                account.getApiToken()
        );
    }

    // ==================================================
    // SOURCE CODE
    // ==================================================

    public ResponseEntity<byte[]> downloadSource(

            String accountId,

            String workerId

    ) {

        WorkerContext context =
                getWorkerContext(accountId, workerId);

        return cloudflareWorkerScriptApiClient.downloadSource(

                accountId,

                context.scriptName(),

                context.apiToken()
        );
    }

    public CloudflareWorkerResponse uploadSource(

            String accountId,

            String workerId,

            CloudflareWorkerSourceRequest request

    ) {

        WorkerContext context =
                getWorkerContext(accountId, workerId);

        cloudflareWorkerScriptApiClient.uploadSource(

                accountId,

                context.scriptName(),

                context.apiToken(),

                request
        );

        return syncWorker(accountId, workerId);
    }

    // ==================================================
    // SETTINGS
    // ==================================================

    public JsonNode getScriptSettings(

            String accountId,

            String workerId

    ) {

        WorkerContext context =
                getWorkerContext(accountId, workerId);

        return cloudflareWorkerScriptApiClient.getScriptSettings(

                accountId,

                context.scriptName(),

                context.apiToken()
        );
    }

    public JsonNode getSettings(

            String accountId,

            String workerId

    ) {

        WorkerContext context =
                getWorkerContext(accountId, workerId);

        return cloudflareWorkerScriptApiClient.getSettings(

                accountId,

                context.scriptName(),

                context.apiToken()
        );
    }

    public JsonNode updateSettings(

            String accountId,

            String workerId,

            Map<String, Object> settings

    ) {

        if (settings == null || settings.isEmpty()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Worker settings cannot be empty"
            );
        }

        WorkerContext context =
                getWorkerContext(accountId, workerId);

        JsonNode response =
                cloudflareWorkerScriptApiClient.updateSettings(

                        accountId,

                        context.scriptName(),

                        context.apiToken(),

                        settings
                );

        syncWorker(accountId, workerId);

        return response;
    }

    // ==================================================
    // SECRETS
    // ==================================================

    public List<Map<String, String>> getSecrets(

            String accountId,

            String workerId

    ) {

        WorkerContext context =
                getWorkerContext(accountId, workerId);

        JsonNode secrets =
                cloudflareWorkerScriptApiClient.getSecrets(

                        accountId,

                        context.scriptName(),

                        context.apiToken()
                );

        if (!secrets.isArray()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Invalid Worker secrets response"
            );
        }

        List<Map<String, String>> result =
                new java.util.ArrayList<>();

        for (JsonNode secret : secrets) {

            result.add(Map.of(

                    "name",
                    secret.path("name").asText(""),

                    "type",
                    secret.path("type").asText("")
            ));
        }

        return result;
    }

    public void putSecret(

            String accountId,

            String workerId,

            CloudflareWorkerSecretRequest request

    ) {

        WorkerContext context =
                getWorkerContext(accountId, workerId);

        cloudflareWorkerScriptApiClient.putSecret(

                accountId,

                context.scriptName(),

                context.apiToken(),

                request.name(),

                request.text()
        );
    }

    public void deleteSecret(

            String accountId,

            String workerId,

            String secretName

    ) {

        WorkerContext context =
                getWorkerContext(accountId, workerId);

        cloudflareWorkerScriptApiClient.deleteSecret(

                accountId,

                context.scriptName(),

                context.apiToken(),

                secretName
        );
    }

    // ==================================================
    // VERSIONS AND DEPLOYMENTS
    // ==================================================

    public JsonNode getVersions(

            String accountId,

            String workerId,

            int page,

            int perPage

    ) {

        WorkerContext context =
                getWorkerContext(accountId, workerId);

        return cloudflareWorkerScriptApiClient.getVersions(

                accountId,

                context.scriptName(),

                context.apiToken(),

                page,

                perPage
        );
    }

    public JsonNode getVersion(

            String accountId,

            String workerId,

            String versionId

    ) {

        WorkerContext context =
                getWorkerContext(accountId, workerId);

        return cloudflareWorkerScriptApiClient.getVersion(

                accountId,

                context.scriptName(),

                context.apiToken(),

                versionId
        );
    }

    public JsonNode getDeployments(

            String accountId,

            String workerId

    ) {

        WorkerContext context =
                getWorkerContext(accountId, workerId);

        return cloudflareWorkerScriptApiClient.getDeployments(

                accountId,

                context.scriptName(),

                context.apiToken()
        );
    }

    // ==================================================
    // SCHEDULES AND DOMAINS
    // ==================================================

    public JsonNode getSchedules(

            String accountId,

            String workerId

    ) {

        WorkerContext context =
                getWorkerContext(accountId, workerId);

        return cloudflareWorkerScriptApiClient.getSchedules(

                accountId,

                context.scriptName(),

                context.apiToken()
        );
    }

    public JsonNode getSubdomain(

            String accountId,

            String workerId

    ) {

        WorkerContext context =
                getWorkerContext(accountId, workerId);

        return cloudflareWorkerScriptApiClient.getSubdomain(

                accountId,

                context.scriptName(),

                context.apiToken()
        );
    }

    public JsonNode getAccountSubdomain(String accountId) {

        CloudflareAccountEntity account =
                getAccount(accountId);

        return cloudflareWorkerScriptApiClient.getAccountSubdomain(

                accountId,

                account.getApiToken()
        );
    }

    public JsonNode getDomains(String accountId) {

        CloudflareAccountEntity account =
                getAccount(accountId);

        return cloudflareWorkerScriptApiClient.getDomains(

                accountId,

                account.getApiToken()
        );
    }

    // ==================================================
    // PRIVATE METHODS
    // ==================================================

    private CloudflareAccountEntity getAccount(
            String accountId) {

        return cloudflareAccountRepository

                .findByAccountId(accountId)

                .orElseThrow(() ->
                        new ResponseStatusException(

                                HttpStatus.NOT_FOUND,

                                "Cloudflare account not found: "
                                        + accountId
                        )
                );
    }

    private CloudflareWorkerEntity getWorkerEntity(

            String accountId,

            String workerId

    ) {

        return cloudflareWorkerRepository

                .findByAccountIdAndWorkerId(
                        accountId,
                        workerId
                )

                .orElseThrow(() ->
                        new ResponseStatusException(

                                HttpStatus.NOT_FOUND,

                                "Cloudflare Worker not found: "
                                        + workerId
                        )
                );
    }

    private WorkerContext getWorkerContext(

            String accountId,

            String workerId

    ) {

        CloudflareAccountEntity account =
                getAccount(accountId);

        // Resolve the current remote name using immutable Worker ID.
        // This prevents using an outdated name after a remote rename.

        JsonNode liveWorker =
                cloudflareWorkerApiClient.getWorker(

                        accountId,

                        workerId,

                        account.getApiToken()
                );

        CloudflareWorkerEntity worker =
                toEntity(accountId, liveWorker, workerId);

        return new WorkerContext(

                worker.getName(),

                account.getApiToken()
        );
    }

    private CloudflareWorkerEntity toEntity(

            String accountId,

            JsonNode workerDetails,

            String expectedWorkerId

    ) {

        if (workerDetails == null
                || !workerDetails.isObject()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Invalid Cloudflare Worker response"
            );
        }

        CloudflareWorkerResponseDto worker =
                objectMapper.treeToValue(

                        workerDetails,

                        CloudflareWorkerResponseDto.class
                );

        if (worker == null
                || worker.id() == null
                || worker.id().isBlank()
                || worker.name() == null
                || worker.name().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Invalid Cloudflare Worker metadata"
            );
        }

        if (expectedWorkerId != null
                && !expectedWorkerId.equals(worker.id())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Unexpected Cloudflare Worker identifier"
            );
        }

        Map<String, Object> details =
                objectMapper.convertValue(

                        workerDetails,

                        new TypeReference<Map<String, Object>>() {
                        }
                );

        return CloudflareWorkerMapper.toEntity(

                accountId,

                worker,

                details
        );
    }

    private void putIfNotNull(

            Map<String, Object> payload,

            String key,

            Object value

    ) {

        if (value != null) {

            payload.put(key, value);
        }
    }

    private record WorkerContext(

            String scriptName,

            String apiToken

    ) {

        @Override
        public String toString() {

            return "WorkerContext[scriptName="
                    + scriptName
                    + ", apiToken=REDACTED]";
        }
    }
}