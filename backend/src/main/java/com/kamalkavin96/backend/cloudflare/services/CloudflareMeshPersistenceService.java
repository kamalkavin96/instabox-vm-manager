package com.kamalkavin96.backend.cloudflare.services;

import com.kamalkavin96.backend.cloudflare.entity.CloudflareAccountEntity;
import com.kamalkavin96.backend.cloudflare.entity.CloudflareMeshEntity;
import com.kamalkavin96.backend.cloudflare.mapper.CloudflareMeshMapper;
import com.kamalkavin96.backend.cloudflare.repository.CloudflareAccountRepository;
import com.kamalkavin96.backend.cloudflare.repository.CloudflareMeshRepository;
import com.kamalkavin96.backend.cloudflare.dto.response.mesh.CloudflareMeshResponse;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class CloudflareMeshPersistenceService {

    private final CloudflareMeshRepository meshRepository;

    private final CloudflareAccountRepository accountRepository;

    @Transactional
    public CloudflareMeshResponse upsertNode(

            CloudflareMeshEntity entity,

            String expectedApiToken

    ) {

        validateAccount(
                entity.getAccountId(),
                expectedApiToken
        );

        meshRepository.findByAccountIdAndNodeId(

                entity.getAccountId(),

                entity.getNodeId()

        ).ifPresent(existing ->
                entity.setId(existing.getId())
        );

        return CloudflareMeshMapper.toResponse(
                meshRepository.save(entity)
        );
    }

    @Transactional
    public List<CloudflareMeshResponse> reconcileNodes(

            String accountId,

            String expectedApiToken,

            List<CloudflareMeshEntity> nodes,

            boolean removeMissing

    ) {

        validateAccount(accountId, expectedApiToken);

        List<CloudflareMeshEntity> existingNodes =
                meshRepository
                        .findByAccountIdOrderByNameAsc(accountId);

        Map<String, CloudflareMeshEntity> existingMap =
                new HashMap<>();

        existingNodes.forEach(node ->
                existingMap.put(node.getNodeId(), node)
        );

        Set<String> incomingIds = new HashSet<>();

        for (CloudflareMeshEntity node : nodes) {

            if (!accountId.equals(node.getAccountId())
                    || !incomingIds.add(node.getNodeId())) {

                throw new IllegalArgumentException(
                        "Invalid Mesh inventory"
                );
            }

            CloudflareMeshEntity existing =
                    existingMap.get(node.getNodeId());

            if (existing != null) {

                node.setId(existing.getId());
            }
        }

        meshRepository.saveAll(nodes);

        if (removeMissing) {

            List<CloudflareMeshEntity> missingNodes =
                    existingNodes.stream()

                            .filter(node ->
                                    !incomingIds.contains(
                                            node.getNodeId()
                                    )
                            )

                            .toList();

            meshRepository.deleteAll(missingNodes);
        }

        return CloudflareMeshMapper.toResponseList(

                meshRepository
                        .findByAccountIdOrderByNameAsc(accountId)

        );
    }

    @Transactional
    public void deleteNode(

            String accountId,

            String nodeId,

            String expectedApiToken

    ) {

        validateAccount(accountId, expectedApiToken);

        meshRepository.deleteByAccountIdAndNodeId(
                accountId,
                nodeId
        );
    }

    private void validateAccount(

            String accountId,

            String expectedApiToken

    ) {

        CloudflareAccountEntity account =
                accountRepository
                        .findByAccountIdForUpdate(accountId)

                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Cloudflare account not found"
                                )
                        );

        if (!Objects.equals(
                account.getApiToken(),
                expectedApiToken
        )) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Account credentials changed. Retry operation."
            );
        }
    }
}