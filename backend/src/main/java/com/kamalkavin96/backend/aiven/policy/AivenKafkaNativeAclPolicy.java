package com.kamalkavin96.backend.aiven.policy;

import com.kamalkavin96.backend.aiven.dto.client.kafka.request
        .AivenKafkaNativeAclCreateRequest;

import com.kamalkavin96.backend.aiven.dto.client.kafka.response
        .AivenKafkaNativeAclDto;

import com.kamalkavin96.backend.aiven.properties
        .AivenKafkaNativeAclProperties;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import java.util.Set;

@Component
@RequiredArgsConstructor
public class AivenKafkaNativeAclPolicy {

    private static final Set<String> RESOURCE_TYPES = Set.of(
            "Topic",
            "Group",
            "Cluster",
            "TransactionalId",
            "DelegationToken",
            "User"
    );

    private static final Set<String> PATTERN_TYPES = Set.of(
            "LITERAL",
            "PREFIXED"
    );

    private static final Set<String> PERMISSION_TYPES = Set.of(
            "ALLOW",
            "DENY"
    );

    private static final Set<String> OPERATIONS = Set.of(
            "All",
            "Read",
            "Write",
            "Create",
            "Delete",
            "Alter",
            "Describe",
            "ClusterAction",
            "DescribeConfigs",
            "AlterConfigs",
            "IdempotentWrite",
            "CreateTokens",
            "DescribeTokens"
    );

    private final AivenKafkaNativeAclProperties properties;

    public void requireMutationEnabled() {

        if (!properties.isMutationEnabled()) {

            throw forbidden(
                    "Kafka native ACL mutations are disabled"
            );
        }
    }

    public void validateCreate(
            AivenKafkaNativeAclCreateRequest request) {

        requireMutationEnabled();

        validateValue(
                request.resourceType(),
                RESOURCE_TYPES,
                "Invalid Kafka ACL resource type"
        );

        validateValue(
                request.patternType(),
                PATTERN_TYPES,
                "Invalid Kafka ACL pattern type"
        );

        validateValue(
                request.permissionType(),
                PERMISSION_TYPES,
                "Invalid Kafka ACL permission type"
        );

        validateValue(
                request.operation(),
                OPERATIONS,
                "Invalid Kafka ACL operation"
        );

        validateText(request.principal(), "principal");
        validateText(request.resourceName(), "resource name");
        validateText(request.host(), "host");

        if (!request.principal().startsWith("User:")

                || request.principal().substring(5).isBlank()) {

            throw badRequest(
                    "Kafka ACL principal must use User:<username>"
            );
        }

        if ("Cluster".equals(request.resourceType())

                && (!"kafka-cluster".equals(request.resourceName())

                || !"LITERAL".equals(request.patternType()))) {

            throw badRequest(
                    "Cluster ACL requires kafka-cluster and LITERAL"
            );
        }

        validateRestrictions(

                request.principal(),

                request.resourceName(),

                request.resourceType(),

                request.permissionType(),

                request.operation()
        );
    }

    public void validateDelete(
            AivenKafkaNativeAclDto acl) {

        requireMutationEnabled();

        validateRestrictions(

                acl.principal(),

                acl.resourceName(),

                acl.resourceType(),

                acl.permissionType(),

                acl.operation()
        );
    }

    private void validateRestrictions(
            String principal,
            String resourceName,
            String resourceType,
            String permissionType,
            String operation) {

        if (!properties.isWildcardEnabled()

                && (containsWildcard(principal)

                || containsWildcard(resourceName))) {

            throw forbidden(
                    "Wildcard Kafka native ACL mutations are disabled"
            );
        }

        if ("Cluster".equals(resourceType)

                && !properties.isClusterEnabled()) {

            throw forbidden(
                    "Cluster-level Kafka ACL mutations are disabled"
            );
        }

        if ("DENY".equals(permissionType)

                && !properties.isDenyEnabled()) {

            throw forbidden(
                    "DENY Kafka ACL mutations are disabled"
            );
        }

        if ("All".equals(operation)

                && !properties.isAllOperationsEnabled()) {

            throw forbidden(
                    "Kafka ACL All operation is disabled"
            );
        }
    }

    private boolean containsWildcard(String value) {

        return value != null

                && (value.contains("*")

                || value.contains("?"));
    }

    private void validateValue(
            String value,
            Set<String> allowedValues,
            String message) {

        if (value == null || !allowedValues.contains(value)) {

            throw badRequest(message);
        }
    }

    private void validateText(
            String value,
            String fieldName) {

        if (value == null

                || value.isBlank()

                || value.length() > 256

                || !value.equals(value.trim())

                || value.chars().anyMatch(Character::isISOControl)) {

            throw badRequest(
                    "Invalid Kafka ACL " + fieldName
            );
        }
    }

    private ResponseStatusException forbidden(String message) {

        return new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                message
        );
    }

    private ResponseStatusException badRequest(String message) {

        return new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                message
        );
    }
}