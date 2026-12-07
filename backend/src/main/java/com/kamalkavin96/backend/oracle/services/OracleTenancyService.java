package com.kamalkavin96.backend.oracle.services;

import com.kamalkavin96.backend.oracle.client.OracleTenancyApiClient;

import com.kamalkavin96.backend.oracle.dto.request.tenancy.*;
import com.kamalkavin96.backend.oracle.dto.response.tenancy.*;

import com.kamalkavin96.backend.oracle.entity.OracleTenancyEntity;

import com.kamalkavin96.backend.oracle.mapper.OracleTenancyMapper;

import com.kamalkavin96.backend.oracle.model.OracleCredentials;

import com.kamalkavin96.backend.oracle.repository.OracleTenancyRepository;

import com.kamalkavin96.backend.oracle.security.OracleCredentialEncryptionService;

import com.oracle.bmc.model.BmcException;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.Objects;

@Service
@Slf4j
@RequiredArgsConstructor
public class OracleTenancyService {

    private final OracleTenancyApiClient tenancyApiClient;

    private final OracleTenancyRepository tenancyRepository;

    private final OracleTenancyPersistenceService
            persistenceService;

    private final OracleCredentialEncryptionService
            encryptionService;

    private final OracleCredentialService credentialService;

    // CREATE TENANCY

    public OracleTenancyResponse createTenancy(
            OracleTenancyCreateRequest request
    ) {

        String tenancyId =
                request.tenancyId().trim();

        if (tenancyRepository.existsByTenancyId(tenancyId)) {

            throw new ResponseStatusException(

                    HttpStatus.CONFLICT,

                    "Oracle tenancy already registered"
            );
        }

        OracleCredentials credentials =
                OracleTenancyMapper.toCredentials(request);

        OracleTenancyDetailsDto details =
                tenancyApiClient.getTenancy(credentials);

        validateTenancy(
                tenancyId,
                details
        );

        List<OracleRegionResponse> regions =
                tenancyApiClient.getSubscribedRegions(
                        credentials
                );

        validateRegion(
                credentials.region(),
                regions
        );

        String homeRegionName =
                resolveHomeRegion(regions);

        OracleTenancyEntity entity =
                OracleTenancyMapper.toEntity(

                        request,

                        details,

                        homeRegionName,

                        encryptionService.encrypt(
                                request.privateKey()
                        ),

                        encryptionService.encrypt(
                                request.passphrase()
                        )

                );

        return persistenceService.createTenancy(entity);
    }

    // UPDATE TENANCY

    public OracleTenancyResponse updateTenancy(

            String tenancyId,

            OracleTenancyUpdateRequest request

    ) {

        OracleTenancyEntity existing =
                getTenancyEntity(tenancyId);

        OracleCredentials credentials =
                OracleTenancyMapper.toCredentials(

                        tenancyId,

                        request
                );

        OracleTenancyDetailsDto details =
                tenancyApiClient.getTenancy(credentials);

        validateTenancy(
                tenancyId,
                details
        );

        List<OracleRegionResponse> regions =
                tenancyApiClient.getSubscribedRegions(
                        credentials
                );

        validateRegion(
                credentials.region(),
                regions
        );

        return persistenceService.updateTenancy(

                tenancyId,

                existing.getVersion(),

                request,

                details,

                resolveHomeRegion(regions),

                encryptionService.encrypt(
                        request.privateKey()
                ),

                encryptionService.encrypt(
                        request.passphrase()
                )

        );
    }

    // GET ALL TENANCIES

    @Transactional(readOnly = true)
    public List<OracleTenancyResponse> getAllTenancies() {

        return OracleTenancyMapper.toResponseList(

                tenancyRepository
                        .findAllByOrderByAccountNameAsc()

        );
    }

    // GET TENANCY BY DATABASE ID

    @Transactional(readOnly = true)
    public OracleTenancyResponse getTenancyById(Long id) {

        return tenancyRepository.findById(id)

                .map(OracleTenancyMapper::toResponse)

                .orElseThrow(() ->
                        new ResponseStatusException(

                                HttpStatus.NOT_FOUND,

                                "Oracle tenancy not found"
                        )
                );
    }

    // GET TENANCY BY OCID

    @Transactional(readOnly = true)
    public OracleTenancyResponse getTenancy(
            String tenancyId
    ) {

        return OracleTenancyMapper.toResponse(
                getTenancyEntity(tenancyId)
        );
    }

    // GET TENANCY METADATA

    @Transactional(readOnly = true)
    public Map<String, Object> getTenancyDetails(
            String tenancyId
    ) {

        return getTenancyEntity(tenancyId)
                .getTenancyDetails();
    }

    // GET TENANCIES BY REGION

    @Transactional(readOnly = true)
    public List<OracleTenancyResponse> getTenanciesByRegion(
            String region
    ) {

        return OracleTenancyMapper.toResponseList(

                tenancyRepository
                        .findByRegionOrderByAccountNameAsc(
                                region
                        )
        );
    }

    // GET TENANCIES BY VERIFICATION STATUS

    @Transactional(readOnly = true)
    public List<OracleTenancyResponse> getTenanciesByStatus(
            boolean verified
    ) {

        return OracleTenancyMapper.toResponseList(

                tenancyRepository
                        .findByCredentialsVerifiedOrderByAccountNameAsc(
                                verified
                        )
        );
    }

    // SYNC TENANCY

    public OracleTenancyResponse syncTenancy(
            String tenancyId
    ) {

        OracleTenancyEntity existing =
                getTenancyEntity(tenancyId);

        OracleCredentials credentials =
                credentialService.toCredentials(existing);

        OracleTenancyDetailsDto details =
                tenancyApiClient.getTenancy(credentials);

        validateTenancy(
                tenancyId,
                details
        );

        List<OracleRegionResponse> regions =
                tenancyApiClient.getSubscribedRegions(
                        credentials
                );

        return persistenceService.syncTenancy(

                tenancyId,

                existing.getVersion(),

                details,

                resolveHomeRegion(regions)

        );
    }

    // VERIFY EXISTING CREDENTIALS

    public OracleCredentialVerificationResponse verifyCredentials(
            String tenancyId
    ) {

        OracleTenancyEntity entity =
                getTenancyEntity(tenancyId);

        OracleCredentials credentials =
                credentialService.toCredentials(entity);

        OracleTenancyDetailsDto details;

        try {

            details =
                    tenancyApiClient.getTenancy(credentials);

        } catch (BmcException exception) {

            if (exception.getStatusCode() == 401) {

                persistenceService.updateVerificationStatus(

                        tenancyId,

                        entity.getVersion(),

                        false
                );
            }

            throw exception;
        }

        validateTenancy(
                tenancyId,
                details
        );

        persistenceService.updateVerificationStatus(

                tenancyId,

                entity.getVersion(),

                true
        );

        return new OracleCredentialVerificationResponse(

                true,

                tenancyId,

                details.name(),

                credentials.region(),

                "Oracle tenancy access verified successfully",

                OffsetDateTime.now(ZoneOffset.UTC)

        );
    }

    // VERIFY CREDENTIALS BEFORE REGISTRATION

    public OracleCredentialVerificationResponse verifyNewCredentials(
            OracleTenancyCreateRequest request
    ) {

        OracleCredentials credentials =
                OracleTenancyMapper.toCredentials(request);

        OracleTenancyDetailsDto details =
                tenancyApiClient.getTenancy(credentials);

        validateTenancy(
                credentials.tenancyId(),
                details
        );

        List<OracleRegionResponse> regions =
                tenancyApiClient.getSubscribedRegions(
                        credentials
                );

        validateRegion(
                credentials.region(),
                regions
        );

        return new OracleCredentialVerificationResponse(

                true,

                credentials.tenancyId(),

                details.name(),

                credentials.region(),

                "Oracle credentials and region verified successfully",

                OffsetDateTime.now(ZoneOffset.UTC)

        );
    }

    // GET SUBSCRIBED REGIONS

    public List<OracleRegionResponse> getSubscribedRegions(
            String tenancyId
    ) {

        return tenancyApiClient.getSubscribedRegions(

                credentialService.getCredentials(
                        tenancyId
                )

        );
    }

    // GET AVAILABLE REGIONS

    public List<OracleAvailableRegionResponse> getAvailableRegions(
            String tenancyId
    ) {

        return tenancyApiClient.getAvailableRegions(

                credentialService.getCredentials(
                        tenancyId
                )

        );
    }

    // GET CURRENT IAM USER

    public Map<String, Object> getCurrentUser(
            String tenancyId
    ) {

        return tenancyApiClient.getUser(

                credentialService.getCredentials(
                        tenancyId
                )

        );
    }

    // DELETE TENANCY

    public void deleteTenancy(
            String tenancyId
    ) {

        persistenceService.deleteTenancy(tenancyId);
    }

    // PRIVATE METHODS

    private OracleTenancyEntity getTenancyEntity(
            String tenancyId
    ) {

        return tenancyRepository.findByTenancyId(tenancyId)

                .orElseThrow(() ->
                        new ResponseStatusException(

                                HttpStatus.NOT_FOUND,

                                "Oracle tenancy not found"
                        )
                );
    }

    private void validateTenancy(

            String expectedTenancyId,

            OracleTenancyDetailsDto details

    ) {

        if (details == null
                || !Objects.equals(
                        expectedTenancyId,
                        details.tenancyId()
                )) {

            throw new ResponseStatusException(

                    HttpStatus.BAD_GATEWAY,

                    "Oracle tenancy response mismatch"
            );
        }
    }

    private void validateRegion(

            String requestedRegion,

            List<OracleRegionResponse> regions

    ) {

        boolean valid = regions.stream()

                .anyMatch(region ->

                        requestedRegion.equalsIgnoreCase(
                                region.regionName()
                        )

                        && "READY".equalsIgnoreCase(
                                region.status()
                        )
                );

        if (!valid) {

            throw new ResponseStatusException(

                    HttpStatus.BAD_REQUEST,

                    "Selected region is not subscribed or ready"
            );
        }
    }

    private String resolveHomeRegion(
            List<OracleRegionResponse> regions
    ) {

        return regions.stream()

                .filter(region ->
                        Boolean.TRUE.equals(
                                region.homeRegion()
                        )
                )

                .map(OracleRegionResponse::regionName)

                .findFirst()

                .orElse(null);
    }
}