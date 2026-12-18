package com.kamalkavin96.backend.aiven.repository;

import com.kamalkavin96.backend.aiven.entity.AivenProjectEntity;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AivenProjectRepository extends JpaRepository<AivenProjectEntity, UUID> {
    Optional<AivenProjectEntity> findByProjectId(String projectId);

    List<AivenProjectEntity> findAllByOrganizationId(String organizationId);

    boolean existsByProjectId(String projectId);

    long deleteByProjectId(String projectId);

    long deleteByOrganizationId(String organizationId);
}
