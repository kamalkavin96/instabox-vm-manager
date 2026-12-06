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

import com.kamalkavin96.backend.cloudflare.dto.response.zone.CloudflareZoneResponse;

import com.kamalkavin96.backend.cloudflare.entity.CloudflareAccountEntity;
import com.kamalkavin96.backend.cloudflare.entity.CloudflareZoneEntity;

import com.kamalkavin96.backend.cloudflare.mapper.CloudflareZoneMapper;

import com.kamalkavin96.backend.cloudflare.repository.CloudflareAccountRepository;
import com.kamalkavin96.backend.cloudflare.repository.CloudflareZoneRepository;
import com.kamalkavin96.backend.cloudflare.repository.CloudflareDnsRecordRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@Slf4j
@RequiredArgsConstructor
public class CloudflareZonePersistenceService {

        private final CloudflareAccountRepository cloudflareAccountRepository;

        private final CloudflareZoneRepository cloudflareZoneRepository;

        private final CloudflareDnsRecordRepository cloudflareDnsRecordRepository;

        // ==================================================
        // INSERT OR UPDATE
        // ==================================================

        @Transactional
        public CloudflareZoneResponse upsertZone(
                        CloudflareZoneEntity entity,
                        String expectedApiToken) {

                lockAccount(
                                entity.getAccountId(),
                                expectedApiToken);

                cloudflareZoneRepository

                                .findByAccountIdAndZoneId(
                                                entity.getAccountId(),
                                                entity.getZoneId())

                                .ifPresent(existing -> entity.setId(existing.getId()));

                CloudflareZoneEntity savedEntity = cloudflareZoneRepository.save(entity);

                return CloudflareZoneMapper.toResponse(
                                savedEntity);
        }

        // ==================================================
        // RECONCILE COMPLETE INVENTORY
        // ==================================================

        @Transactional
        public List<CloudflareZoneResponse> reconcileZones(
                        String accountId,
                        List<CloudflareZoneEntity> sourceZones,
                        String expectedApiToken,
                        boolean removeMissing) {

                lockAccount(accountId, expectedApiToken);

                if (sourceZones == null) {

                        throw new ResponseStatusException(
                                        HttpStatus.BAD_GATEWAY,
                                        "Invalid Cloudflare zone inventory");
                }

                List<CloudflareZoneEntity> existingZones = cloudflareZoneRepository.findByAccountId(
                                accountId);

                Map<String, CloudflareZoneEntity> existingMap = new HashMap<>();

                for (CloudflareZoneEntity existing : existingZones) {

                        existingMap.put(
                                        existing.getZoneId(),
                                        existing);
                }

                Set<String> sourceIds = new HashSet<>();

                List<CloudflareZoneEntity> zonesToSave = new ArrayList<>();

                int inserted = 0;

                int updated = 0;

                for (CloudflareZoneEntity source : sourceZones) {

                        if (source == null
                                        || !accountId.equals(source.getAccountId())
                                        || source.getZoneId() == null
                                        || source.getZoneId().isBlank()
                                        || !sourceIds.add(source.getZoneId())) {

                                throw new ResponseStatusException(
                                                HttpStatus.BAD_GATEWAY,
                                                "Invalid or duplicate zone inventory item");
                        }

                        CloudflareZoneEntity existing = existingMap.get(source.getZoneId());

                        if (existing != null) {

                                source.setId(existing.getId());

                                updated++;

                        } else {

                                inserted++;
                        }

                        zonesToSave.add(source);
                }

                List<CloudflareZoneEntity> zonesToDelete = removeMissing

                                ? existingZones.stream()

                                                .filter(zone -> !sourceIds.contains(
                                                                zone.getZoneId()))

                                                .toList()

                                : List.of();

                cloudflareZoneRepository.saveAll(zonesToSave);

                if (!zonesToDelete.isEmpty()) {

                        for (CloudflareZoneEntity zone : zonesToDelete) {

                                cloudflareDnsRecordRepository
                                                .deleteByAccountIdAndZoneId(
                                                                accountId,
                                                                zone.getZoneId());
                        }

                        cloudflareZoneRepository.deleteAll(zonesToDelete);
                }

                log.info(
                                "Cloudflare zones synchronized. "
                                                + "AccountId: {}, "
                                                + "Inserted: {}, Updated: {}, Deleted: {}",
                                accountId,
                                inserted,
                                updated,
                                zonesToDelete.size());

                return CloudflareZoneMapper.toResponseList(

                                cloudflareZoneRepository
                                                .findByAccountIdOrderByNameAsc(
                                                                accountId));
        }

        // ==================================================
        // DELETE LOCAL ZONE
        // ==================================================

        @Transactional
        public void deleteZone(
                        String accountId,
                        String zoneId,
                        String expectedApiToken) {

                lockAccount(accountId, expectedApiToken);

                long deletedDnsRecords = cloudflareDnsRecordRepository
                                .deleteByAccountIdAndZoneId(
                                                accountId,
                                                zoneId);

                long deletedZones = cloudflareZoneRepository
                                .deleteByAccountIdAndZoneId(
                                                accountId,
                                                zoneId);

                log.info(
                                "Cloudflare zone deleted. "
                                                + "AccountId: {}, ZoneId: {}, "
                                                + "Deleted DNS Records: {}, Deleted Zones: {}",
                                accountId,
                                zoneId,
                                deletedDnsRecords,
                                deletedZones);
        }
        // ==================================================
        // ACCOUNT LOCK
        // ==================================================

        private CloudflareAccountEntity lockAccount(
                        String accountId,
                        String expectedApiToken) {

                CloudflareAccountEntity account = cloudflareAccountRepository

                                .findByAccountIdForUpdate(accountId)

                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "Cloudflare account not found: "
                                                                + accountId));

                if (!Objects.equals(
                                account.getApiToken(),
                                expectedApiToken)) {

                        throw new ResponseStatusException(
                                        HttpStatus.CONFLICT,
                                        "Cloudflare account token changed during operation");
                }

                return account;
        }
}