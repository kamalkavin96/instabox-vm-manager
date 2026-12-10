package com.kamalkavin96.backend.aiven.policy.service;

import com.kamalkavin96.backend.aiven.dto.client.service.request.AivenServiceCreateRequest;
import com.kamalkavin96.backend.aiven.dto.client.service.request.AivenServiceUpdateRequest;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;

@Component
public class AivenServicePlanPolicy {

    private static final Set<String> SUPPORTED_SERVICE_TYPES = Set.of(
            "pg",
            "kafka",
            "opensearch",
            "valkey");

    private final Set<String> approvedPlans;

    public AivenServicePlanPolicy(

            @Value("${aiven.service.approved-plans:}") String configuredPlans) {

        this.approvedPlans = Arrays.stream(
                configuredPlans.split(","))
                .map(String::trim)
                .filter(value -> !value.isBlank())
                .collect(Collectors.toUnmodifiableSet());
    }

    /**
     * Validate service creation.
     */
    public void validateCreate(
            AivenServiceCreateRequest request) {

        if (request == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Service creation request is required");
        }

        if (request.serviceType() == null ||
                !SUPPORTED_SERVICE_TYPES.contains(
                        request.serviceType())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Unsupported Aiven service type");
        }

        validatePlan(request.plan());

        if (request.diskSpaceMb() != null ||
                request.projectVpcId() != null ||
                request.cmkId() != null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Custom storage, VPC and CMK are not allowed by the current provisioning policy");
        }
    }

    /**
     * Validate service configuration changes.
     */
    public void validateUpdate(
            AivenServiceUpdateRequest request) {

        if (request == null || request.isEmpty()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "At least one update field is required");
        }

        if (request.plan() != null ||
                request.cloud() != null ||
                request.diskSpaceMb() != null ||
                request.projectVpcId() != null ||
                request.cmkId() != null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Infrastructure changes are disabled by the current service policy");
        }
    }

    /**
     * Validate an approved provisioning plan.
     */
    public void validatePlan(String plan) {

        if (plan == null ||
                !approvedPlans.contains(plan)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "The requested service plan is not approved");
        }
    }

    public Set<String> getApprovedPlans() {

        return approvedPlans;
    }

    public Set<String> getSupportedServiceTypes() {

        return SUPPORTED_SERVICE_TYPES;
    }
}