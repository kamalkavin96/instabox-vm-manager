package com.kamalkavin96.backend.aiven.repository;

import com.kamalkavin96.backend.aiven.entity.AivenServiceEntity;

import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

public interface AivenServiceRepository
        extends AivenBaseServiceRepository<AivenServiceEntity> {

    List<AivenServiceEntity> findAllByServiceType(String serviceType);

    List<AivenServiceEntity> findAllByState(String state);

    long countByServiceType(String serviceType);

    long countByState(String state);

    // Parameterized local-only update: do not rewrite any provider-managed fields.
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query(value = "UPDATE aiven_services SET notes = :notes WHERE id = :id", nativeQuery = true)
    int updateNotes(@Param("id") UUID id, @Param("notes") String notes);

    // ==================================================
    // UPDATE OBSERVED SERVICE STATE
    // ==================================================

    @Modifying(
            clearAutomatically = true,
            flushAutomatically = true
    )
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    @Query("""
            UPDATE AivenServiceEntity service
            SET service.state = :state
            WHERE service.organizationId = :organizationId
              AND service.projectId = :projectId
              AND service.serviceName = :serviceName
            """)
    int updateServiceState(
            @Param("organizationId") String organizationId,
            @Param("projectId") String projectId,
            @Param("serviceName") String serviceName,
            @Param("state") String state
    );
}