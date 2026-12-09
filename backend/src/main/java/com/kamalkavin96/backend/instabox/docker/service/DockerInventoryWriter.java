package com.kamalkavin96.backend.instabox.docker.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.kamalkavin96.backend.instabox.repository.InstaboxMachineRepository;

import lombok.RequiredArgsConstructor;

import tools.jackson.databind.JsonNode;

@Service
@RequiredArgsConstructor
public class DockerInventoryWriter {

    private final InstaboxMachineRepository machines;

    private final InstaBoxDockerPersistenceService containers;

    private final InstaBoxDockerResourcePersistenceService resources;

    @Transactional
    public void save(
            String id,
            JsonNode containersJson,
            JsonNode imagesJson,
            JsonNode networksJson,
            JsonNode volumesJson) {

        var machine = machines.findByMachineId(id)
                .orElseThrow();

        String machineName = machine.getName();

        containers.syncMachine(
                id,
                machineName,
                containersJson);

        resources.syncImages(
                id,
                machineName,
                imagesJson);

        resources.syncNetworks(
                id,
                machineName,
                networksJson);

        resources.syncVolumes(
                id,
                machineName,
                volumesJson);
    }
}