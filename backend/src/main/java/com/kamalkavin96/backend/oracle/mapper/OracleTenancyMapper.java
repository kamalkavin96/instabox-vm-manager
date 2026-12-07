package com.kamalkavin96.backend.oracle.mapper;

import com.kamalkavin96.backend.oracle.dto.request.tenancy.OracleTenancyCreateRequest;
import com.kamalkavin96.backend.oracle.dto.request.tenancy.OracleTenancyUpdateRequest;

import com.kamalkavin96.backend.oracle.dto.response.tenancy.OracleTenancyDetailsDto;
import com.kamalkavin96.backend.oracle.dto.response.tenancy.OracleTenancyResponse;

import com.kamalkavin96.backend.oracle.entity.OracleTenancyEntity;
import com.kamalkavin96.backend.oracle.model.OracleCredentials;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;

public final class OracleTenancyMapper {

    private OracleTenancyMapper() {
    }

    public static OracleCredentials toCredentials(
            OracleTenancyCreateRequest request
    ) {

        return new OracleCredentials(

                request.tenancyId().trim(),

                request.userId().trim(),

                request.fingerprint().trim(),

                request.region().trim(),

                request.privateKey(),

                request.passphrase()

        );
    }

    public static OracleCredentials toCredentials(
            String tenancyId,
            OracleTenancyUpdateRequest request
    ) {

        return new OracleCredentials(

                tenancyId,

                request.userId().trim(),

                request.fingerprint().trim(),

                request.region().trim(),

                request.privateKey(),

                request.passphrase()

        );
    }

    public static OracleTenancyEntity toEntity(
            OracleTenancyCreateRequest request,
            OracleTenancyDetailsDto details,
            String homeRegionName,
            String encryptedPrivateKey,
            String encryptedPassphrase
    ) {

        OracleTenancyEntity entity =
                new OracleTenancyEntity();

        OffsetDateTime now =
                OffsetDateTime.now(ZoneOffset.UTC);

        entity.setAccountName(
                request.accountName().trim()
        );

        entity.setTenancyId(
                request.tenancyId().trim()
        );

        entity.setUserId(
                request.userId().trim()
        );

        entity.setFingerprint(
                request.fingerprint().trim()
        );

        entity.setRegion(
                request.region().trim()
        );

        entity.setEncryptedPrivateKey(
                encryptedPrivateKey
        );

        entity.setEncryptedPassphrase(
                encryptedPassphrase
        );

        entity.setRegisteredAt(now);

        entity.setUpdatedAt(now);

        updateMetadata(
                entity,
                details,
                homeRegionName
        );

        return entity;
    }

    public static void updateMetadata(
            OracleTenancyEntity entity,
            OracleTenancyDetailsDto details,
            String homeRegionName
    ) {

        OffsetDateTime now =
                OffsetDateTime.now(ZoneOffset.UTC);

        entity.setTenancyName(details.name());

        entity.setDescription(details.description());

        entity.setHomeRegionKey(
                details.homeRegionKey()
        );

        entity.setHomeRegionName(homeRegionName);

        entity.setTenancyDetails(
                details.details()
        );

        entity.setCredentialsVerified(true);

        entity.setVerifiedAt(now);

        entity.setSyncedAt(now);
    }

    public static OracleTenancyResponse toResponse(
            OracleTenancyEntity entity
    ) {

        return new OracleTenancyResponse(

                entity.getId(),

                entity.getAccountName(),

                entity.getTenancyId(),

                entity.getTenancyName(),

                entity.getDescription(),

                entity.getUserId(),

                entity.getFingerprint(),

                entity.getRegion(),

                entity.getHomeRegionKey(),

                entity.getHomeRegionName(),

                entity.getCredentialsVerified(),

                entity.getVerifiedAt(),

                entity.getRegisteredAt(),

                entity.getUpdatedAt(),

                entity.getSyncedAt()

        );
    }

    public static List<OracleTenancyResponse> toResponseList(
            List<OracleTenancyEntity> entities
    ) {

        return entities.stream()

                .map(OracleTenancyMapper::toResponse)

                .toList();
    }
}