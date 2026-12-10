package com.kamalkavin96.backend.aiven.repository.service;

import com.kamalkavin96.backend.aiven.entity.service.AivenServiceAccessEntity;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface AivenServiceAccessRepository
        extends JpaRepository<AivenServiceAccessEntity, Long> {

    @Query("""
            SELECT access
            FROM AivenServiceAccessEntity access
            JOIN FETCH access.service service
            JOIN FETCH service.project
            WHERE access.credential.id = :credentialId
              AND service.project.id = :projectId
            """)
    List<AivenServiceAccessEntity> findAllByCredentialAndProject(

            @Param("credentialId") Long credentialId,

            @Param("projectId") Long projectId);

    @Query("""
            SELECT access
            FROM AivenServiceAccessEntity access
            JOIN FETCH access.service service
            JOIN FETCH service.project
            WHERE access.credential.id = :credentialId
              AND access.accessible = true
            ORDER BY service.serviceName
            """)
    List<AivenServiceAccessEntity> findAccessibleServices(

            @Param("credentialId") Long credentialId);

    @Query("""
            SELECT access
            FROM AivenServiceAccessEntity access
            JOIN FETCH access.service service
            JOIN FETCH service.project
            WHERE access.credential.id = :credentialId
              AND service.project.id = :projectId
              AND service.serviceName = :serviceName
            """)
    Optional<AivenServiceAccessEntity> findServiceAccess(

            @Param("credentialId") Long credentialId,

            @Param("projectId") Long projectId,

            @Param("serviceName") String serviceName);

    @Query("""
            SELECT access
            FROM AivenServiceAccessEntity access
            JOIN FETCH access.credential
            JOIN FETCH access.service service
            JOIN FETCH service.project
            WHERE service.id = :serviceId
            ORDER BY access.credential.name
            """)
    List<AivenServiceAccessEntity> findServiceAccessDetails(

            @Param("serviceId") Long serviceId);

    @Query("""
            SELECT access
            FROM AivenServiceAccessEntity access
            JOIN FETCH access.credential credential
            JOIN FETCH access.service service
            JOIN FETCH service.project
            WHERE service.id = :serviceId
              AND access.accessible = true
              AND credential.enabled = true
              AND (
                    credential.expiresAt IS NULL
                    OR credential.expiresAt > CURRENT_TIMESTAMP
              )
            ORDER BY access.lastSeenAt DESC
            """)
    List<AivenServiceAccessEntity> findAvailableCredentials(

            @Param("serviceId") Long serviceId);

    boolean existsByCredential_IdAndService_IdAndAccessibleTrue(

            Long credentialId,

            Long serviceId);
}