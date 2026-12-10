package com.kamalkavin96.backend.aiven.repository.project;

import com.kamalkavin96.backend.aiven.entity.project.AivenProjectAccessEntity;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface AivenProjectAccessRepository
        extends JpaRepository<AivenProjectAccessEntity, Long> {

    @Query("""
            SELECT access
            FROM AivenProjectAccessEntity access
            JOIN FETCH access.project
            WHERE access.credential.id = :credentialId
              AND access.project.organizationId = :organizationId
            """)
    List<AivenProjectAccessEntity> findAllByCredentialAndOrganization(

            @Param("credentialId")
            Long credentialId,

            @Param("organizationId")
            String organizationId
    );

    @Query("""
            SELECT access
            FROM AivenProjectAccessEntity access
            JOIN FETCH access.project
            WHERE access.credential.id = :credentialId
              AND access.accessible = true
            ORDER BY access.project.projectId
            """)
    List<AivenProjectAccessEntity> findAccessibleProjects(
            @Param("credentialId") Long credentialId
    );

    @Query("""
            SELECT access
            FROM AivenProjectAccessEntity access
            JOIN FETCH access.project
            WHERE access.credential.id = :credentialId
              AND access.project.organizationId = :organizationId
              AND access.project.projectId = :projectId
            """)
    Optional<AivenProjectAccessEntity> findProjectAccess(

            @Param("credentialId")
            Long credentialId,

            @Param("organizationId")
            String organizationId,

            @Param("projectId")
            String projectId
    );

    @Query("""
            SELECT access
            FROM AivenProjectAccessEntity access
            JOIN FETCH access.credential
            JOIN FETCH access.project
            WHERE access.project.organizationId = :organizationId
              AND access.project.projectId = :projectId
            ORDER BY access.credential.name
            """)
    List<AivenProjectAccessEntity> findProjectAccessDetails(

            @Param("organizationId")
            String organizationId,

            @Param("projectId")
            String projectId
    );

    boolean existsByCredential_IdAndProject_OrganizationIdAndProject_ProjectIdAndAccessibleTrue(

            Long credentialId,

            String organizationId,

            String projectId
    );
}