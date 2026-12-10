package com.kamalkavin96.backend.aiven.mapper.account;

import com.kamalkavin96.backend.aiven.dto.client.account.response.AivenAccountDto;
import com.kamalkavin96.backend.aiven.entity.account.AivenAccountEntity;
import com.kamalkavin96.backend.aiven.entity.account.AivenAccountAccessEntity;

import org.springframework.stereotype.Component;

import java.time.Instant;

@Component
public class AivenAccountMapper {

    public void updateAccount(
            AivenAccountDto source,
            AivenAccountEntity target,
            Instant syncedAt) {

        target.setAccountId(source.accountId());

        target.setAccountName(source.accountName());

        target.setOrganizationId(source.organizationId());

        target.setParentAccountId(source.parentAccountId());

        target.setRootAccountId(source.rootAccountId());

        target.setTenantId(source.tenantId());

        target.setAccountOwnerTeamId(
                source.accountOwnerTeamId()
        );

        target.setPrimaryBillingGroupId(
                source.primaryBillingGroupId()
        );

        target.setFeatures(source.features());

        target.setAccountCreatedAt(source.createTime());

        target.setAccountUpdatedAt(source.updateTime());

        target.setSyncedAt(syncedAt);
    }

    public void updateAccess(
            AivenAccountDto source,
            AivenAccountAccessEntity target,
            Instant syncedAt) {

        target.setAccessSource(source.accessSource());

        target.setAccountMember(source.accountMember());

        target.setAccountOwner(source.accountOwner());

        target.setAccessible(true);

        target.setLastSeenAt(syncedAt);

        target.setSyncedAt(syncedAt);
    }
}