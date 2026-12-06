package com.kamalkavin96.backend.cloudflare.services;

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

import com.kamalkavin96.backend.cloudflare.dto.response.dns.CloudflareDnsRecordResponse;
import com.kamalkavin96.backend.cloudflare.entity.CloudflareAccountEntity;
import com.kamalkavin96.backend.cloudflare.entity.CloudflareDnsRecordEntity;
import com.kamalkavin96.backend.cloudflare.mapper.CloudflareDnsRecordMapper;
import com.kamalkavin96.backend.cloudflare.repository.CloudflareAccountRepository;
import com.kamalkavin96.backend.cloudflare.repository.CloudflareDnsRecordRepository;
import com.kamalkavin96.backend.cloudflare.repository.CloudflareZoneRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@Slf4j
@RequiredArgsConstructor
public class CloudflareDnsRecordPersistenceService {

    private final CloudflareAccountRepository
            cloudflareAccountRepository;

    private final CloudflareZoneRepository
            cloudflareZoneRepository;

    private final CloudflareDnsRecordRepository
            cloudflareDnsRecordRepository;

    // ==================================================
    // INSERT OR UPDATE
    // ==================================================

    @Transactional
    public CloudflareDnsRecordResponse upsertDnsRecord(
            CloudflareDnsRecordEntity entity,
            String expectedApiToken) {

        lockAccountAndValidateZone(
                entity.getAccountId(),
                entity.getZoneId(),
                expectedApiToken
        );

        cloudflareDnsRecordRepository

                .findByAccountIdAndZoneIdAndRecordId(
                        entity.getAccountId(),
                        entity.getZoneId(),
                        entity.getRecordId()
                )

                .ifPresent(existing ->
                        entity.setId(existing.getId()));

        return CloudflareDnsRecordMapper.toResponse(

                cloudflareDnsRecordRepository.save(entity)
        );
    }

    // ==================================================
    // RECONCILE DNS RECORD INVENTORY
    // ==================================================

    @Transactional
    public List<CloudflareDnsRecordResponse> reconcileDnsRecords(
            String accountId,
            String zoneId,
            List<CloudflareDnsRecordEntity> sourceRecords,
            String expectedApiToken,
            boolean removeMissing) {

        lockAccountAndValidateZone(
                accountId,
                zoneId,
                expectedApiToken
        );

        if (sourceRecords == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Invalid DNS record inventory"
            );
        }

        List<CloudflareDnsRecordEntity> existingRecords =
                cloudflareDnsRecordRepository
                        .findByAccountIdAndZoneIdOrderByNameAsc(
                                accountId,
                                zoneId
                        );

        Map<String, CloudflareDnsRecordEntity> existingMap =
                new HashMap<>();

        for (CloudflareDnsRecordEntity record : existingRecords) {

            existingMap.put(
                    record.getRecordId(),
                    record
            );
        }

        Set<String> sourceIds = new HashSet<>();

        int inserted = 0;

        int updated = 0;

        for (CloudflareDnsRecordEntity source : sourceRecords) {

            if (source == null
                    || !accountId.equals(source.getAccountId())
                    || !zoneId.equals(source.getZoneId())
                    || source.getRecordId() == null
                    || source.getRecordId().isBlank()
                    || !sourceIds.add(source.getRecordId())) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Invalid or duplicate DNS record"
                );
            }

            CloudflareDnsRecordEntity existing =
                    existingMap.get(source.getRecordId());

            if (existing != null) {

                source.setId(existing.getId());

                updated++;

            } else {

                inserted++;
            }
        }

        List<CloudflareDnsRecordEntity> deletedRecords =
                removeMissing

                        ? existingRecords.stream()

                                .filter(record ->
                                        !sourceIds.contains(
                                                record.getRecordId()
                                        ))

                                .toList()

                        : List.of();

        cloudflareDnsRecordRepository.saveAll(sourceRecords);

        if (!deletedRecords.isEmpty()) {

            cloudflareDnsRecordRepository.deleteAll(
                    deletedRecords
            );
        }

        log.info(
                "DNS records synchronized. "
                        + "AccountId: {}, ZoneId: {}, "
                        + "Inserted: {}, Updated: {}, Deleted: {}",
                accountId,
                zoneId,
                inserted,
                updated,
                deletedRecords.size()
        );

        return CloudflareDnsRecordMapper.toResponseList(

                cloudflareDnsRecordRepository
                        .findByAccountIdAndZoneIdOrderByNameAsc(
                                accountId,
                                zoneId
                        )
        );
    }

    // ==================================================
    // DELETE LOCAL DNS RECORD
    // ==================================================

    @Transactional
    public void deleteDnsRecord(
            String accountId,
            String zoneId,
            String recordId,
            String expectedApiToken) {

        lockAccountAndValidateZone(
                accountId,
                zoneId,
                expectedApiToken
        );

        cloudflareDnsRecordRepository
                .deleteByAccountIdAndZoneIdAndRecordId(
                        accountId,
                        zoneId,
                        recordId
                );
    }

    // ==================================================
    // LOCK ACCOUNT AND VALIDATE ZONE
    // ==================================================

    private void lockAccountAndValidateZone(
            String accountId,
            String zoneId,
            String expectedApiToken) {

        CloudflareAccountEntity account =
                cloudflareAccountRepository

                        .findByAccountIdForUpdate(accountId)

                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Cloudflare account not found"
                                ));

        if (!Objects.equals(
                account.getApiToken(),
                expectedApiToken)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cloudflare account token changed during operation"
            );
        }

        if (cloudflareZoneRepository
                .findByAccountIdAndZoneId(accountId, zoneId)
                .isEmpty()) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Cloudflare zone not found"
            );
        }
    }
}