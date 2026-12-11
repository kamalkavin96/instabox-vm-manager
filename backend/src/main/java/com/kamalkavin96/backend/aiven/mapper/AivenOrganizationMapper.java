package com.kamalkavin96.backend.aiven.mapper;

import java.time.Instant;

import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.aiven.entity.AivenOrganizationEntity;
import com.kamalkavin96.backend.aiven.dto.client.response.AivenOrganizationListResponse.OrganizationDetails;

@Component
public class AivenOrganizationMapper {

    public void update(
            AivenOrganizationEntity entity,
            OrganizationDetails dto) {

        entity.setOrganizationId(dto.getOrganizationId());
        entity.setOrganizationName(dto.getOrganizationName());
        entity.setAccountId(dto.getAccountId());
        entity.setTier(dto.getTier());
        entity.setCreateTime(dto.getCreateTime());
        entity.setUpdateTime(dto.getUpdateTime());

        entity.setSyncedAt(Instant.now());
    }
}