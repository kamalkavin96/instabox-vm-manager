package com.kamalkavin96.backend.aiven.mapper.project;

import com.kamalkavin96.backend.aiven.dto.client.project.response.AivenProjectDto;

import com.kamalkavin96.backend.aiven.entity.project.AivenProjectEntity;
import com.kamalkavin96.backend.aiven.entity.project.AivenProjectAccessEntity;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Component;

import tools.jackson.databind.ObjectMapper;

import java.time.Instant;

@Component
@RequiredArgsConstructor
public class AivenProjectMapper {

    private final ObjectMapper objectMapper;

    public void updateProject(

            AivenProjectDto source,

            AivenProjectEntity target,

            String organizationId,

            Instant syncedAt,

            boolean fullDetails) {

        target.setProjectId(source.projectId());

        target.setOrganizationId(organizationId);

        if (fullDetails || source.accountId() != null) {
            target.setAccountId(source.accountId());
        }

        if (fullDetails || source.parentId() != null) {
            target.setParentId(source.parentId());
        }

        if (fullDetails || source.billingGroupId() != null) {
            target.setBillingGroupId(source.billingGroupId());
        }

        if (fullDetails || source.basePort() != null) {
            target.setBasePort(source.basePort());
        }

        if (fullDetails || source.tags() != null) {

            target.setTags(
                    source.tags() == null
                            ? null
                            : objectMapper.valueToTree(source.tags()));
        }

        if (fullDetails || source.features() != null) {

            target.setFeatures(
                    source.features() == null
                            ? null
                            : objectMapper.valueToTree(source.features()));
        }

        if (fullDetails || source.techEmails() != null) {

            target.setTechEmails(
                    source.techEmails() == null
                            ? null
                            : objectMapper.valueToTree(source.techEmails()));
        }

        if (fullDetails || source.endOfLifeExtension() != null) {

            target.setEndOfLifeExtension(
                    source.endOfLifeExtension() == null
                            ? null
                            : objectMapper.valueToTree(
                                    source.endOfLifeExtension()));
        }

        target.setSyncedAt(syncedAt);

        if (fullDetails) {

            target.setDetailsFetched(true);

            target.setDetailsSyncedAt(syncedAt);
        }
    }

    public void updateAccess(

            AivenProjectAccessEntity target,

            Instant syncedAt) {

        target.setAccessible(true);

        target.setLastSeenAt(syncedAt);

        target.setSyncedAt(syncedAt);
    }
}