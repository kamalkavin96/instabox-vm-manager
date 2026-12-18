package com.kamalkavin96.backend.aiven.mapper;

import com.kamalkavin96.backend.aiven.dto.client.response.AivenProjectListResponse.ProjectDetails;
import com.kamalkavin96.backend.aiven.entity.AivenProjectEntity;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Component;

import tools.jackson.databind.ObjectMapper;

import java.time.Instant;

@Component
@RequiredArgsConstructor
public class AivenProjectMapper {
    private final ObjectMapper objectMapper;

    public void update(AivenProjectEntity entity, String organizationId, ProjectDetails dto) {
        entity.setOrganizationId(organizationId);
        entity.setProjectId(dto.getProjectId());
        entity.setAccountId(dto.getAccountId());
        entity.setBillingGroupId(dto.getBillingGroupId());
        entity.setParentId(dto.getParentId());
        entity.setBasePort(dto.getBasePort());
        entity.setTags(objectMapper.valueToTree(dto.getTags()));
        entity.setTechEmails(objectMapper.valueToTree(dto.getTechEmails()));
        entity.setEndOfLifeExtension(objectMapper.valueToTree(dto.getEndOfLifeExtension()));
        entity.setSyncedAt(Instant.now());
    }
}
