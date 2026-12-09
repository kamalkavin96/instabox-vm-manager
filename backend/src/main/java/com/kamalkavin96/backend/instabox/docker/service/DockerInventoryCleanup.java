package com.kamalkavin96.backend.instabox.docker.service;

import com.kamalkavin96.backend.instabox.repository.docker.*;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class DockerInventoryCleanup {

    private final InstaBoxDockerContainerMountRepository mountRepository;

    private final InstaBoxDockerContainerNetworkRepository containerNetworkRepository;

    private final InstaBoxDockerContainerPortRepository portRepository;

    private final InstaBoxDockerContainerImageDescriptionRepository imageDescriptionRepository;

    private final InstaBoxDockerContainerRepository containerRepository;

    private final InstaBoxDockerImageRepository imageRepository;

    private final InstaBoxDockerNetworkRepository networkRepository;

    private final InstaBoxDockerVolumeRepository volumeRepository;

    @Transactional
    public void delete(String machineId) {

        mountRepository.deleteAllByMachineId(machineId);

        containerNetworkRepository.deleteAllByMachineId(machineId);

        portRepository.deleteAllByMachineId(machineId);

        imageDescriptionRepository.deleteAllByMachineId(machineId);

        containerRepository.deleteAllByMachineId(machineId);

        imageRepository.deleteAllByMachineId(machineId);

        networkRepository.deleteAllByMachineId(machineId);

        volumeRepository.deleteAllByMachineId(machineId);
    }
}