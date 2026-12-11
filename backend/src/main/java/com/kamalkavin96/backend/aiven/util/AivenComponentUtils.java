package com.kamalkavin96.backend.aiven.util;

import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

import com.kamalkavin96.backend.aiven.constant.AivenServiceType;

import com.kamalkavin96.backend.aiven.dto.client.response.AivenServiceListResponse.Component;

import com.kamalkavin96.backend.aiven.dto.client.response.AivenServiceListResponse.ServiceDetails;

public final class AivenComponentUtils {

    private AivenComponentUtils() {
    }

    // =========================================================
    // PRIMARY COMPONENT
    // =========================================================

    public static Optional<Component> findPrimary(
            ServiceDetails service) {

        if (service == null) {
            return Optional.empty();
        }

        String serviceType = AivenServiceType.normalize(
                service.getServiceType());

        return switch (serviceType) {

            case AivenServiceType.POSTGRESQL ->
                find(service.getComponents(), "pg");

            case AivenServiceType.MYSQL ->
                find(service.getComponents(), "mysql");

            case AivenServiceType.KAFKA ->
                findKafkaPrimary(service.getComponents());

            case AivenServiceType.OPENSEARCH ->
                find(service.getComponents(), "opensearch");

            case AivenServiceType.VALKEY,
                    AivenServiceType.REDIS ->
                find(service.getComponents(), "valkey", "redis");

            default -> Optional.empty();
        };
    }

    // =========================================================
    // FIND COMPONENT
    // =========================================================

    public static Optional<Component> find(
            List<Component> components,
            String... componentNames) {

        if (components == null || components.isEmpty()) {
            return Optional.empty();
        }

        return components.stream()
                .filter(Objects::nonNull)
                .filter(component -> Arrays.stream(componentNames)
                        .anyMatch(name -> name.equalsIgnoreCase(
                                component.getComponent())))
                .filter(AivenComponentUtils::hasValidEndpoint)
                .min(Comparator.comparingInt(
                        AivenComponentUtils::priority));
    }

    // =========================================================
    // KAFKA AUTHENTICATION COMPONENT
    // =========================================================

    public static Optional<Component> findKafkaAuthentication(
            List<Component> components,
            String authenticationMethod) {

        if (components == null || authenticationMethod == null) {
            return Optional.empty();
        }

        return components.stream()
                .filter(Objects::nonNull)
                .filter(component -> "kafka".equalsIgnoreCase(
                        component.getComponent()))
                .filter(component -> authenticationMethod.equalsIgnoreCase(
                        component.getKafkaAuthenticationMethod()))
                .filter(AivenComponentUtils::hasValidEndpoint)
                .min(Comparator.comparingInt(
                        AivenComponentUtils::priority));
    }

    private static Optional<Component> findKafkaPrimary(
            List<Component> components) {

        return findKafkaAuthentication(
                components,
                "certificate")
                .or(() -> findKafkaAuthentication(
                        components,
                        "sasl"))
                .or(() -> find(components, "kafka"));
    }

    // =========================================================
    // ENDPOINT VALIDATION
    // =========================================================

    private static boolean hasValidEndpoint(
            Component component) {

        return component.getHost() != null
                && !component.getHost().isBlank()
                && component.getPort() != null
                && component.getPort() > 0
                && component.getPort() <= 65535;
    }

    // =========================================================
    // COMPONENT PRIORITY
    // =========================================================

    private static int priority(Component component) {

        int priority = 0;

        if (!"primary".equalsIgnoreCase(component.getUsage())) {
            priority += 10;
        }

        if (!"dynamic".equalsIgnoreCase(component.getRoute())) {
            priority += 1;
        }

        return priority;
    }
}