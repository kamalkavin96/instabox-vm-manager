package com.kamalkavin96.backend.aiven.repository.organization;

import com.kamalkavin96.backend.aiven.entity.organization.AivenOrganizationEntity;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface AivenOrganizationRepository
        extends JpaRepository<AivenOrganizationEntity, Long> {

    Optional<AivenOrganizationEntity> findByOrganizationId(
            String organizationId
    );

    List<AivenOrganizationEntity> findByOrganizationIdIn(
            Collection<String> organizationIds
    );

    List<AivenOrganizationEntity> findByAccountId(
            String accountId
    );

    List<AivenOrganizationEntity> findByTier(
            String tier
    );

    List<AivenOrganizationEntity> findByEnabledTrue();

    List<AivenOrganizationEntity>
    findAllByOrderByOrganizationNameAsc();

    boolean existsByOrganizationId(
            String organizationId
    );
}