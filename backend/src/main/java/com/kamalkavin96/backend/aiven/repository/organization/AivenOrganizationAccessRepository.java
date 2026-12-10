package com.kamalkavin96.backend.aiven.repository.organization;

import com.kamalkavin96.backend.aiven.entity.organization.AivenOrganizationAccessEntity;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface AivenOrganizationAccessRepository
        extends JpaRepository<AivenOrganizationAccessEntity, Long> {

    @Query("""
            SELECT access
            FROM AivenOrganizationAccessEntity access
            JOIN FETCH access.organization
            WHERE access.credential.id = :credentialId
            """)
    List<AivenOrganizationAccessEntity> findAllByCredentialId(
            @Param("credentialId") Long credentialId);

    @Query("""
            SELECT access
            FROM AivenOrganizationAccessEntity access
            JOIN FETCH access.organization
            WHERE access.credential.id = :credentialId
              AND access.accessible = true
            ORDER BY access.organization.organizationName
            """)
    List<AivenOrganizationAccessEntity> findAccessibleOrganizations(
            @Param("credentialId") Long credentialId);

    @Query("""
            SELECT access
            FROM AivenOrganizationAccessEntity access
            JOIN FETCH access.organization
            WHERE access.credential.id = :credentialId
              AND access.organization.organizationId = :organizationId
            """)
    Optional<AivenOrganizationAccessEntity> findOrganizationAccess(

            @Param("credentialId") Long credentialId,

            @Param("organizationId") String organizationId);

    @Query("""
            SELECT access
            FROM AivenOrganizationAccessEntity access
            JOIN FETCH access.credential
            JOIN FETCH access.organization
            WHERE access.organization.organizationId = :organizationId
            ORDER BY access.credential.name
            """)
    List<AivenOrganizationAccessEntity> findOrganizationAccessDetails(
            @Param("organizationId") String organizationId);

    boolean existsByCredential_IdAndOrganization_OrganizationIdAndAccessibleTrue(

            Long credentialId,

            String organizationId);
}