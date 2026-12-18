package com.kamalkavin96.backend.aiven.repository;

import com.kamalkavin96.backend.aiven.entity.AivenOrganizationEntity;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AivenOrganizationRepository extends JpaRepository<AivenOrganizationEntity, UUID> {
    Optional<AivenOrganizationEntity> findByOrganizationId(String organizationId);

    boolean existsByOrganizationId(String organizationId);

    long deleteByOrganizationId(String organizationId);

    List<AivenOrganizationEntity> findAllByOrganizationIdIn(Collection<String> organizationIds);
}
