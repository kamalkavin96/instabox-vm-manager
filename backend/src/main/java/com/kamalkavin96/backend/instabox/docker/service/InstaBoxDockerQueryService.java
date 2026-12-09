package com.kamalkavin96.backend.instabox.docker.service;

import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.kamalkavin96.backend.instabox.entity.docker.*;
import com.kamalkavin96.backend.instabox.repository.docker.*;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class InstaBoxDockerQueryService {

    private final InstaBoxDockerContainerRepository containerRepository;

    private final InstaBoxDockerContainerPortRepository portRepository;

    private final InstaBoxDockerContainerMountRepository mountRepository;

    private final InstaBoxDockerContainerNetworkRepository containerNetworkRepository;

    private final InstaBoxDockerContainerImageDescriptionRepository imageDescRepository;

    private final InstaBoxDockerImageRepository imageRepository;

    private final InstaBoxDockerVolumeRepository volumeRepository;

    private final InstaBoxDockerNetworkRepository networkRepository;

    // =========================================================
    // RESPONSE MODELS
    // =========================================================

    public record ContainerDetailDto(

            InstaBoxDockerContainerEntity container,

            List<InstaBoxDockerContainerPortEntity> ports,

            List<InstaBoxDockerContainerMountEntity> mounts,

            List<InstaBoxDockerContainerNetworkEntity> networks,

            InstaBoxDockerContainerImageDescriptionEntity imageDescription

    ) {}

    public record FleetDockerSnapshotDto(

            List<ContainerDetailDto> containers,

            List<InstaBoxDockerImageEntity> images,

            List<InstaBoxDockerVolumeEntity> volumes,

            List<InstaBoxDockerNetworkEntity> networks,

            List<InstaBoxDockerContainerPortEntity> ports

    ) {}

    // =========================================================
    // CONTAINERS
    // =========================================================

    public List<ContainerDetailDto> getContainers(String machineId) {

        if (!hasText(machineId)) {

            return containerRepository.findAll()
                    .stream()
                    .map(InstaBoxDockerContainerEntity::getMachineId)
                    .filter(Objects::nonNull)
                    .distinct()
                    .flatMap(id -> getContainers(id).stream())
                    .toList();
        }

        String id = machineId.trim();

        List<InstaBoxDockerContainerEntity> containers =
                containerRepository.findAllByMachineId(id);

        if (containers.isEmpty()) {

            return List.of();
        }

        List<String> containerIds = containers.stream()
                .map(InstaBoxDockerContainerEntity::getContainerId)
                .filter(Objects::nonNull)
                .distinct()
                .toList();

        // Load all associated ports.

        List<InstaBoxDockerContainerPortEntity> ports =
                portRepository.findAllByMachineIdAndContainerIdIn(
                        id,
                        containerIds
                );

        // Load all associated mounts.

        List<InstaBoxDockerContainerMountEntity> mounts =
                mountRepository.findAllByMachineIdAndContainerIdIn(
                        id,
                        containerIds
                );

        // Load all associated networks.

        List<InstaBoxDockerContainerNetworkEntity> networks =
                containerNetworkRepository
                        .findAllByMachineIdAndContainerIdIn(
                                id,
                                containerIds
                        );

        // Load all associated image descriptions.

        List<InstaBoxDockerContainerImageDescriptionEntity> descriptions =
                imageDescRepository
                        .findAllByMachineIdAndContainerIdIn(
                                id,
                                containerIds
                        );

        // Group ports by container ID.

        Map<String, List<InstaBoxDockerContainerPortEntity>>
                portsByContainer = ports.stream()
                        .filter(p -> p.getContainerId() != null)
                        .collect(Collectors.groupingBy(
                                InstaBoxDockerContainerPortEntity
                                        ::getContainerId
                        ));

        // Group mounts by container ID.

        Map<String, List<InstaBoxDockerContainerMountEntity>>
                mountsByContainer = mounts.stream()
                        .filter(m -> m.getContainerId() != null)
                        .collect(Collectors.groupingBy(
                                InstaBoxDockerContainerMountEntity
                                        ::getContainerId
                        ));

        // Group networks by container ID.

        Map<String, List<InstaBoxDockerContainerNetworkEntity>>
                networksByContainer = networks.stream()
                        .filter(n -> n.getContainerId() != null)
                        .collect(Collectors.groupingBy(
                                InstaBoxDockerContainerNetworkEntity
                                        ::getContainerId
                        ));

        // Group image descriptions by container ID.

        Map<String, InstaBoxDockerContainerImageDescriptionEntity>
                descriptionsByContainer = descriptions.stream()
                        .filter(d -> d.getContainerId() != null)
                        .collect(Collectors.toMap(
                                InstaBoxDockerContainerImageDescriptionEntity
                                        ::getContainerId,
                                description -> description,
                                (first, second) -> first
                        ));

        // Build the final container response.

        return containers.stream()
                .map(container -> {

                    String containerId = container.getContainerId();

                    return new ContainerDetailDto(

                            container,

                            portsByContainer.getOrDefault(
                                    containerId,
                                    List.of()
                            ),

                            mountsByContainer.getOrDefault(
                                    containerId,
                                    List.of()
                            ),

                            networksByContainer.getOrDefault(
                                    containerId,
                                    List.of()
                            ),

                            descriptionsByContainer.get(containerId)
                    );
                })
                .toList();
    }

    // =========================================================
    // CONTAINER COUNT
    // =========================================================

    public Integer getContainersCount(String machineId) {

        return hasText(machineId)

                ? containerRepository
                        .findAllByMachineId(machineId.trim())
                        .size()

                : Math.toIntExact(containerRepository.count());
    }

    // =========================================================
    // IMAGES
    // =========================================================

    public List<InstaBoxDockerImageEntity> getImages(String machineId) {

        return hasText(machineId)

                ? imageRepository.findAllByMachineId(machineId.trim())

                : imageRepository.findAll();
    }

    // =========================================================
    // VOLUMES
    // =========================================================

    public List<InstaBoxDockerVolumeEntity> getVolumes(String machineId) {

        return hasText(machineId)

                ? volumeRepository.findAllByMachineId(machineId.trim())

                : volumeRepository.findAll();
    }

    // =========================================================
    // NETWORKS
    // =========================================================

    public List<InstaBoxDockerNetworkEntity> getNetworks(String machineId) {

        return hasText(machineId)

                ? networkRepository.findAllByMachineId(machineId.trim())

                : networkRepository.findAll();
    }

    // =========================================================
    // PORTS
    // =========================================================

    public List<InstaBoxDockerContainerPortEntity> getPorts(String machineId) {

        return hasText(machineId)

                ? portRepository.findAllByMachineId(machineId.trim())

                : portRepository.findAll();
    }

    // =========================================================
    // COMPLETE DOCKER INVENTORY
    // =========================================================

    public FleetDockerSnapshotDto getFleetSnapshot(String machineId) {

        return new FleetDockerSnapshotDto(

                getContainers(machineId),

                getImages(machineId),

                getVolumes(machineId),

                getNetworks(machineId),

                getPorts(machineId)
        );
    }

    // =========================================================
    // VALIDATION
    // =========================================================

    private static boolean hasText(String value) {

        return value != null && !value.isBlank();
    }
}