package com.kamalkavin96.backend.instabox.docker.service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.instabox.entity.docker.*;

import tools.jackson.databind.JsonNode;

@Component
public class InstaBoxDockerJsonMapper {

    public InstaBoxDockerContainerEntity mapContainer(
            String machineId,
            String machineName,
            JsonNode container,
            Instant syncedAt) {

        JsonNode names = container.path("Names");
        JsonNode health = container.path("Health");
        JsonNode hostConfig = container.path("HostConfig");

        String containerName = names.isArray() && !names.isEmpty()
                ? names.get(0).asString().replaceFirst("^/", "")
                : null;

        return InstaBoxDockerContainerEntity.builder()
                .machineId(machineId)
                .machineName(machineName)
                .containerId(text(container, "Id"))
                .containerName(containerName)
                .image(text(container, "Image"))
                .imageId(text(container, "ImageID"))
                .command(text(container, "Command"))
                .createdEpochSeconds(longValue(container, "Created"))
                .state(text(container, "State"))
                .status(text(container, "Status"))
                .networkMode(text(hostConfig, "NetworkMode"))
                .healthStatus(text(health, "Status"))
                .healthFailingStreak(integer(health, "FailingStreak"))
                .syncedAt(syncedAt)
                .build();
    }

    public InstaBoxDockerContainerImageDescriptionEntity mapImageDescription(
            String machineId,
            JsonNode container,
            Instant syncedAt) {

        JsonNode descriptor = container.path("ImageManifestDescriptor");
        JsonNode annotations = descriptor.path("annotations");
        JsonNode platform = descriptor.path("platform");

        return InstaBoxDockerContainerImageDescriptionEntity.builder()
                .machineId(machineId)
                .containerId(text(container, "Id"))
                .imageId(text(container, "ImageID"))
                .mediaType(text(descriptor, "mediaType"))
                .digest(text(descriptor, "digest"))
                .sizeBytes(longValue(descriptor, "size"))
                .architecture(text(platform, "architecture"))
                .os(text(platform, "os"))

                .bashbrewArch(text(
                        annotations,
                        "com.docker.official-images.bashbrew.arch"))

                .baseDigest(text(
                        annotations,
                        "org.opencontainers.image.base.digest"))

                .baseName(text(
                        annotations,
                        "org.opencontainers.image.base.name"))

                .ociCreated(text(
                        annotations,
                        "org.opencontainers.image.created"))

                .ociRevision(text(
                        annotations,
                        "org.opencontainers.image.revision"))

                .ociSource(text(
                        annotations,
                        "org.opencontainers.image.source"))

                .ociUrl(text(
                        annotations,
                        "org.opencontainers.image.url"))

                .ociVersion(text(
                        annotations,
                        "org.opencontainers.image.version"))

                .syncedAt(syncedAt)
                .build();
    }

    public List<InstaBoxDockerContainerMountEntity> mapMounts(
            String machineId,
            JsonNode container,
            Instant syncedAt) {

        List<InstaBoxDockerContainerMountEntity> mounts =
                new ArrayList<>();

        String containerId = text(container, "Id");

        container.path("Mounts").forEach(mount -> {

            mounts.add(
                    InstaBoxDockerContainerMountEntity.builder()
                            .machineId(machineId)
                            .containerId(containerId)
                            .mountType(text(mount, "Type"))
                            .volumeName(text(mount, "Name"))
                            .sourcePath(text(mount, "Source"))
                            .destinationPath(text(mount, "Destination"))
                            .driver(text(mount, "Driver"))
                            .mountMode(text(mount, "Mode"))
                            .readWrite(bool(mount, "RW"))
                            .propagation(text(mount, "Propagation"))
                            .syncedAt(syncedAt)
                            .build());
        });

        return mounts;
    }

    public List<InstaBoxDockerContainerNetworkEntity> mapNetworks(
            String machineId,
            JsonNode container,
            Instant syncedAt) {

        List<InstaBoxDockerContainerNetworkEntity> networks =
                new ArrayList<>();

        String containerId = text(container, "Id");

        JsonNode networkSettings = container
                .path("NetworkSettings")
                .path("Networks");

        if (!networkSettings.isObject()) {
            return networks;
        }

        networkSettings.properties().forEach(entry -> {

            String networkName = entry.getKey();

            JsonNode network = entry.getValue();

            networks.add(
                    InstaBoxDockerContainerNetworkEntity.builder()
                            .machineId(machineId)
                            .containerId(containerId)
                            .networkName(networkName)
                            .networkId(text(network, "NetworkID"))
                            .endpointId(text(network, "EndpointID"))
                            .gateway(text(network, "Gateway"))
                            .ipAddress(text(network, "IPAddress"))
                            .ipPrefixLen(integer(network, "IPPrefixLen"))
                            .macAddress(text(network, "MacAddress"))
                            .ipv6Gateway(text(network, "IPv6Gateway"))

                            .globalIpv6Address(
                                    text(network, "GlobalIPv6Address"))

                            .globalIpv6PrefixLen(
                                    integer(network, "GlobalIPv6PrefixLen"))

                            .gwPriority(integer(network, "GwPriority"))
                            .syncedAt(syncedAt)
                            .build());
        });

        return networks;
    }

    public List<InstaBoxDockerContainerPortEntity> mapPorts(
            String machineId,
            JsonNode container,
            Instant syncedAt) {

        List<InstaBoxDockerContainerPortEntity> ports =
                new ArrayList<>();

        String containerId = text(container, "Id");

        container.path("Ports").forEach(port -> {

            ports.add(
                    InstaBoxDockerContainerPortEntity.builder()
                            .machineId(machineId)
                            .containerId(containerId)
                            .ipAddress(text(port, "IP"))
                            .privatePort(integer(port, "PrivatePort"))
                            .publicPort(integer(port, "PublicPort"))
                            .portType(text(port, "Type"))
                            .syncedAt(syncedAt)
                            .build());
        });

        return ports;
    }

    private String text(JsonNode node, String field) {

        JsonNode value = node.path(field);

        return value.isMissingNode() || value.isNull()
                ? null
                : value.asString();
    }

    private Integer integer(JsonNode node, String field) {

        JsonNode value = node.path(field);

        return value.isIntegralNumber()
                ? value.asInt()
                : null;
    }

    private Long longValue(JsonNode node, String field) {

        JsonNode value = node.path(field);

        return value.isIntegralNumber()
                ? value.asLong()
                : null;
    }

    private Boolean bool(JsonNode node, String field) {

        JsonNode value = node.path(field);

        return value.isBoolean()
                ? value.asBoolean()
                : null;
    }
}