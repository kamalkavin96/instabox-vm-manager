package com.kamalkavin96.backend.aiven.repository.service;

import com.kamalkavin96.backend.aiven.entity.service.AivenServiceEntity;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface AivenServiceRepository
        extends JpaRepository<AivenServiceEntity, Long> {

    @EntityGraph(attributePaths = "project")
    Optional<AivenServiceEntity> findByProject_IdAndServiceName(

            Long projectId,

            String serviceName);

    @EntityGraph(attributePaths = "project")
    List<AivenServiceEntity> findByProject_IdAndServiceNameIn(

            Long projectId,

            Collection<String> serviceNames);

    @EntityGraph(attributePaths = "project")
    List<AivenServiceEntity> findByProject_IdOrderByServiceNameAsc(

            Long projectId);

    @EntityGraph(attributePaths = "project")
    List<AivenServiceEntity> findByProject_OrganizationIdOrderByServiceNameAsc(

            String organizationId);

    @EntityGraph(attributePaths = "project")
    List<AivenServiceEntity> findByServiceTypeOrderByServiceNameAsc(

            String serviceType);

    @EntityGraph(attributePaths = "project")
    List<AivenServiceEntity> findByProject_IdAndServiceTypeOrderByServiceNameAsc(

            Long projectId,

            String serviceType);

    @EntityGraph(attributePaths = "project")
    List<AivenServiceEntity> findByState(
            String state);

    @EntityGraph(attributePaths = "project")
    List<AivenServiceEntity> findByPlan(
            String plan);

    @EntityGraph(attributePaths = "project")
    List<AivenServiceEntity> findByCloudName(
            String cloudName);

    @EntityGraph(attributePaths = "project")
    List<AivenServiceEntity> findByEnabledTrue();

    @EntityGraph(attributePaths = "project")
    List<AivenServiceEntity> findByDetailsFetchedFalse();

    @EntityGraph(attributePaths = "project")
    List<AivenServiceEntity> findAllByOrderByServiceNameAsc();

    boolean existsByProject_IdAndServiceName(

            Long projectId,

            String serviceName);

    long countByServiceType(
            String serviceType);

    long countByState(
            String state);

    long countByProject_Id(
            Long projectId);
}