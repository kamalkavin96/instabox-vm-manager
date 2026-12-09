package com.kamalkavin96.backend.instabox.docker.service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.BiConsumer;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.kamalkavin96.backend.instabox.entity.docker.InstaBoxDockerImageEntity;
import com.kamalkavin96.backend.instabox.entity.docker.InstaBoxDockerNetworkEntity;
import com.kamalkavin96.backend.instabox.entity.docker.InstaBoxDockerVolumeEntity;

import com.kamalkavin96.backend.instabox.repository.docker.InstaBoxDockerImageRepository;
import com.kamalkavin96.backend.instabox.repository.docker.InstaBoxDockerNetworkRepository;
import com.kamalkavin96.backend.instabox.repository.docker.InstaBoxDockerVolumeRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import tools.jackson.databind.JsonNode;

@Service
@Slf4j
@RequiredArgsConstructor
public class InstaBoxDockerResourcePersistenceService {

    private final InstaBoxDockerImageRepository imageRepository;
    private final InstaBoxDockerNetworkRepository networkRepository;
    private final InstaBoxDockerVolumeRepository volumeRepository;

    private final InstaBoxDockerResourceMapper mapper;

    // =========================================================
    // IMAGE SYNCHRONIZATION
    // =========================================================

    @Transactional
    public void syncImages(
            String machineId,
            String machineName,
            JsonNode images) {

        Instant syncedAt = Instant.now();

        syncResources(
                machineId,
                "Images",
                images,
                imageRepository.findAllByMachineId(machineId),
                imageRepository,
                InstaBoxDockerImageEntity::getImageId,
                InstaBoxDockerImageEntity::getId,
                InstaBoxDockerImageEntity::setId,
                node -> mapper.mapImage(
                        machineId,
                        machineName,
                        node,
                        syncedAt));
    }

    // =========================================================
    // NETWORK SYNCHRONIZATION
    // =========================================================

    @Transactional
    public void syncNetworks(
            String machineId,
            String machineName,
            JsonNode networks) {

        Instant syncedAt = Instant.now();

        syncResources(
                machineId,
                "Networks",
                networks,
                networkRepository.findAllByMachineId(machineId),
                networkRepository,
                InstaBoxDockerNetworkEntity::getNetworkId,
                InstaBoxDockerNetworkEntity::getId,
                InstaBoxDockerNetworkEntity::setId,
                node -> mapper.mapNetwork(
                        machineId,
                        machineName,
                        node,
                        syncedAt));
    }

    // =========================================================
    // VOLUME SYNCHRONIZATION
    // =========================================================

    @Transactional
    public void syncVolumes(
            String machineId,
            String machineName,
            JsonNode volumes) {

        Instant syncedAt = Instant.now();

        syncResources(
                machineId,
                "Volumes",
                volumes,
                volumeRepository.findAllByMachineId(machineId),
                volumeRepository,
                InstaBoxDockerVolumeEntity::getVolumeName,
                InstaBoxDockerVolumeEntity::getId,
                InstaBoxDockerVolumeEntity::setId,
                node -> mapper.mapVolume(
                        machineId,
                        machineName,
                        node,
                        syncedAt));
    }

    // =========================================================
    // GENERIC RESOURCE SYNCHRONIZATION
    // =========================================================

    private <T> void syncResources(
            String machineId,
            String resourceType,
            JsonNode resources,
            List<T> existingResources,
            JpaRepository<T, Long> repository,
            Function<T, String> resourceIdGetter,
            Function<T, Long> primaryKeyGetter,
            BiConsumer<T, Long> primaryKeySetter,
            Function<JsonNode, T> entityMapper) {

        if (machineId == null || machineId.isBlank()) {
            throw new IllegalArgumentException("Machine ID is required");
        }

        if (resources == null || !resources.isArray()) {
            throw new IllegalArgumentException(
                    resourceType + " response must be a JSON array");
        }

        Map<String, T> existingMap = existingResources.stream()
                .collect(Collectors.toMap(
                        resourceIdGetter,
                        Function.identity()));

        Set<String> currentResourceIds = new HashSet<>();

        List<T> entitiesToSave = new ArrayList<>();

        int inserted = 0;
        int updated = 0;

        for (JsonNode resource : resources) {

            T entity = entityMapper.apply(resource);

            String resourceId = resourceIdGetter.apply(entity);

            if (resourceId == null || resourceId.isBlank()) {

                throw new IllegalArgumentException(
                        "Missing resource ID in " + resourceType);
            }

            if (!currentResourceIds.add(resourceId)) {

                throw new IllegalArgumentException(
                        "Duplicate resource ID: " + resourceId);
            }

            T existingEntity = existingMap.get(resourceId);

            if (existingEntity != null) {

                primaryKeySetter.accept(
                        entity,
                        primaryKeyGetter.apply(existingEntity));

                updated++;

            } else {

                inserted++;
            }

            entitiesToSave.add(entity);
        }

        // Identify resources removed from Docker.

        List<T> deletedResources = existingResources.stream()
                .filter(entity -> !currentResourceIds.contains(
                        resourceIdGetter.apply(entity)))
                .toList();

        // Delete removed resources.

        if (!deletedResources.isEmpty()) {
            repository.deleteAll(deletedResources);
        }

        // Insert new resources and update existing resources.

        if (!entitiesToSave.isEmpty()) {
            repository.saveAll(entitiesToSave);
        }

        log.debug(
                """
                        Docker resource synchronization:
                        Machine  : {}
                        Resource : {}
                        Total    : {}
                        Inserted : {}
                        Updated  : {}
                        Deleted  : {}
                        """,
                machineId,
                resourceType,
                entitiesToSave.size(),
                inserted,
                updated,
                deletedResources.size());
    }
}