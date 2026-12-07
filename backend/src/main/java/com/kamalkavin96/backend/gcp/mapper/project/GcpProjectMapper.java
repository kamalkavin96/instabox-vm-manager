package com.kamalkavin96.backend.gcp.mapper.project;

import com.kamalkavin96.backend.gcp.entity.project.GcpProjectEntity;
import com.kamalkavin96.backend.gcp.dto.response.project.GcpProjectResponse;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Component;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Map;

@Component
@RequiredArgsConstructor
public class GcpProjectMapper {

    private final ObjectMapper objectMapper;

    public void updateEntity(
        GcpProjectEntity entity,
        Long accountId,
        JsonNode node
    ) {

        String resourceName = text(node, "name");

        if (
            resourceName == null ||
            !resourceName.matches("projects/[0-9]+")
        ) {

            throw new IllegalArgumentException(
                "Invalid GCP project resource name"
            );
        }

        entity.setAccountId(accountId);

        entity.setResourceName(resourceName);

        entity.setProjectNumber(
            resourceName.substring("projects/".length())
        );

        entity.setProjectId(
            text(node, "projectId")
        );

        entity.setDisplayName(
            text(node, "displayName")
        );

        entity.setState(
            text(node, "state")
        );

        entity.setEtag(
            text(node, "etag")
        );

        String parent = text(node, "parent");

        entity.setParent(parent);

        if (parent != null && parent.contains("/")) {

            String[] parts = parent.split("/", 2);

            entity.setParentType(parts[0]);
            entity.setParentId(parts[1]);

        } else {

            entity.setParentType(null);
            entity.setParentId(null);
        }

        JsonNode labels = node.get("labels");

        entity.setLabels(
            labels != null && labels.isObject()
                ? objectMapper.convertValue(
                    labels,
                    new TypeReference<Map<String, String>>() {}
                )
                : Map.of()
        );

        entity.setProjectDetails(
            objectMapper.convertValue(
                node,
                new TypeReference<Map<String, Object>>() {}
            )
        );

        entity.setProjectCreatedAt(
            date(node, "createTime")
        );

        entity.setProjectUpdatedAt(
            date(node, "updateTime")
        );

        entity.setProjectDeletedAt(
            date(node, "deleteTime")
        );

        entity.setSyncedAt(
            OffsetDateTime.now(ZoneOffset.UTC)
        );
    }

    public GcpProjectResponse toResponse(
        GcpProjectEntity entity
    ) {

        return new GcpProjectResponse(

            entity.getId(),
            entity.getAccountId(),
            entity.getProjectNumber(),
            entity.getProjectId(),
            entity.getResourceName(),
            entity.getDisplayName(),
            entity.getParent(),
            entity.getParentType(),
            entity.getParentId(),
            entity.getState(),
            entity.getEtag(),
            entity.getLabels(),
            entity.getProjectCreatedAt(),
            entity.getProjectUpdatedAt(),
            entity.getProjectDeletedAt(),
            entity.getSyncedAt()
        );
    }

    private String text(
        JsonNode node,
        String field
    ) {

        JsonNode value = node.get(field);

        return value == null || value.isNull()
            ? null
            : value.asText();
    }

    private OffsetDateTime date(
        JsonNode node,
        String field
    ) {

        String value = text(node, field);

        return value == null || value.isBlank()
            ? null
            : OffsetDateTime.parse(value);
    }
}