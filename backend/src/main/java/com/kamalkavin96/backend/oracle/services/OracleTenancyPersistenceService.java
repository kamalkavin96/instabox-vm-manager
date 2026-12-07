package com.kamalkavin96.backend.oracle.services;

import com.kamalkavin96.backend.oracle.dto.request.tenancy.OracleTenancyUpdateRequest;

import com.kamalkavin96.backend.oracle.dto.response.tenancy.OracleTenancyDetailsDto;
import com.kamalkavin96.backend.oracle.dto.response.tenancy.OracleTenancyResponse;

import com.kamalkavin96.backend.oracle.entity.OracleTenancyEntity;

import com.kamalkavin96.backend.oracle.mapper.OracleTenancyMapper;
import com.kamalkavin96.backend.oracle.repository.OracleBucketRepository;
import com.kamalkavin96.backend.oracle.repository.OracleCompartmentRepository;
import com.kamalkavin96.backend.oracle.repository.OracleHeatWaveRepository;
import com.kamalkavin96.backend.oracle.repository.OracleInstanceRepository;
import com.kamalkavin96.backend.oracle.repository.OracleTenancyRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Objects;

@Service
@Slf4j
@RequiredArgsConstructor
public class OracleTenancyPersistenceService {

        private final OracleTenancyRepository tenancyRepository;
        private final OracleCompartmentRepository oracleCompartmentRepository;
        private final OracleInstanceRepository oracleInstanceRepository;
        private final OracleHeatWaveRepository oracleHeatWaveRepository;
        private final OracleBucketRepository oracleBucketRepository;

        // CREATE TENANCY

        @Transactional
        public OracleTenancyResponse createTenancy(
                        OracleTenancyEntity entity) {

                if (tenancyRepository.existsByTenancyId(
                                entity.getTenancyId())) {

                        throw new ResponseStatusException(

                                        HttpStatus.CONFLICT,

                                        "Oracle tenancy already registered");
                }

                OracleTenancyEntity saved = tenancyRepository.saveAndFlush(entity);

                log.info(
                                "Registered Oracle tenancy: {}",
                                saved.getTenancyId());

                return OracleTenancyMapper.toResponse(saved);
        }

        // UPDATE TENANCY CREDENTIALS

        @Transactional
        public OracleTenancyResponse updateTenancy(

                        String tenancyId,

                        Long expectedVersion,

                        OracleTenancyUpdateRequest request,

                        OracleTenancyDetailsDto details,

                        String homeRegionName,

                        String encryptedPrivateKey,

                        String encryptedPassphrase

        ) {

                OracleTenancyEntity entity = getLockedTenancy(tenancyId);

                validateVersion(
                                entity,
                                expectedVersion);

                entity.setAccountName(
                                request.accountName().trim());

                entity.setUserId(
                                request.userId().trim());

                entity.setFingerprint(
                                request.fingerprint().trim());

                entity.setRegion(
                                request.region().trim());

                entity.setEncryptedPrivateKey(
                                encryptedPrivateKey);

                entity.setEncryptedPassphrase(
                                encryptedPassphrase);

                entity.setUpdatedAt(
                                OffsetDateTime.now(ZoneOffset.UTC));

                OracleTenancyMapper.updateMetadata(

                                entity,

                                details,

                                homeRegionName);

                OracleTenancyEntity saved = tenancyRepository.saveAndFlush(entity);

                log.info(
                                "Updated Oracle tenancy: {}",
                                tenancyId);

                return OracleTenancyMapper.toResponse(saved);
        }

        // SYNCHRONIZE TENANCY METADATA

        @Transactional
        public OracleTenancyResponse syncTenancy(

                        String tenancyId,

                        Long expectedVersion,

                        OracleTenancyDetailsDto details,

                        String homeRegionName

        ) {

                OracleTenancyEntity entity = getLockedTenancy(tenancyId);

                validateVersion(
                                entity,
                                expectedVersion);

                OracleTenancyMapper.updateMetadata(

                                entity,

                                details,

                                homeRegionName);

                return OracleTenancyMapper.toResponse(
                                tenancyRepository.saveAndFlush(entity));
        }

        // UPDATE CREDENTIAL VERIFICATION STATUS

        @Transactional
        public void updateVerificationStatus(

                        String tenancyId,

                        Long expectedVersion,

                        boolean verified

        ) {

                OracleTenancyEntity entity = getLockedTenancy(tenancyId);

                validateVersion(
                                entity,
                                expectedVersion);

                entity.setCredentialsVerified(verified);

                entity.setVerifiedAt(
                                OffsetDateTime.now(ZoneOffset.UTC));

                tenancyRepository.save(entity);
        }

        // DELETE LOCAL TENANCY

        @Transactional
        public void deleteTenancy(String tenancyId) {

                OracleTenancyEntity entity = getLockedTenancy(tenancyId);
                long deletedInstances = oracleInstanceRepository.deleteByTenancyId(tenancyId);
                long deletedCompartments = oracleCompartmentRepository.deleteByTenancyId(tenancyId);
                long deletedHeatWave = oracleHeatWaveRepository.deleteByTenancyId(tenancyId);
                long deleteBucketStorage = oracleBucketRepository.deleteByTenancyId(tenancyId);

                // Future module cleanup:

                // * oracleInstanceRepository
                // * .deleteByTenancyId(tenancyId);
                // *
                // * oracleRegionRepository
                // * .deleteByTenancyId(tenancyId);
                // *
                // * oracleMysqlDbSystemRepository
                // * .deleteByTenancyId(tenancyId);
                // */

                tenancyRepository.delete(entity);

                log.info(
                                "Removed {} instances and {} compartments locally",
                                deletedInstances,
                                deletedCompartments);

                log.info(
                                "Deleted {} local compartments for tenancy {}",
                                deletedCompartments,
                                tenancyId);
        }

        private OracleTenancyEntity getLockedTenancy(
                        String tenancyId) {

                return tenancyRepository

                                .findByTenancyIdForUpdate(tenancyId)

                                .orElseThrow(() -> new ResponseStatusException(

                                                HttpStatus.NOT_FOUND,

                                                "Oracle tenancy not found"));
        }

        private void validateVersion(

                        OracleTenancyEntity entity,

                        Long expectedVersion

        ) {

                if (!Objects.equals(
                                entity.getVersion(),
                                expectedVersion)) {

                        throw new ResponseStatusException(

                                        HttpStatus.CONFLICT,

                                        "Tenancy changed during operation. Please retry.");
                }
        }
}