package com.kamalkavin96.backend.instabox.docker.service;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.instabox.docker.client.DockerUnixSocketClient;
import com.kamalkavin96.backend.instabox.docker.enums.DockerApiEndpoint;
import com.kamalkavin96.backend.instabox.docker.enums.DockerContainerAction;

import lombok.RequiredArgsConstructor;

import tools.jackson.databind.JsonNode;

@Service
@RequiredArgsConstructor
public class DockerService {

    private final DockerUnixSocketClient dockerClient;

    // ###################################################
    // System Information
    // ###################################################

    public JsonNode getInfo(String machineId) {

        return dockerClient.get(
                machineId,
                DockerApiEndpoint.INFO.getPath());
    }

    public JsonNode getVersion(String machineId) {

        return dockerClient.get(
                machineId,
                DockerApiEndpoint.VERSION.getPath());
    }

    public JsonNode getDiskUsage(String machineId) {

        return dockerClient.get(
                machineId,
                DockerApiEndpoint.DISK_USAGE.getPath());
    }

    // ###################################################
    // Containers
    // ###################################################

    public JsonNode getContainers(String machineId) {

        return dockerClient.get(
                machineId,
                DockerApiEndpoint.CONTAINERS.getPath());
    }

    public JsonNode inspectContainer(
            String machineId,
            String containerId) {

        validateContainerId(containerId);

        return dockerClient.get(
                machineId,
                "/containers/" + containerId + "/json");
    }

    public JsonNode getContainerStats(
            String machineId,
            String containerId) {

        validateContainerId(containerId);

        return dockerClient.get(
                machineId,
                "/containers/" + containerId
                        + "/stats?stream=false");
    }

    public JsonNode getContainerProcesses(
            String machineId,
            String containerId) {

        validateContainerId(containerId);

        return dockerClient.get(
                machineId,
                "/containers/" + containerId + "/top");
    }

    // ###################################################
    // Container Lifecycle
    // ###################################################

    public void executeContainerAction(
            String machineId,
            String containerId,
            DockerContainerAction action) {

        validateContainerId(containerId);

        dockerClient.post(
                machineId,
                "/containers/"
                        + containerId
                        + "/"
                        + action.getPath());
    }

    public void deleteContainer(
            String machineId,
            String containerId,
            boolean force) {

        validateContainerId(containerId);

        dockerClient.delete(
                machineId,
                "/containers/"
                        + containerId
                        + "?force="
                        + force);
    }

    // ###################################################
    // Images
    // ###################################################

    public JsonNode getImages(String machineId) {

        return dockerClient.get(
                machineId,
                DockerApiEndpoint.IMAGES.getPath());
    }

    // ###################################################
    // Networks
    // ###################################################

    public JsonNode getNetworks(String machineId) {

        return dockerClient.get(
                machineId,
                DockerApiEndpoint.NETWORKS.getPath());
    }

    // ###################################################
    // Volumes
    // ###################################################

    public JsonNode getVolumes(String machineId) {

        return dockerClient.get(
                machineId,
                DockerApiEndpoint.VOLUMES.getPath());
    }

    // ###################################################
    // Validation
    // ###################################################

    private void validateContainerId(String containerId) {

        if (containerId == null
                || !containerId.matches(
                        "[a-zA-Z0-9][a-zA-Z0-9_.-]{0,254}")) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid Docker container identifier");
        }
    }
}