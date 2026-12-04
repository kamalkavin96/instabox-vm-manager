package com.kamalkavin96.backend.service.docker;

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
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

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

    public record ContainerDetailDto(
            InstaBoxDockerContainerEntity container,
            List<InstaBoxDockerContainerPortEntity> ports,
            List<InstaBoxDockerContainerMountEntity> mounts,
            List<InstaBoxDockerContainerNetworkEntity> networks,
            InstaBoxDockerContainerImageDescriptionEntity imageDescription) {}

    public record FleetDockerSnapshotDto(
            List<ContainerDetailDto> containers,
            List<InstaBoxDockerImageEntity> images,
            List<InstaBoxDockerVolumeEntity> volumes,
            List<InstaBoxDockerNetworkEntity> networks,
            List<InstaBoxDockerContainerPortEntity> ports) {}

    public List<ContainerDetailDto> getContainers(String machineId) {
        List<InstaBoxDockerContainerEntity> baseContainers =
                hasText(machineId)
                        ? containerRepository.findAllByMachineId(machineId.trim())
                        : containerRepository.findAll();

        if (baseContainers.isEmpty()) {
            return List.of();
        }

        List<String> containerIds =
                baseContainers.stream()
                        .map(InstaBoxDockerContainerEntity::getContainerId)
                        .filter(Objects::nonNull)
                        .distinct()
                        .toList();

        List<InstaBoxDockerContainerPortEntity> allPorts =
                hasText(machineId)
                        ? portRepository.findAllByMachineIdAndContainerIdIn(
                                machineId.trim(), containerIds)
                        : portRepository.findAll();

        List<InstaBoxDockerContainerMountEntity> allMounts =
                hasText(machineId)
                        ? mountRepository.findAllByMachineIdAndContainerIdIn(
                                machineId.trim(), containerIds)
                        : mountRepository.findAll();

        List<InstaBoxDockerContainerNetworkEntity> allContainerNetworks =
                hasText(machineId)
                        ? containerNetworkRepository.findAllByMachineIdAndContainerIdIn(
                                machineId.trim(), containerIds)
                        : containerNetworkRepository.findAll();

        List<InstaBoxDockerContainerImageDescriptionEntity> allImageDescs =
                hasText(machineId)
                        ? imageDescRepository.findAllByMachineIdAndContainerIdIn(
                                machineId.trim(), containerIds)
                        : imageDescRepository.findAll();

        Map<String, List<InstaBoxDockerContainerPortEntity>> portsByContainer =
                allPorts.stream()
                        .filter(p -> p.getContainerId() != null)
                        .collect(Collectors.groupingBy(InstaBoxDockerContainerPortEntity::getContainerId));

        Map<String, List<InstaBoxDockerContainerMountEntity>> mountsByContainer =
                allMounts.stream()
                        .filter(m -> m.getContainerId() != null)
                        .collect(Collectors.groupingBy(InstaBoxDockerContainerMountEntity::getContainerId));

        Map<String, List<InstaBoxDockerContainerNetworkEntity>> netsByContainer =
                allContainerNetworks.stream()
                        .filter(n -> n.getContainerId() != null)
                        .collect(Collectors.groupingBy(InstaBoxDockerContainerNetworkEntity::getContainerId));

        Map<String, InstaBoxDockerContainerImageDescriptionEntity> descByContainer =
                allImageDescs.stream()
                        .filter(d -> d.getContainerId() != null)
                        .collect(
                                Collectors.toMap(
                                        InstaBoxDockerContainerImageDescriptionEntity::getContainerId,
                                        d -> d,
                                        (first, second) -> first));

        return baseContainers.stream()
                .map(
                        c ->
                                new ContainerDetailDto(
                                        c,
                                        portsByContainer.getOrDefault(
                                                c.getContainerId(), Collections.emptyList()),
                                        mountsByContainer.getOrDefault(
                                                c.getContainerId(), Collections.emptyList()),
                                        netsByContainer.getOrDefault(
                                                c.getContainerId(), Collections.emptyList()),
                                        descByContainer.get(c.getContainerId())))
                .toList();
    }


    public Integer getContainersCount(String machineId) {
        List<InstaBoxDockerContainerEntity> baseContainers =
                hasText(machineId)
                        ? containerRepository.findAllByMachineId(machineId.trim())
                        : containerRepository.findAll();

        if (baseContainers.isEmpty()) {
            return 0;
        }

        List<String> containerIds =
                baseContainers.stream()
                        .map(InstaBoxDockerContainerEntity::getContainerId)
                        .filter(Objects::nonNull)
                        .distinct()
                        .toList();

       return containerIds.size();
    }







    public List<InstaBoxDockerImageEntity> getImages(String machineId) {
        return hasText(machineId)
                ? imageRepository.findAllByMachineId(machineId.trim())
                : imageRepository.findAll();
    }

    public List<InstaBoxDockerVolumeEntity> getVolumes(String machineId) {
        return hasText(machineId)
                ? volumeRepository.findAllByMachineId(machineId.trim())
                : volumeRepository.findAll();
    }

    public List<InstaBoxDockerNetworkEntity> getNetworks(String machineId) {
        return hasText(machineId)
                ? networkRepository.findAllByMachineId(machineId.trim())
                : networkRepository.findAll();
    }

    public List<InstaBoxDockerContainerPortEntity> getPorts(String machineId) {
        return hasText(machineId)
                ? portRepository.findAllByMachineId(machineId.trim())
                : portRepository.findAll();
    }

    public FleetDockerSnapshotDto getFleetSnapshot(String machineId) {
        return new FleetDockerSnapshotDto(
                getContainers(machineId),
                getImages(machineId),
                getVolumes(machineId),
                getNetworks(machineId),
                getPorts(machineId));
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }
}