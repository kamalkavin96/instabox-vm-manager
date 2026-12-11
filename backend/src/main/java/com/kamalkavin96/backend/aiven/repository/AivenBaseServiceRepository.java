package com.kamalkavin96.backend.aiven.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.repository.NoRepositoryBean;

@NoRepositoryBean
public interface AivenBaseServiceRepository<T>
        extends JpaRepository<T, UUID> {

    Optional<T> findByProjectIdAndServiceName(
            String projectId,
            String serviceName
    );

    List<T> findAllByProjectId(String projectId);

    List<T> findAllByOrganizationId(String organizationId);

    boolean existsByProjectIdAndServiceName(
            String projectId,
            String serviceName
    );

    long deleteByProjectIdAndServiceName(
            String projectId,
            String serviceName
    );

    long deleteByProjectId(String projectId);

    long deleteByOrganizationId(String organizationId);
}