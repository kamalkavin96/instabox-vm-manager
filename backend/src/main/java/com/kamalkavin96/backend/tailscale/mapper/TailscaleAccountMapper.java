package com.kamalkavin96.backend.tailscale.mapper;

import com.kamalkavin96.backend.tailscale.dto.response.TailscaleAccountResponse;
import com.kamalkavin96.backend.tailscale.entity.TailscaleAccountEntity;

public final class TailscaleAccountMapper {

    private TailscaleAccountMapper() {
    }

    public static TailscaleAccountResponse toResponse(
            TailscaleAccountEntity entity) {

        return new TailscaleAccountResponse(
                entity.getId(),
                entity.getAccountName(),
                entity.getTailnet(),
                entity.getAuthenticationType(),
                entity.isCredentialsVerified(),
                entity.getDeviceCount(),
                entity.getVerifiedAt(),
                entity.getTokenExpiresAt(),
                entity.getSyncedAt(),
                entity.getCreatedAt(),
                entity.getUpdatedAt()
        );
    }
}