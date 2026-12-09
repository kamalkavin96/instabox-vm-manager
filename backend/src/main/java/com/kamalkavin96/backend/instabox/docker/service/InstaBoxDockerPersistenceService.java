package com.kamalkavin96.backend.instabox.docker.service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.kamalkavin96.backend.instabox.entity.docker.*;
import com.kamalkavin96.backend.instabox.repository.docker.*;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import tools.jackson.databind.JsonNode;

@Service
@Slf4j
@RequiredArgsConstructor
public class InstaBoxDockerPersistenceService {

    private final InstaBoxDockerContainerRepository containerRepository;

    private final InstaBoxDockerContainerImageDescriptionRepository
            imageDescriptionRepository;

    private final InstaBoxDockerContainerMountRepository mountRepository;

    private final InstaBoxDockerContainerNetworkRepository networkRepository;

    private final InstaBoxDockerContainerPortRepository portRepository;

    private final InstaBoxDockerJsonMapper mapper;

    @Transactional
    public void syncMachine(
            String machineId,
            String machineName,
            JsonNode containers) {

        if (machineId == null || machineId.isBlank()) {
            throw new IllegalArgumentException("Machine ID is required");
        }

        if (containers == null || !containers.isArray()) {
            throw new IllegalArgumentException(
                    "Docker response must be a JSON array"
            );
        }

        Instant syncedAt = Instant.now();

        Map<String, InstaBoxDockerContainerEntity> existingContainers =
                containerRepository.findAllByMachineId(machineId)
                        .stream()
                        .collect(Collectors.toMap(
                                InstaBoxDockerContainerEntity::getContainerId,
                                Function.identity()
                        ));

        Map<String, InstaBoxDockerContainerImageDescriptionEntity>
                existingImages =
                imageDescriptionRepository.findAllByMachineId(machineId)
                        .stream()
                        .collect(Collectors.toMap(
                                InstaBoxDockerContainerImageDescriptionEntity
                                        ::getContainerId,
                                Function.identity()
                        ));

        List<InstaBoxDockerContainerEntity> containerEntities =
                new ArrayList<>();

        List<InstaBoxDockerContainerImageDescriptionEntity> imageEntities =
                new ArrayList<>();

        List<InstaBoxDockerContainerMountEntity> mountEntities =
                new ArrayList<>();

        List<InstaBoxDockerContainerNetworkEntity> networkEntities =
                new ArrayList<>();

        List<InstaBoxDockerContainerPortEntity> portEntities =
                new ArrayList<>();

        Set<String> activeContainerIds = new HashSet<>();

        int inserted = 0;
        int updated = 0;

        for (JsonNode container : containers) {

            String containerId = container.path("Id").asString("");

            if (containerId.isBlank()) {
                throw new IllegalArgumentException(
                        "Docker response contains a missing container ID"
                );
            }

            if (!activeContainerIds.add(containerId)) {
                throw new IllegalArgumentException(
                        "Duplicate container ID: " + containerId
                );
            }

            // 1. Container

            InstaBoxDockerContainerEntity containerEntity =
                    mapper.mapContainer(
                            machineId,
                            machineName,
                            container,
                            syncedAt
                    );

            InstaBoxDockerContainerEntity existingContainer =
                    existingContainers.get(containerId);

            if (existingContainer != null) {

                containerEntity.setId(existingContainer.getId());

                updated++;

            } else {

                inserted++;
            }

            containerEntities.add(containerEntity);

            // 2. Image description

            InstaBoxDockerContainerImageDescriptionEntity imageEntity =
                    mapper.mapImageDescription(
                            machineId,
                            container,
                            syncedAt
                    );

            InstaBoxDockerContainerImageDescriptionEntity existingImage =
                    existingImages.get(containerId);

            if (existingImage != null) {
                imageEntity.setId(existingImage.getId());
            }

            imageEntities.add(imageEntity);

            // 3. Mounts

            mountEntities.addAll(
                    mapper.mapMounts(
                            machineId,
                            container,
                            syncedAt
                    )
            );

            // 4. Networks

            networkEntities.addAll(
                    mapper.mapNetworks(
                            machineId,
                            container,
                            syncedAt
                    )
            );

            // 5. Ports

            portEntities.addAll(
                    mapper.mapPorts(
                            machineId,
                            container,
                            syncedAt
                    )
            );
        }

        // Identify deleted containers.

        List<String> deletedContainerIds =
                existingContainers.keySet()
                        .stream()
                        .filter(id -> !activeContainerIds.contains(id))
                        .toList();

        // Remove previous child snapshots.

        mountRepository.deleteAllByMachineId(machineId);
        networkRepository.deleteAllByMachineId(machineId);
        portRepository.deleteAllByMachineId(machineId);

        // Remove containers that no longer exist.

        if (!deletedContainerIds.isEmpty()) {

            imageDescriptionRepository.deleteByContainerIds(
                    machineId,
                    deletedContainerIds
            );

            containerRepository.deleteAllByMachineIdAndContainerIdIn(
                    machineId,
                    deletedContainerIds
            );
        }

        // Insert or update container information.

        containerRepository.saveAll(containerEntities);

        imageDescriptionRepository.saveAll(imageEntities);

        // Insert latest child snapshots.

        mountRepository.saveAll(mountEntities);

        networkRepository.saveAll(networkEntities);

        portRepository.saveAll(portEntities);

        log.debug(
                """
                Docker synchronization completed:
                Machine ID   : {}
                Machine Name : {}
                Containers   : {}
                Inserted     : {}
                Updated      : {}
                Deleted      : {}
                Images       : {}
                Mounts       : {}
                Networks     : {}
                Ports        : {}
                """,
                machineId,
                machineName,
                containerEntities.size(),
                inserted,
                updated,
                deletedContainerIds.size(),
                imageEntities.size(),
                mountEntities.size(),
                networkEntities.size(),
                portEntities.size()
        );
    }
}