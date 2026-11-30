package com.kamalkavin96.backend.service.docker;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kamalkavin96.backend.entity.docker.InstaBoxDockerContainerEntity;
import com.kamalkavin96.backend.entity.docker.InstaBoxDockerContainerImageDescriptionEntity;
import com.kamalkavin96.backend.entity.docker.InstaBoxDockerContainerMountEntity;
import com.kamalkavin96.backend.entity.docker.InstaBoxDockerContainerNetworkEntity;
import com.kamalkavin96.backend.entity.docker.InstaBoxDockerContainerPortEntity;
import com.kamalkavin96.backend.entity.docker.InstaBoxDockerImageEntity;
import com.kamalkavin96.backend.entity.docker.InstaBoxDockerNetworkEntity;
import com.kamalkavin96.backend.entity.docker.InstaBoxDockerVolumeEntity;
import com.kamalkavin96.backend.repository.docker.InstaBoxDockerContainerImageDescriptionRepository;
import com.kamalkavin96.backend.repository.docker.InstaBoxDockerContainerMountRepository;
import com.kamalkavin96.backend.repository.docker.InstaBoxDockerContainerNetworkRepository;
import com.kamalkavin96.backend.repository.docker.InstaBoxDockerContainerPortRepository;
import com.kamalkavin96.backend.repository.docker.InstaBoxDockerContainerRepository;
import com.kamalkavin96.backend.repository.docker.InstaBoxDockerImageRepository;
import com.kamalkavin96.backend.repository.docker.InstaBoxDockerNetworkRepository;
import com.kamalkavin96.backend.repository.docker.InstaBoxDockerVolumeRepository;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.Map.Entry;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
@RequiredArgsConstructor
public class InstaBoxDockerSyncService {

    private final ObjectMapper objectMapper;
    private final InstaBoxDockerContainerRepository containerRepository;
    private final InstaBoxDockerContainerPortRepository containerPortRepository;
    private final InstaBoxDockerContainerMountRepository containerMountRepository;
    private final InstaBoxDockerContainerNetworkRepository containerNetworkRepository;
    private final InstaBoxDockerContainerImageDescriptionRepository containerImageDescRepository;
    private final InstaBoxDockerImageRepository imageRepository;
    private final InstaBoxDockerVolumeRepository volumeRepository;
    private final InstaBoxDockerNetworkRepository networkRepository;

    public record DockerMachinePayloads(
            String containersJson,
            String imagesJson,
            String networksJson,
            String volumesJson) {
    }

    @Transactional
    public void syncMachineDocker(
            String machineId, String machineName, DockerMachinePayloads payloads) {
        Instant syncedAt = Instant.now();

        if (payloads.containersJson() != null && !payloads.containersJson().isBlank()) {
            syncContainers(machineId, machineName, payloads.containersJson(), syncedAt);
        }
        if (payloads.imagesJson() != null && !payloads.imagesJson().isBlank()) {
            syncImages(machineId, machineName, payloads.imagesJson(), syncedAt);
        }
        if (payloads.networksJson() != null && !payloads.networksJson().isBlank()) {
            syncNetworks(machineId, machineName, payloads.networksJson(), syncedAt);
        }
        if (payloads.volumesJson() != null && !payloads.volumesJson().isBlank()) {
            syncVolumes(machineId, machineName, payloads.volumesJson(), syncedAt);
        }
    }

    private void syncContainers(
            String machineId, String machineName, String containersJson, Instant syncedAt) {
        try {
            JsonNode root = objectMapper.readTree(containersJson);
            if (!root.isArray()) {
                log.warn("Expected array for containers JSON on machine {}", machineId);
                return;
            }

            Set<String> seenContainerIds = new HashSet<>();
            List<InstaBoxDockerContainerEntity> containerEntities = new ArrayList<>();
            List<InstaBoxDockerContainerPortEntity> portEntities = new ArrayList<>();
            List<InstaBoxDockerContainerMountEntity> mountEntities = new ArrayList<>();
            List<InstaBoxDockerContainerNetworkEntity> networkEntities = new ArrayList<>();
            List<InstaBoxDockerContainerImageDescriptionEntity> imageDescEntities = new ArrayList<>();

            for (JsonNode node : root) {
                String containerId = textOrNull(node, "Id");
                if (containerId == null || containerId.isBlank()) {
                    continue;
                }
                seenContainerIds.add(containerId);

                String containerName = extractContainerName(node.path("Names"));
                JsonNode healthNode = node.path("Health");
                String healthStatus = textOrNull(healthNode, "Status");
                Integer failingStreak = healthNode.path("FailingStreak").isNumber()
                        ? healthNode.path("FailingStreak").asInt()
                        : null;

                InstaBoxDockerContainerEntity entity = containerRepository
                        .findByMachineIdAndContainerId(machineId, containerId)
                        .orElseGet(InstaBoxDockerContainerEntity::new);

                entity.setMachineId(machineId);
                entity.setMachineName(machineName);
                entity.setContainerId(containerId);
                entity.setContainerName(containerName);
                entity.setImage(textOrNull(node, "Image"));
                entity.setImageId(textOrNull(node, "ImageID"));
                entity.setCommand(textOrNull(node, "Command"));
                entity.setCreatedEpochSeconds(
                        node.path("Created").isNumber() ? node.path("Created").asLong() : null);
                entity.setState(textOrNull(node, "State"));
                entity.setStatus(textOrNull(node, "Status"));
                entity.setNetworkMode(textOrNull(node.path("HostConfig"), "NetworkMode"));
                entity.setHealthStatus(healthStatus);
                entity.setHealthFailingStreak(failingStreak);
                entity.setSyncedAt(syncedAt);
                containerEntities.add(entity);

                // Reset child rows for this container so stale mappings are removed
                containerPortRepository.deleteAllByMachineIdAndContainerId(machineId, containerId);
                containerMountRepository.deleteAllByMachineIdAndContainerId(machineId, containerId);
                containerNetworkRepository.deleteAllByMachineIdAndContainerId(machineId, containerId);
                containerImageDescRepository.deleteAllByMachineIdAndContainerId(
                        machineId, containerId);

                // 1. Ports
                JsonNode portsNode = node.path("Ports");
                if (portsNode.isArray()) {
                    for (JsonNode p : portsNode) {
                        portEntities.add(
                                InstaBoxDockerContainerPortEntity.builder()
                                        .machineId(machineId)
                                        .containerId(containerId)
                                        .ipAddress(textOrNull(p, "IP"))
                                        .privatePort(
                                                p.path("PrivatePort").isNumber()
                                                        ? p.path("PrivatePort").asInt()
                                                        : null)
                                        .publicPort(
                                                p.path("PublicPort").isNumber()
                                                        ? p.path("PublicPort").asInt()
                                                        : null)
                                        .portType(textOrNull(p, "Type"))
                                        .syncedAt(syncedAt)
                                        .build());
                    }
                }

                // 2. Mounts / Volumes
                JsonNode mountsNode = node.path("Mounts");
                if (mountsNode.isArray()) {
                    for (JsonNode m : mountsNode) {
                        mountEntities.add(
                                InstaBoxDockerContainerMountEntity.builder()
                                        .machineId(machineId)
                                        .containerId(containerId)
                                        .mountType(textOrNull(m, "Type"))
                                        .volumeName(textOrNull(m, "Name"))
                                        .sourcePath(textOrNull(m, "Source"))
                                        .destinationPath(textOrNull(m, "Destination"))
                                        .driver(textOrNull(m, "Driver"))
                                        .mountMode(textOrNull(m, "Mode"))
                                        .readWrite(
                                                m.path("RW").isBoolean()
                                                        ? m.path("RW").asBoolean()
                                                        : null)
                                        .propagation(textOrNull(m, "Propagation"))
                                        .syncedAt(syncedAt)
                                        .build());
                    }
                }

                // 3. Container Networks (NetworkSettings.Networks map)
                JsonNode networksMap = node.path("NetworkSettings").path("Networks");
                if (networksMap.isObject()) {
                    Iterator<Entry<String, JsonNode>> fields = networksMap.fields();
                    while (fields.hasNext()) {
                        Map.Entry<String, JsonNode> entry = fields.next();
                        String netName = entry.getKey();
                        JsonNode netCfg = entry.getValue();
                        networkEntities.add(
                                InstaBoxDockerContainerNetworkEntity.builder()
                                        .machineId(machineId)
                                        .containerId(containerId)
                                        .networkName(netName)
                                        .networkId(textOrNull(netCfg, "NetworkID"))
                                        .endpointId(textOrNull(netCfg, "EndpointID"))
                                        .gateway(textOrNull(netCfg, "Gateway"))
                                        .ipAddress(textOrNull(netCfg, "IPAddress"))
                                        .ipPrefixLen(
                                                netCfg.path("IPPrefixLen").isNumber()
                                                        ? netCfg.path("IPPrefixLen").asInt()
                                                        : null)
                                        .macAddress(textOrNull(netCfg, "MacAddress"))
                                        .ipv6Gateway(textOrNull(netCfg, "IPv6Gateway"))
                                        .globalIpv6Address(textOrNull(netCfg, "GlobalIPv6Address"))
                                        .globalIpv6PrefixLen(
                                                netCfg.path("GlobalIPv6PrefixLen").isNumber()
                                                        ? netCfg.path("GlobalIPv6PrefixLen").asInt()
                                                        : null)
                                        .gwPriority(
                                                netCfg.path("GwPriority").isNumber()
                                                        ? netCfg.path("GwPriority").asInt()
                                                        : null)
                                        .syncedAt(syncedAt)
                                        .build());
                    }
                }

                // 4. ImageManifestDescriptor
                JsonNode desc = node.path("ImageManifestDescriptor");
                if (desc.isObject() && !desc.isEmpty()) {
                    JsonNode platform = desc.path("platform");
                    JsonNode ann = desc.path("annotations");
                    imageDescEntities.add(
                            InstaBoxDockerContainerImageDescriptionEntity.builder()
                                    .machineId(machineId)
                                    .containerId(containerId)
                                    .imageId(textOrNull(node, "ImageID"))
                                    .mediaType(textOrNull(desc, "mediaType"))
                                    .digest(textOrNull(desc, "digest"))
                                    .sizeBytes(
                                            desc.path("size").isNumber()
                                                    ? desc.path("size").asLong()
                                                    : null)
                                    .architecture(textOrNull(platform, "architecture"))
                                    .os(textOrNull(platform, "os"))
                                    .bashbrewArch(
                                            textOrNull(ann, "com.docker.official-images.bashbrew.arch"))
                                    .baseDigest(
                                            textOrNull(ann, "org.opencontainers.image.base.digest"))
                                    .baseName(textOrNull(ann, "org.opencontainers.image.base.name"))
                                    .ociCreated(textOrNull(ann, "org.opencontainers.image.created"))
                                    .ociRevision(
                                            textOrNull(ann, "org.opencontainers.image.revision"))
                                    .ociSource(textOrNull(ann, "org.opencontainers.image.source"))
                                    .ociUrl(textOrNull(ann, "org.opencontainers.image.url"))
                                    .ociVersion(textOrNull(ann, "org.opencontainers.image.version"))
                                    .syncedAt(syncedAt)
                                    .build());
                }
            }

            // Prune containers no longer present on this VM
            List<InstaBoxDockerContainerEntity> existingContainers = containerRepository.findAllByMachineId(machineId);
            for (InstaBoxDockerContainerEntity existing : existingContainers) {
                if (!seenContainerIds.contains(existing.getContainerId())) {
                    String removedId = existing.getContainerId();
                    containerPortRepository.deleteAllByMachineIdAndContainerId(
                            machineId, removedId);
                    containerMountRepository.deleteAllByMachineIdAndContainerId(
                            machineId, removedId);
                    containerNetworkRepository.deleteAllByMachineIdAndContainerId(
                            machineId, removedId);
                    containerImageDescRepository.deleteAllByMachineIdAndContainerId(
                            machineId, removedId);
                    containerRepository.delete(existing);
                }
            }

            containerRepository.saveAll(containerEntities);
            containerPortRepository.saveAll(portEntities);
            containerMountRepository.saveAll(mountEntities);
            containerNetworkRepository.saveAll(networkEntities);
            containerImageDescRepository.saveAll(imageDescEntities);
        } catch (Exception ex) {
            throw new IllegalStateException(
                    "Failed syncing Docker containers for machine " + machineId, ex);
        }
    }

    private void syncImages(
            String machineId, String machineName, String imagesJson, Instant syncedAt) {
        try {
            JsonNode root = objectMapper.readTree(imagesJson);
            if (!root.isArray()) {
                return;
            }
            List<InstaBoxDockerImageEntity> toSave = new ArrayList<>();
            for (JsonNode img : root) {
                String imageId = textOrNull(img, "Id");
                if (imageId == null || imageId.isBlank()) {
                    continue;
                }
                String repoTag = firstArrayElement(img.path("RepoTags"));
                String repository = null;
                String tag = null;
                if (repoTag != null) {
                    int colonIdx = repoTag.lastIndexOf(':');
                    if (colonIdx > 0) {
                        repository = repoTag.substring(0, colonIdx);
                        tag = repoTag.substring(colonIdx + 1);
                    } else {
                        repository = repoTag;
                    }
                }

                InstaBoxDockerImageEntity entity = imageRepository
                        .findByMachineIdAndImageId(machineId, imageId)
                        .orElseGet(InstaBoxDockerImageEntity::new);
                entity.setMachineId(machineId);
                entity.setMachineName(machineName);
                entity.setImageId(imageId);
                entity.setRepository(repository);
                entity.setTag(tag);
                entity.setRepoDigest(firstArrayElement(img.path("RepoDigests")));
                entity.setArchitecture(textOrNull(img, "Architecture"));
                entity.setOs(textOrNull(img, "Os"));
                entity.setSizeBytes(img.path("Size").isNumber() ? img.path("Size").asLong() : null);
                entity.setVirtualSizeBytes(
                        img.path("VirtualSize").isNumber()
                                ? img.path("VirtualSize").asLong()
                                : null);
                entity.setCreatedEpochSeconds(
                        img.path("Created").isNumber() ? img.path("Created").asLong() : null);
                entity.setSyncedAt(syncedAt);
                toSave.add(entity);
            }
            imageRepository.saveAll(toSave);
        } catch (Exception ex) {
            throw new IllegalStateException(
                    "Failed syncing Docker images for machine " + machineId, ex);
        }
    }

    private void syncNetworks(
            String machineId, String machineName, String networksJson, Instant syncedAt) {
        try {
            JsonNode root = objectMapper.readTree(networksJson);
            if (!root.isArray()) {
                return;
            }
            List<InstaBoxDockerNetworkEntity> toSave = new ArrayList<>();
            for (JsonNode net : root) {
                String networkId = textOrNull(net, "Id");
                if (networkId == null || networkId.isBlank()) {
                    continue;
                }
                JsonNode firstIpam = net.path("IPAM").path("Config").path(0);

                InstaBoxDockerNetworkEntity entity = networkRepository
                        .findByMachineIdAndNetworkId(machineId, networkId)
                        .orElseGet(InstaBoxDockerNetworkEntity::new);
                entity.setMachineId(machineId);
                entity.setMachineName(machineName);
                entity.setNetworkId(networkId);
                entity.setNetworkName(textOrNull(net, "Name"));
                entity.setDriver(textOrNull(net, "Driver"));
                entity.setScope(textOrNull(net, "Scope"));
                entity.setSubnet(textOrNull(firstIpam, "Subnet"));
                entity.setGateway(textOrNull(firstIpam, "Gateway"));
                entity.setInternalNetwork(
                        net.path("Internal").isBoolean() ? net.path("Internal").asBoolean() : null);
                entity.setAttachable(
                        net.path("Attachable").isBoolean()
                                ? net.path("Attachable").asBoolean()
                                : null);
                entity.setIngress(
                        net.path("Ingress").isBoolean() ? net.path("Ingress").asBoolean() : null);
                entity.setEnableIpv6(
                        net.path("EnableIPv6").isBoolean()
                                ? net.path("EnableIPv6").asBoolean()
                                : null);
                entity.setSyncedAt(syncedAt);
                toSave.add(entity);
            }
            networkRepository.saveAll(toSave);
        } catch (Exception ex) {
            throw new IllegalStateException(
                    "Failed syncing Docker networks for machine " + machineId, ex);
        }
    }

    private void syncVolumes(
            String machineId, String machineName, String volumesJson, Instant syncedAt) {
        try {
            JsonNode root = objectMapper.readTree(volumesJson);
            JsonNode volumesArray = root.isObject() && root.has("Volumes") ? root.path("Volumes") : root;
            if (!volumesArray.isArray()) {
                return;
            }
            List<InstaBoxDockerVolumeEntity> toSave = new ArrayList<>();
            for (JsonNode vol : volumesArray) {
                String volName = textOrNull(vol, "Name");
                if (volName == null || volName.isBlank()) {
                    continue;
                }

                InstaBoxDockerVolumeEntity entity = volumeRepository
                        .findByMachineIdAndVolumeName(machineId, volName)
                        .orElseGet(InstaBoxDockerVolumeEntity::new);
                entity.setMachineId(machineId);
                entity.setMachineName(machineName);
                entity.setVolumeName(volName);
                entity.setDriver(textOrNull(vol, "Driver"));
                entity.setScope(textOrNull(vol, "Scope"));
                entity.setMountpoint(textOrNull(vol, "Mountpoint"));
                entity.setCreatedAtRaw(textOrNull(vol, "CreatedAt"));
                entity.setSyncedAt(syncedAt);
                toSave.add(entity);
            }
            volumeRepository.saveAll(toSave);
        } catch (Exception ex) {
            throw new IllegalStateException(
                    "Failed syncing Docker volumes for machine " + machineId, ex);
        }
    }

    private static String extractContainerName(JsonNode namesNode) {
        if (!namesNode.isArray() || namesNode.isEmpty()) {
            return null;
        }
        String raw = namesNode.get(0).asText("");
        if (raw.startsWith("/")) {
            return raw.substring(1);
        }
        return raw.isBlank() ? null : raw;
    }

    private static String firstArrayElement(JsonNode arrayNode) {
        if (!arrayNode.isArray() || arrayNode.isEmpty()) {
            return null;
        }
        String val = arrayNode.get(0).asText("");
        return val.isBlank() ? null : val;
    }

    private static String textOrNull(JsonNode node, String field) {
        if (node == null || node.isMissingNode() || node.isNull()) {
            return null;
        }
        JsonNode target = node.get(field);
        if (target == null || target.isNull() || target.isMissingNode()) {
            return null;
        }
        String val = target.asText();
        return val == null || val.isBlank() ? null : val;
    }
}