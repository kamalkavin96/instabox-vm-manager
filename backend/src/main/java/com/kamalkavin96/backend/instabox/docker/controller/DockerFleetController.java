package com.kamalkavin96.backend.instabox.docker.controller;

import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.Executors;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.instabox.docker.service.DockerSyncService;
import com.kamalkavin96.backend.instabox.docker.service.InstaBoxDockerQueryService;
import com.kamalkavin96.backend.instabox.repository.InstaboxMachineRepository;

import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/instabox/docker")
public class DockerFleetController {

    private final InstaboxMachineRepository machineRepository;

    private final InstaBoxDockerQueryService queryService;

    private final DockerSyncService syncService;

    // =========================================================
    // RESPONSE DTO
    // =========================================================

    public record MachineSyncResult(
            String machineId,
            DockerSyncService.Status status) {
    }

    public record FleetSyncResult(
            int total,
            long synced,
            long offline,
            long failed,
            long other,
            List<MachineSyncResult> machines) {
    }

    // =========================================================
    // GET DOCKER FLEET
    // =========================================================

    @GetMapping("/fleet")
    public InstaBoxDockerQueryService.FleetDockerSnapshotDto getFleet(
            @RequestParam(required = false) String machineId) {

        if (machineId != null && !machineId.isBlank()) {

            requireMachine(machineId);
        }

        return queryService.getFleetSnapshot(machineId);
    }

    // =========================================================
    // GET ALL CONTAINERS
    // =========================================================

    @GetMapping("/containers")
    public Object getContainers(
            @RequestParam(required = false) String machineId) {

        return queryService.getContainers(machineId);
    }

    // =========================================================
    // GET ALL IMAGES
    // =========================================================

    @GetMapping("/images")
    public Object getImages(
            @RequestParam(required = false) String machineId) {

        return queryService.getImages(machineId);
    }

    // =========================================================
    // GET ALL NETWORKS
    // =========================================================

    @GetMapping("/networks")
    public Object getNetworks(
            @RequestParam(required = false) String machineId) {

        return queryService.getNetworks(machineId);
    }

    // =========================================================
    // GET ALL VOLUMES
    // =========================================================

    @GetMapping("/volumes")
    public Object getVolumes(
            @RequestParam(required = false) String machineId) {

        return queryService.getVolumes(machineId);
    }

    // =========================================================
    // GET ALL PORTS
    // =========================================================

    @GetMapping("/ports")
    public Object getPorts(
            @RequestParam(required = false) String machineId) {

        return queryService.getPorts(machineId);
    }

    // =========================================================
    // SYNC SINGLE MACHINE
    // =========================================================

    @PostMapping("/sync/{machineId}")
    public DockerSyncService.Status syncMachine(
            @PathVariable String machineId) {

        requireMachine(machineId);

        return syncService.sync(machineId);
    }

    // =========================================================
    // SYNC ALL MACHINES
    // =========================================================

    @PostMapping("/sync")
    public FleetSyncResult syncFleet() {

        List<String> machineIds = machineRepository.findAll()
                .stream()
                .map(machine -> machine.getMachineId())
                .distinct()
                .toList();

        if (machineIds.isEmpty()) {

            return new FleetSyncResult(
                    0, 0, 0, 0, 0, List.of()
            );
        }

        try (var executor = Executors.newFixedThreadPool(4)) {

            List<Callable<MachineSyncResult>> tasks =
                    machineIds.stream()
                            .<Callable<MachineSyncResult>>map(
                                    machineId -> () ->
                                            new MachineSyncResult(
                                                    machineId,
                                                    syncService.sync(machineId)
                                            )
                            )
                            .toList();

            var futures = executor.invokeAll(tasks);

            List<MachineSyncResult> results =
                    new java.util.ArrayList<>();

            for (var future : futures) {

                results.add(future.get());
            }

            long synced = countState(results, "SYNCED");

            long offline = countState(results, "OFFLINE");

            long failed = countState(results, "FAILED");

            long other = results.size()
                    - synced
                    - offline
                    - failed;

            return new FleetSyncResult(
                    results.size(),
                    synced,
                    offline,
                    failed,
                    other,
                    results
            );

        } catch (InterruptedException exception) {

            Thread.currentThread().interrupt();

            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Docker fleet synchronization interrupted",
                    exception
            );

        } catch (Exception exception) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Docker fleet synchronization failed",
                    exception
            );
        }
    }

    // =========================================================
    // GET FLEET SYNC STATUS
    // =========================================================

    @GetMapping("/status")
    public List<MachineSyncResult> getFleetStatus() {

        return machineRepository.findAll()
                .stream()
                .map(machine -> new MachineSyncResult(
                        machine.getMachineId(),
                        syncService.status(machine.getMachineId())
                ))
                .toList();
    }

    // =========================================================
    // HELPER METHODS
    // =========================================================

    private long countState(
            List<MachineSyncResult> results,
            String state) {

        return results.stream()
                .filter(result ->
                        state.equals(result.status().state()))
                .count();
    }

    private void requireMachine(String machineId) {

        if (machineRepository.findByMachineId(machineId).isEmpty()) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Machine not found: " + machineId
            );
        }
    }
}