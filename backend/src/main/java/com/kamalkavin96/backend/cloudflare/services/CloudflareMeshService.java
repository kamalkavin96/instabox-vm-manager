package com.kamalkavin96.backend.cloudflare.services;

import com.kamalkavin96.backend.cloudflare.client.CloudflareMeshApiClient;
import com.kamalkavin96.backend.cloudflare.dto.request.mesh.*;
import com.kamalkavin96.backend.cloudflare.dto.response.mesh.*;
import com.kamalkavin96.backend.cloudflare.entity.CloudflareAccountEntity;
import com.kamalkavin96.backend.cloudflare.entity.CloudflareMeshEntity;
import com.kamalkavin96.backend.cloudflare.mapper.CloudflareMeshMapper;
import com.kamalkavin96.backend.cloudflare.repository.CloudflareAccountRepository;
import com.kamalkavin96.backend.cloudflare.repository.CloudflareMeshRepository;
import com.kamalkavin96.backend.cloudflare.exception.CloudflareApiException;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class CloudflareMeshService {

    private final CloudflareMeshApiClient meshApiClient;

    private final CloudflareMeshRepository meshRepository;

    private final CloudflareAccountRepository accountRepository;

    private final CloudflareMeshPersistenceService persistenceService;

    private final ObjectMapper objectMapper;

    // CREATE

    public CloudflareMeshResponse createNode(

            String accountId,

            CloudflareMeshCreateRequest request

    ) {

        String token = getApiToken(accountId);

        JsonNode result = meshApiClient.createNode(
                accountId,
                token,
                request
        );

        return persistenceService.upsertNode(
                toEntity(accountId, null, result),
                token
        );
    }

    // UPDATE

    public CloudflareMeshResponse updateNode(

            String accountId,

            String nodeId,

            CloudflareMeshUpdateRequest request

    ) {

        String token = getApiToken(accountId);

        JsonNode result = meshApiClient.updateNode(
                accountId,
                nodeId,
                token,
                request
        );

        return persistenceService.upsertNode(
                toEntity(accountId, nodeId, result),
                token
        );
    }

    // DELETE

    public void deleteNode(

            String accountId,

            String nodeId

    ) {

        String token = getApiToken(accountId);

        meshApiClient.deleteNode(
                accountId,
                nodeId,
                token
        );

        persistenceService.deleteNode(
                accountId,
                nodeId,
                token
        );
    }

    // GET ALL

    @Transactional(readOnly = true)
    public List<CloudflareMeshResponse> getAllNodes() {

        return CloudflareMeshMapper.toResponseList(

                meshRepository.findAllByOrderByNameAsc()

        );
    }

    // GET BY ACCOUNT

    @Transactional(readOnly = true)
    public List<CloudflareMeshResponse> getNodesByAccount(
            String accountId
    ) {

        return CloudflareMeshMapper.toResponseList(

                meshRepository
                        .findByAccountIdOrderByNameAsc(accountId)

        );
    }

    // GET BY DATABASE ID

    @Transactional(readOnly = true)
    public CloudflareMeshResponse getNodeById(Long id) {

        return meshRepository.findById(id)

                .map(CloudflareMeshMapper::toResponse)

                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Mesh node not found"
                        )
                );
    }

    // GET BY NODE ID

    @Transactional(readOnly = true)
    public CloudflareMeshResponse getNode(

            String accountId,

            String nodeId

    ) {

        return CloudflareMeshMapper.toResponse(
                getNodeEntity(accountId, nodeId)
        );
    }

    // GET BY STATUS

    @Transactional(readOnly = true)
    public List<CloudflareMeshResponse> getNodesByStatus(

            String accountId,

            String status

    ) {

        return CloudflareMeshMapper.toResponseList(

                meshRepository
                        .findByAccountIdAndStatusOrderByNameAsc(
                                accountId,
                                status
                        )

        );
    }

    // RAW DETAILS

    @Transactional(readOnly = true)
    public Map<String, Object> getNodeDetails(

            String accountId,

            String nodeId

    ) {

        return getNodeEntity(
                accountId,
                nodeId
        ).getNodeDetails();
    }

    // SYNC ALL

    public List<CloudflareMeshResponse> syncNodes(

            String accountId,

            boolean removeMissing

    ) {

        String token = getApiToken(accountId);

        List<JsonNode> nodes = meshApiClient.getNodes(
                accountId,
                token
        );

        List<CloudflareMeshEntity> entities =
                nodes.stream()

                        .map(node ->
                                toEntity(accountId, null, node)
                        )

                        .toList();

        return persistenceService.reconcileNodes(

                accountId,

                token,

                entities,

                removeMissing

        );
    }

    // SYNC SINGLE

    public CloudflareMeshResponse syncNode(

            String accountId,

            String nodeId

    ) {

        String token = getApiToken(accountId);

        JsonNode result = meshApiClient.getNode(
                accountId,
                nodeId,
                token
        );

        return persistenceService.upsertNode(
                toEntity(accountId, nodeId, result),
                token
        );
    }

    // INSTALLATION TOKEN

    public CloudflareMeshTokenResponse getNodeToken(

            String accountId,

            String nodeId

    ) {

        String token = meshApiClient.getToken(

                accountId,

                nodeId,

                getApiToken(accountId)

        );

        return new CloudflareMeshTokenResponse(
                nodeId,
                token
        );
    }

    // CONNECTIONS

    public JsonNode getConnections(

            String accountId,

            String nodeId

    ) {

        return meshApiClient.getConnections(

                accountId,

                nodeId,

                getApiToken(accountId)

        );
    }

    // CONNECTOR

    public JsonNode getConnector(

            String accountId,

            String nodeId,

            String connectorId

    ) {

        return meshApiClient.getConnector(

                accountId,

                nodeId,

                connectorId,

                getApiToken(accountId)

        );
    }

    // CONFIGURATION

    public JsonNode getConfiguration(

            String accountId,

            String nodeId

    ) {

        return meshApiClient.getConfiguration(

                accountId,

                nodeId,

                getApiToken(accountId)

        );
    }

    public JsonNode updateConfiguration(

            String accountId,

            String nodeId,

            Map<String, Object> configuration

    ) {

        return meshApiClient.updateConfiguration(

                accountId,

                nodeId,

                getApiToken(accountId),

                configuration

        );
    }

    public void failover(

            String accountId,

            String nodeId,

            Map<String, Object> request

    ) {

        meshApiClient.failover(

                accountId,

                nodeId,

                getApiToken(accountId),

                request

        );
    }

    // PRIVATE METHODS

    private String getApiToken(String accountId) {

        return accountRepository.findByAccountId(accountId)

                .map(CloudflareAccountEntity::getApiToken)

                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Cloudflare account not found"
                        )
                );
    }

    private CloudflareMeshEntity getNodeEntity(

            String accountId,

            String nodeId

    ) {

        return meshRepository.findByAccountIdAndNodeId(

                accountId,

                nodeId

        ).orElseThrow(() ->
                new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Mesh node not found"
                )
        );
    }

    private CloudflareMeshEntity toEntity(

            String accountId,

            String expectedNodeId,

            JsonNode node

    ) {

        CloudflareMeshResponseDto dto =
                objectMapper.convertValue(
                        node,
                        CloudflareMeshResponseDto.class
                );

        if (dto.id() == null
                || dto.id().isBlank()
                || dto.name() == null
                || dto.name().isBlank()) {

            throw new CloudflareApiException(
                    502,
                    "Invalid Mesh node response"
            );
        }

        if (expectedNodeId != null
                && !expectedNodeId.equals(dto.id())) {

            throw new CloudflareApiException(
                    502,
                    "Mesh node ID mismatch"
            );
        }

        if (dto.accountTag() != null
                && !accountId.equals(dto.accountTag())) {

            throw new CloudflareApiException(
                    502,
                    "Mesh account mismatch"
            );
        }

        Map<String, Object> details =
                objectMapper.convertValue(

                        node,

                        new TypeReference<Map<String, Object>>() {
                        }

                );

        return CloudflareMeshMapper.toEntity(
                accountId,
                dto,
                details
        );
    }
}