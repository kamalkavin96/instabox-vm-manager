package com.kamalkavin96.backend.instabox.docker.service;

import java.time.Instant;

import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.instabox.entity.docker.InstaBoxDockerImageEntity;
import com.kamalkavin96.backend.instabox.entity.docker.InstaBoxDockerNetworkEntity;
import com.kamalkavin96.backend.instabox.entity.docker.InstaBoxDockerVolumeEntity;

import tools.jackson.databind.JsonNode;

@Component
public class InstaBoxDockerResourceMapper {

    public InstaBoxDockerImageEntity mapImage(
            String machineId,
            String machineName,
            JsonNode image,
            Instant syncedAt) {

        String repoTag = firstText(image.path("RepoTags"));

        String repoDigest = firstText(image.path("RepoDigests"));

        String repository = null;

        String tag = null;

        if (repoTag != null) {

            int lastColon = repoTag.lastIndexOf(':');

            int lastSlash = repoTag.lastIndexOf('/');

            if (lastColon > lastSlash) {

                repository = repoTag.substring(0, lastColon);

                tag = repoTag.substring(lastColon + 1);

            } else {

                repository = repoTag;
            }
        }

        return InstaBoxDockerImageEntity.builder()
                .machineId(machineId)
                .machineName(machineName)
                .imageId(text(image, "Id"))
                .repository(repository)
                .tag(tag)
                .repoDigest(repoDigest)
                .architecture(text(image, "Architecture"))
                .os(text(image, "Os"))
                .sizeBytes(longValue(image, "Size"))
                .virtualSizeBytes(longValue(image, "VirtualSize"))
                .createdEpochSeconds(longValue(image, "Created"))
                .syncedAt(syncedAt)
                .build();
    }

    public InstaBoxDockerNetworkEntity mapNetwork(
            String machineId,
            String machineName,
            JsonNode network,
            Instant syncedAt) {

        JsonNode ipamConfigs = network.path("IPAM").path("Config");

        JsonNode ipam = ipamConfigs.path(0);

        return InstaBoxDockerNetworkEntity.builder()
                .machineId(machineId)
                .machineName(machineName)
                .networkId(text(network, "Id"))
                .networkName(text(network, "Name"))
                .driver(text(network, "Driver"))
                .scope(text(network, "Scope"))
                .subnet(text(ipam, "Subnet"))
                .gateway(text(ipam, "Gateway"))
                .internalNetwork(bool(network, "Internal"))
                .attachable(bool(network, "Attachable"))
                .ingress(bool(network, "Ingress"))
                .enableIpv6(bool(network, "EnableIPv6"))
                .syncedAt(syncedAt)
                .build();
    }

    public InstaBoxDockerVolumeEntity mapVolume(
            String machineId,
            String machineName,
            JsonNode volume,
            Instant syncedAt) {

        return InstaBoxDockerVolumeEntity.builder()
                .machineId(machineId)
                .machineName(machineName)
                .volumeName(text(volume, "Name"))
                .driver(text(volume, "Driver"))
                .scope(text(volume, "Scope"))
                .mountpoint(text(volume, "Mountpoint"))
                .createdAtRaw(text(volume, "CreatedAt"))
                .syncedAt(syncedAt)
                .build();
    }

    private String firstText(JsonNode array) {

        if (!array.isArray() || array.isEmpty()) {

            return null;
        }

        JsonNode value = array.path(0);

        return value.isString()
                ? value.asString()
                : null;
    }

    private String text(JsonNode node, String field) {

        JsonNode value = node.path(field);

        return value.isMissingNode() || value.isNull()
                ? null
                : value.asString();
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