package com.kamalkavin96.backend.cloudflare.services;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.cloudflare.dto.response.worker.CloudflareWorkerResponse;
import com.kamalkavin96.backend.cloudflare.entity.CloudflareAccountEntity;
import com.kamalkavin96.backend.cloudflare.entity.CloudflareWorkerEntity;
import com.kamalkavin96.backend.cloudflare.mapper.CloudflareWorkerMapper;
import com.kamalkavin96.backend.cloudflare.repository.CloudflareAccountRepository;
import com.kamalkavin96.backend.cloudflare.repository.CloudflareWorkerRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@Slf4j
@RequiredArgsConstructor
public class CloudflareWorkerPersistenceService {

    private final CloudflareAccountRepository
            cloudflareAccountRepository;

    private final CloudflareWorkerRepository
            cloudflareWorkerRepository;

    // --------------------------------------------------
    // Insert or update individual Worker
    // --------------------------------------------------

    @Transactional
    public CloudflareWorkerResponse upsertWorker(

            CloudflareWorkerEntity entity,

            String expectedApiToken

    ) {

        lockAccount(
                entity.getAccountId(),
                expectedApiToken
        );

        cloudflareWorkerRepository

                .findByAccountIdAndWorkerId(
                        entity.getAccountId(),
                        entity.getWorkerId()
                )

                .ifPresent(existing ->
                        entity.setId(existing.getId()));

        CloudflareWorkerEntity savedEntity =
                cloudflareWorkerRepository.save(entity);

        return CloudflareWorkerMapper.toResponse(
                savedEntity
        );
    }

    // --------------------------------------------------
    // Full inventory reconciliation
    // --------------------------------------------------

    @Transactional
    public List<CloudflareWorkerResponse> reconcileWorkers(

            String accountId,

            List<CloudflareWorkerEntity> sourceWorkers,

            String expectedApiToken,

            boolean removeMissing

    ) {

        lockAccount(accountId, expectedApiToken);

        if (sourceWorkers == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Invalid Cloudflare Worker inventory"
            );
        }

        List<CloudflareWorkerEntity> existingWorkers =
                cloudflareWorkerRepository.findByAccountId(
                        accountId
                );

        Map<String, CloudflareWorkerEntity> existingMap =
                new HashMap<>();

        for (CloudflareWorkerEntity worker : existingWorkers) {

            existingMap.put(
                    worker.getWorkerId(),
                    worker
            );
        }

        Set<String> sourceIds = new HashSet<>();

        List<CloudflareWorkerEntity> workersToSave =
                new ArrayList<>();

        int inserted = 0;

        int updated = 0;

        for (CloudflareWorkerEntity source : sourceWorkers) {

            if (source == null
                    || !accountId.equals(source.getAccountId())
                    || source.getWorkerId() == null
                    || source.getWorkerId().isBlank()
                    || !sourceIds.add(source.getWorkerId())) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Invalid or duplicate Worker inventory item"
                );
            }

            CloudflareWorkerEntity existing =
                    existingMap.get(source.getWorkerId());

            if (existing != null) {

                source.setId(existing.getId());

                updated++;

            } else {

                inserted++;
            }

            workersToSave.add(source);
        }

        List<CloudflareWorkerEntity> deletedWorkers =
                removeMissing

                        ? existingWorkers.stream()

                                .filter(worker ->
                                        !sourceIds.contains(
                                                worker.getWorkerId()
                                        ))

                                .toList()

                        : List.of();

        cloudflareWorkerRepository.saveAll(
                workersToSave
        );

        if (!deletedWorkers.isEmpty()) {

            cloudflareWorkerRepository.deleteAll(
                    deletedWorkers
            );
        }

        log.info(
                "Cloudflare Workers synchronized. "
                        + "AccountId: {}, "
                        + "Inserted: {}, Updated: {}, Deleted: {}",
                accountId,
                inserted,
                updated,
                deletedWorkers.size()
        );

        return CloudflareWorkerMapper.toResponseList(

                cloudflareWorkerRepository
                        .findByAccountIdOrderByNameAsc(accountId)
        );
    }

    // --------------------------------------------------
    // Delete individual local Worker
    // --------------------------------------------------

    @Transactional
    public void deleteWorker(

            String accountId,

            String workerId,

            String expectedApiToken

    ) {

        lockAccount(accountId, expectedApiToken);

        long deleted =
                cloudflareWorkerRepository
                        .deleteByAccountIdAndWorkerId(
                                accountId,
                                workerId
                        );

        log.info(
                "Local Worker deletion. "
                        + "AccountId: {}, WorkerId: {}, Deleted: {}",
                accountId,
                workerId,
                deleted
        );
    }

    // --------------------------------------------------
    // Lock and validate registered account
    // --------------------------------------------------

    private CloudflareAccountEntity lockAccount(

            String accountId,

            String expectedApiToken

    ) {

        CloudflareAccountEntity account =
                cloudflareAccountRepository

                        .findByAccountIdForUpdate(accountId)

                        .orElseThrow(() ->
                                new ResponseStatusException(

                                        HttpStatus.NOT_FOUND,

                                        "Cloudflare account not found: "
                                                + accountId
                                )
                        );

        if (!Objects.equals(
                account.getApiToken(),
                expectedApiToken)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cloudflare account token changed during operation"
            );
        }

        return account;
    }
}