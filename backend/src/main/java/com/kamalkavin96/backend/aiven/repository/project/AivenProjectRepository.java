package com.kamalkavin96.backend.aiven.repository.project;

import com.kamalkavin96.backend.aiven.entity.project.AivenProjectEntity;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface AivenProjectRepository
        extends JpaRepository<AivenProjectEntity, Long> {

    Optional<AivenProjectEntity>
    findByOrganizationIdAndProjectId(
            String organizationId,
            String projectId
    );

    List<AivenProjectEntity>
    findByOrganizationIdAndProjectIdIn(
            String organizationId,
            Collection<String> projectIds
    );

    List<AivenProjectEntity>
    findByOrganizationIdOrderByProjectIdAsc(
            String organizationId
    );

    List<AivenProjectEntity> findByAccountId(
            String accountId
    );

    List<AivenProjectEntity> findByParentId(
            String parentId
    );

    List<AivenProjectEntity> findByBillingGroupId(
            String billingGroupId
    );

    List<AivenProjectEntity> findByEnabledTrue();

    List<AivenProjectEntity> findByDetailsFetchedFalse();

    List<AivenProjectEntity>
    findAllByOrderByOrganizationIdAscProjectIdAsc();

    boolean existsByOrganizationIdAndProjectId(
            String organizationId,
            String projectId
    );
}