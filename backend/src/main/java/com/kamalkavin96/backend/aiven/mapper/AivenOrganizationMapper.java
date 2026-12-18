package com.kamalkavin96.backend.aiven.mapper;

import com.kamalkavin96.backend.aiven.dto.client.response.AivenOrganizationListResponse.OrganizationDetails;
import com.kamalkavin96.backend.aiven.entity.AivenOrganizationEntity;

import org.springframework.stereotype.Component;

import java.time.Instant;

@Component
public class AivenOrganizationMapper {
    public void update(AivenOrganizationEntity entity, OrganizationDetails dto) {
        entity.setOrganizationId(dto.getOrganizationId());
        entity.setOrganizationName(dto.getOrganizationName());
        entity.setAccountId(dto.getAccountId());
        entity.setTier(dto.getTier());
        entity.setCreateTime(dto.getCreateTime());
        entity.setUpdateTime(dto.getUpdateTime());
        entity.setSyncedAt(Instant.now());
    }
}
