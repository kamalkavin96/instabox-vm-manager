package com.kamalkavin96.backend.cloudflare.mapper;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;

import com.kamalkavin96.backend.cloudflare.dto.response.account.CloudflareAccountResponse;
import com.kamalkavin96.backend.cloudflare.dto.response.account.CloudflareAccountResponseDto;
import com.kamalkavin96.backend.cloudflare.entity.CloudflareAccountEntity;

public final class CloudflareAccountMapper {

    private CloudflareAccountMapper() {
    }

    // --------------------------------------------------
    // Convert API response to new entity
    // --------------------------------------------------

    public static CloudflareAccountEntity toEntity(

            CloudflareAccountResponseDto account,

            Map<String, Object> accountDetails

    ) {

        CloudflareAccountEntity entity =
                new CloudflareAccountEntity();

        entity.setRegisteredAt(
                OffsetDateTime.now(ZoneOffset.UTC)
        );

        updateEntity(
                entity,
                account,
                accountDetails
        );

        return entity;
    }

    // --------------------------------------------------
    // Update existing entity
    // --------------------------------------------------

    public static void updateEntity(

            CloudflareAccountEntity entity,

            CloudflareAccountResponseDto account,

            Map<String, Object> accountDetails

    ) {

        entity.setAccountId(account.id());

        entity.setName(account.name());

        entity.setType(account.type());

        entity.setManagedBy(account.managedBy());

        entity.setAccountCreatedAt(account.createdOn());

        entity.setAccountDetails(accountDetails);

        CloudflareAccountResponseDto.Settings settings =
                account.settings();

        entity.setEnforceTwoFactor(
                settings != null
                        ? settings.enforceTwoFactor()
                        : null
        );

        entity.setApiAccessEnabled(
                settings != null
                        ? settings.apiAccessEnabled()
                        : null
        );

        entity.setUseAccountCustomNsByDefault(
                settings != null
                        ? settings.useAccountCustomNsByDefault()
                        : null
        );

        entity.setDefaultNameservers(
                settings != null
                        ? settings.defaultNameservers()
                        : null
        );

        entity.setAccessApprovalExpiry(
                settings != null
                        ? settings.accessApprovalExpiry()
                        : null
        );

        entity.setAbuseContactEmail(
                settings != null
                        ? settings.abuseContactEmail()
                        : null
        );

        entity.setSyncedAt(
                OffsetDateTime.now(ZoneOffset.UTC)
        );
    }

    // --------------------------------------------------
    // Entity to frontend response
    // --------------------------------------------------

    public static CloudflareAccountResponse toResponse(
            CloudflareAccountEntity entity) {

        return new CloudflareAccountResponse(

                entity.getId(),

                entity.getAccountId(),

                entity.getName(),

                entity.getType(),

                entity.getEnforceTwoFactor(),

                entity.getApiAccessEnabled(),

                entity.getUseAccountCustomNsByDefault(),

                entity.getDefaultNameservers(),

                entity.getAccessApprovalExpiry(),

                entity.getAbuseContactEmail(),

                entity.getAccountCreatedAt(),

                entity.getRegisteredAt(),

                entity.getSyncedAt()
        );
    }

    // --------------------------------------------------
    // Entity list to frontend response list
    // --------------------------------------------------

    public static List<CloudflareAccountResponse> toResponseList(
            List<CloudflareAccountEntity> entities) {

        if (entities == null || entities.isEmpty()) {

            return List.of();
        }

        return entities.stream()

                .map(CloudflareAccountMapper::toResponse)

                .toList();
    }
}