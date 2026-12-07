package com.kamalkavin96.backend.oracle.mapper;

import com.kamalkavin96.backend.oracle.entity.OracleCompartmentEntity;
import com.kamalkavin96.backend.oracle.dto.response.compartment.OracleCompartmentResponse;

import com.oracle.bmc.identity.model.Compartment;
import com.oracle.bmc.identity.model.Tenancy;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Date;
import java.util.List;
import java.util.LinkedHashMap;
import java.util.Map;

public final class OracleCompartmentMapper {

    private OracleCompartmentMapper() {
    }

    public static OracleCompartmentEntity toEntity(
            String tenancyId,
            Compartment compartment) {

        OracleCompartmentEntity entity =
                new OracleCompartmentEntity();

        entity.setTenancyId(tenancyId);
        entity.setCompartmentId(compartment.getId());

        entity.setParentCompartmentId(
                compartment.getCompartmentId()
        );

        entity.setName(compartment.getName());
        entity.setDescription(compartment.getDescription());

        entity.setLifecycleState(
                compartment.getLifecycleState() == null
                        ? null
                        : compartment.getLifecycleState().getValue()
        );

        entity.setAccessible(compartment.getIsAccessible());

        entity.setRootCompartment(false);

        entity.setFreeformTags(
                compartment.getFreeformTags()
        );

        entity.setDefinedTags(
                compartment.getDefinedTags()
        );

        entity.setCompartmentCreatedAt(
                toOffsetDateTime(compartment.getTimeCreated())
        );

        entity.setSyncedAt(
                OffsetDateTime.now(ZoneOffset.UTC)
        );

        Map<String, Object> details = new LinkedHashMap<>();

        details.put("id", compartment.getId());
        details.put("compartmentId", compartment.getCompartmentId());
        details.put("name", compartment.getName());
        details.put("description", compartment.getDescription());
        details.put("lifecycleState", entity.getLifecycleState());
        details.put("isAccessible", compartment.getIsAccessible());
        details.put("freeformTags", compartment.getFreeformTags());
        details.put("definedTags", compartment.getDefinedTags());

        details.put(
                "timeCreated",
                entity.getCompartmentCreatedAt() == null
                        ? null
                        : entity.getCompartmentCreatedAt().toString()
        );

        entity.setCompartmentDetails(details);

        return entity;
    }

    public static OracleCompartmentEntity toRootEntity(
            Tenancy tenancy) {

        OracleCompartmentEntity entity =
                new OracleCompartmentEntity();

        entity.setTenancyId(tenancy.getId());
        entity.setCompartmentId(tenancy.getId());
        entity.setParentCompartmentId(null);
        entity.setName(tenancy.getName());
        entity.setDescription(tenancy.getDescription());

        entity.setRootCompartment(true);
        entity.setLifecycleState("ACTIVE");

        // Successful tenancy retrieval does not prove
        // permission to manage every resource in it.
        entity.setAccessible(null);

        entity.setSyncedAt(
                OffsetDateTime.now(ZoneOffset.UTC)
        );

        Map<String, Object> details = new LinkedHashMap<>();

        details.put("id", tenancy.getId());
        details.put("name", tenancy.getName());
        details.put("description", tenancy.getDescription());
        details.put("homeRegionKey", tenancy.getHomeRegionKey());
        details.put("rootCompartment", true);

        entity.setCompartmentDetails(details);

        return entity;
    }

    public static OracleCompartmentResponse toResponse(
            OracleCompartmentEntity entity) {

        return new OracleCompartmentResponse(
                entity.getId(),
                entity.getTenancyId(),
                entity.getCompartmentId(),
                entity.getParentCompartmentId(),
                entity.getName(),
                entity.getDescription(),
                entity.getLifecycleState(),
                entity.getAccessible(),
                entity.isRootCompartment(),
                entity.getFreeformTags(),
                entity.getDefinedTags(),
                entity.getCompartmentCreatedAt(),
                entity.getSyncedAt()
        );
    }

    public static List<OracleCompartmentResponse> toResponseList(
            List<OracleCompartmentEntity> entities) {

        return entities.stream()
                .map(OracleCompartmentMapper::toResponse)
                .toList();
    }

    private static OffsetDateTime toOffsetDateTime(Date date) {

        return date == null
                ? null
                : date.toInstant().atOffset(ZoneOffset.UTC);
    }
}