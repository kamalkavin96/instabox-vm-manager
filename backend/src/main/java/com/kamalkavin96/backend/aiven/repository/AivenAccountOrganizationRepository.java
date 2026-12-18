package com.kamalkavin96.backend.aiven.repository;

import com.kamalkavin96.backend.aiven.entity.AivenAccountOrganizationEntity;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AivenAccountOrganizationRepository extends JpaRepository<AivenAccountOrganizationEntity, UUID> {
    Optional<AivenAccountOrganizationEntity> findByUserIdAndOrganizationId(String userId, String organizationId);

    List<AivenAccountOrganizationEntity> findAllByUserId(String userId);

    List<AivenAccountOrganizationEntity> findAllByOrganizationId(String organizationId);

    boolean existsByOrganizationId(String organizationId);

    long deleteByUserId(String userId);

    long deleteByOrganizationId(String organizationId);

    long deleteByUserIdAndOrganizationId(String userId, String organizationId);
}
