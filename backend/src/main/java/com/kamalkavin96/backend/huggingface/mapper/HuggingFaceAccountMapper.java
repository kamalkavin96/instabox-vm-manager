package com.kamalkavin96.backend.huggingface.mapper;

import java.time.OffsetDateTime;
import java.util.List;

import com.kamalkavin96.backend.huggingface.dto.response.account.HuggingFaceAccountResponse;
import com.kamalkavin96.backend.huggingface.dto.response.account.HuggingFaceAccountResponseDto;
import com.kamalkavin96.backend.huggingface.entity.HuggingFaceAccountEntity;

public final class HuggingFaceAccountMapper {

    private HuggingFaceAccountMapper() {
    }

    public static HuggingFaceAccountEntity toEntity(
            HuggingFaceAccountResponseDto account) {

        HuggingFaceAccountEntity entity =
                new HuggingFaceAccountEntity();

        entity.setAccountId(account.id());
        entity.setType(account.type());
        entity.setName(account.name());
        entity.setFullname(account.fullname());
        entity.setEmail(account.email());
        entity.setEmailVerified(account.emailVerified());
        entity.setCanPay(account.canPay());
        entity.setBillingMode(account.billingMode());
        entity.setPeriodEnd(account.periodEnd());
        entity.setIsPro(account.isPro());
        entity.setAvatarUrl(account.avatarUrl());

        if (account.auth() != null) {

            entity.setAuthType(account.auth().type());

            if (account.auth().accessToken() != null) {

                var token = account.auth().accessToken();

                entity.setTokenDisplayName(token.displayName());
                entity.setTokenRole(token.role());
                entity.setTokenCreatedAt(token.createdAt());
            }
        }

        entity.setSyncedAt(OffsetDateTime.now());

        return entity;
    }

    public static HuggingFaceAccountResponse toResponse(
            HuggingFaceAccountEntity entity) {

        return new HuggingFaceAccountResponse(
                entity.getId(),
                entity.getAccountId(),
                entity.getName(),
                entity.getFullname(),
                entity.getEmail(),
                entity.getAvatarUrl(),
                entity.getEmailVerified(),
                entity.getIsPro(),
                entity.getCanPay(),
                entity.getBillingMode(),
                entity.getTokenDisplayName(),
                entity.getTokenRole(),
                entity.getSyncedAt()
        );
    }

    public static List<HuggingFaceAccountResponse> toResponseList(
            List<HuggingFaceAccountEntity> entities) {

        if (entities == null || entities.isEmpty()) {
            return List.of();
        }

        return entities.stream()
                .map(HuggingFaceAccountMapper::toResponse)
                .toList();
    }
}