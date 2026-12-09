package com.kamalkavin96.backend.instabox.docker.controller;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import com.kamalkavin96.backend.instabox.repository.InstaboxMachineRepository;
import com.kamalkavin96.backend.instabox.docker.service.*;
import com.kamalkavin96.backend.instabox.docker.client.DockerUnixSocketClient;

import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/instabox/machines/{machineId}/docker")
public class DockerController {

    private final InstaboxMachineRepository machines;
    private final InstaBoxDockerQueryService query;
    private final DockerSyncService sync;
    private final DockerUnixSocketClient client;

    @GetMapping
    public Object inventory(@PathVariable String machineId) {

        require(machineId);

        return query.getFleetSnapshot(machineId);
    }

    @GetMapping("/containers")
    public Object containers(@PathVariable String machineId) {

        require(machineId);

        return query.getContainers(machineId);
    }

    @GetMapping("/images")
    public Object images(@PathVariable String machineId) {

        require(machineId);

        return query.getImages(machineId);
    }

    @GetMapping("/networks")
    public Object networks(@PathVariable String machineId) {

        require(machineId);

        return query.getNetworks(machineId);
    }

    @GetMapping("/volumes")
    public Object volumes(@PathVariable String machineId) {

        require(machineId);

        return query.getVolumes(machineId);
    }

    @GetMapping("/ports")
    public Object ports(@PathVariable String machineId) {

        require(machineId);

        return query.getPorts(machineId);
    }

    @GetMapping("/status")
    public Object status(@PathVariable String machineId) {

        require(machineId);

        return sync.status(machineId);
    }

    @PostMapping("/sync")
    public Object refresh(@PathVariable String machineId) {

        require(machineId);

        return sync.sync(machineId);
    }

    @PostMapping("/containers/{containerId}/actions/{action}")
    public Object action(
            @PathVariable String machineId,
            @PathVariable String containerId,
            @PathVariable String action)
            throws java.io.IOException {

        require(machineId);

        String operation =
                action.toLowerCase(java.util.Locale.ROOT);

        if (!containerId.matches(
                "[a-zA-Z0-9][a-zA-Z0-9_.-]{0,254}")

                || !java.util.Set.of(
                        "start",
                        "stop",
                        "restart",
                        "pause",
                        "unpause",
                        "kill"
                ).contains(operation)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid container action");
        }

        client.execute(
                machineId,
                "POST",
                "/containers/" + containerId + "/" + operation
        );

        return sync.sync(machineId);
    }

    private void require(String id) {

        if (machines.findByMachineId(id).isEmpty()) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Machine not found");
        }
    }
}