package com.kamalkavin96.backend.aiven.repository.account;

import com.kamalkavin96.backend.aiven.entity.account.AivenAccountEntity;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface AivenAccountRepository
        extends JpaRepository<AivenAccountEntity, Long> {

    Optional<AivenAccountEntity> findByAccountId(
            String accountId
    );

    List<AivenAccountEntity> findByAccountIdIn(
            Collection<String> accountIds
    );

    List<AivenAccountEntity> findByOrganizationId(
            String organizationId
    );

    List<AivenAccountEntity> findByParentAccountId(
            String parentAccountId
    );

    List<AivenAccountEntity> findByRootAccountId(
            String rootAccountId
    );

    List<AivenAccountEntity> findByEnabledTrue();

    List<AivenAccountEntity> findAllByOrderByAccountNameAsc();

    boolean existsByAccountId(String accountId);
}