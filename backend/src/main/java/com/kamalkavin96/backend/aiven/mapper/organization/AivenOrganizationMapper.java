package com.kamalkavin96.backend.aiven.mapper.organization;

import com.kamalkavin96.backend.aiven.dto.client.organization.response.AivenOrganizationDto;

import com.kamalkavin96.backend.aiven.entity.organization.AivenOrganizationEntity;
import com.kamalkavin96.backend.aiven.entity.organization.AivenOrganizationAccessEntity;

import org.springframework.stereotype.Component;

import java.time.Instant;

@Component
public class AivenOrganizationMapper {

    public void updateOrganization(

            AivenOrganizationDto source,

            AivenOrganizationEntity target,

            Instant syncedAt) {

        target.setOrganizationId(
                source.organizationId());

        target.setOrganizationName(
                source.organizationName());

        target.setAccountId(
                source.accountId());

        target.setDefaultGovernanceUserGroupId(
                source.defaultGovernanceUserGroupId());

        target.setTier(
                source.tier());

        target.setOrganizationCreatedAt(
                source.createTime());

        target.setOrganizationUpdatedAt(
                source.updateTime());

        target.setSyncedAt(syncedAt);
    }

    public void updateAccess(

            AivenOrganizationAccessEntity target,

            Instant syncedAt) {

        target.setAccessible(true);

        target.setLastSeenAt(syncedAt);

        target.setSyncedAt(syncedAt);
    }
}