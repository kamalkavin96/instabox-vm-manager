package com.kamalkavin96.backend.job;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.Executors;
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.entity.instabox.InstaboxMachine;
import com.kamalkavin96.backend.entity.instabox.MachinePorts;
import com.kamalkavin96.backend.repository.instabox.MachinePortsRepository;
import com.kamalkavin96.backend.service.InstaboxService;
import com.kamalkavin96.backend.service.instabox.InstaboxMachineService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Component
@Slf4j
@RequiredArgsConstructor
public class MachinePortSync {

    @Value("${instabox.ports.sync.enabled:true}")
    private boolean syncEnabled;

    @Value("${instabox.ports.sync.max-concurrency:10}")
    private int maxConcurrency;

    private final InstaboxMachineService instaboxMachineService;
    private final MachinePortsRepository machinePortsRepository;
    private final InstaboxService instaboxService;
    private final ObjectMapper objectMapper;

    private final AtomicBoolean running = new AtomicBoolean(false);

    private static final TypeReference<List<MachinePorts>> PORT_LIST_TYPE =
            new TypeReference<>() {};

    private record PortSyncResult(int insertedCount, int updatedCount) {
        int totalSaved() {
            return insertedCount + updatedCount;
        }
    }

    @Scheduled(
            cron = "${instabox.port.sync.cron:0 */2 * * * *}",
            zone = "${instabox.port.sync.zone:UTC}"
    )
    public void syncMachinePorts() {

        if (!syncEnabled) {
            return;
        }

        if (!running.compareAndSet(false, true)) {
            log.warn("Machine port synchronization is already running");
            return;
        }

        long startTime = System.nanoTime();

        AtomicInteger successCount = new AtomicInteger();
        AtomicInteger failureCount = new AtomicInteger();
        AtomicInteger insertedCount = new AtomicInteger();
        AtomicInteger updatedCount = new AtomicInteger();

        try {

            List<InstaboxMachine> machines = instaboxMachineService.getAll();
            if (machines.isEmpty()) {
                log.info("No machines available for port synchronization");
                return;
            }
            Semaphore semaphore = new Semaphore(Math.max(1, maxConcurrency));
            log.info("Starting port synchronization. Machines: {}, Concurrency: {}", machines.size(), maxConcurrency);
            try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
                List<CompletableFuture<Void>> tasks = machines.stream()
                        .map(InstaboxMachine::getMachineId)
                        .filter(id -> id != null && !id.isBlank())
                        .map(machineId -> CompletableFuture.runAsync(() -> {
                            boolean acquired = false;
                            try {
                                semaphore.acquire();
                                acquired = true;
                                PortSyncResult result = syncPorts(machineId);
                                insertedCount.addAndGet(result.insertedCount());
                                updatedCount.addAndGet(result.updatedCount());
                                successCount.incrementAndGet();
                            } catch (InterruptedException e) {
                                Thread.currentThread().interrupt();
                                failureCount.incrementAndGet();
                                log.warn("Port synchronization interrupted: {}", machineId);
                            } catch (Exception e) {
                                failureCount.incrementAndGet();
                                log.error("Port synchronization failed: {}", machineId, e);
                            } finally {
                                if (acquired) {
                                    semaphore.release();
                                }
                            }
                        }, executor))
                        .toList();
                CompletableFuture.allOf(tasks.toArray(CompletableFuture[]::new)).join();
            }

        } catch (Exception e) {
            log.error("Machine port synchronization job failed", e);
        } finally {

            long executionTime = TimeUnit.NANOSECONDS.toMillis(System.nanoTime() - startTime);
            running.set(false);
            log.info(
                    """
                    Machine port synchronization completed:
                    Successful Machines : {}
                    Failed Machines     : {}
                    New Ports Inserted  : {}
                    Existing Ports Upd. : {}
                    Total Ports Saved   : {}
                    Execution Time      : {} ms
                    """,
                    successCount.get(),
                    failureCount.get(),
                    insertedCount.get(),
                    updatedCount.get(),
                    insertedCount.get() + updatedCount.get(),
                    executionTime
            );
        }
    }

    public PortSyncResult syncPorts(String machineId) {
        JsonNode portList = instaboxService.getMachinePorts(machineId);
        if (portList == null || portList.isNull()) {
            throw new IllegalStateException("Empty port response for machine: " + machineId);
        }

        List<MachinePorts> incomingPorts = objectMapper.convertValue(portList, PORT_LIST_TYPE);
        if (incomingPorts == null || incomingPorts.isEmpty()) {
            return new PortSyncResult(0, 0);
        }

        List<MachinePorts> existingPorts = machinePortsRepository.findAllByMachineId(machineId);
        Map<String, MachinePorts> existingByPortId = existingPorts.stream()
                .filter(p -> p.getPortId() != null)
                .collect(Collectors.toMap(
                        MachinePorts::getPortId,
                        Function.identity(),
                        (first, second) -> first
                ));

        List<MachinePorts> toSave = new ArrayList<>(incomingPorts.size());
        int inserted = 0;
        int updated = 0;

        for (MachinePorts incoming : incomingPorts) {
            if (incoming == null) {
                continue;
            }
            incoming.setMachineId(machineId);

            String portId = incoming.getPortId();
            MachinePorts existing = portId != null ? existingByPortId.get(portId) : null;

            if (existing == null) {
                toSave.add(incoming);
                inserted++;
            } else if (applyPortUpdates(incoming, existing)) {
                toSave.add(existing);
                updated++;
            }
        }

        if (!toSave.isEmpty()) {
            machinePortsRepository.saveAll(toSave);
        }

        log.info(
                "Machine: {}, Total Ports: {}, Inserted: {}, Updated: {}, Virtual Thread: {}",
                machineId,
                incomingPorts.size(),
                inserted,
                updated,
                Thread.currentThread().isVirtual()
        );

        return new PortSyncResult(inserted, updated);
    }

    private boolean applyPortUpdates(MachinePorts source, MachinePorts target) {
        boolean changed = false;

        if (!Objects.equals(target.getPortNumber(), source.getPortNumber())) {
            target.setPortNumber(source.getPortNumber());
            changed = true;
        }
        if (!Objects.equals(target.getUrl(), source.getUrl())) {
            target.setUrl(source.getUrl());
            changed = true;
        }
        if (!Objects.equals(target.getProtocol(), source.getProtocol())) {
            target.setProtocol(source.getProtocol());
            changed = true;
        }
        if (!Objects.equals(target.getAccess(), source.getAccess())) {
            target.setAccess(source.getAccess());
            changed = true;
        }
        if (source.getPortName() != null
                && !source.getPortName().isBlank()
                && !Objects.equals(target.getPortName(), source.getPortName())) {
            target.setPortName(source.getPortName());
            changed = true;
        }
        if (source.getCreatedAt() != null && !Objects.equals(target.getCreatedAt(), source.getCreatedAt())) {
            target.setCreatedAt(source.getCreatedAt());
            changed = true;
        }

        return changed;
    }
}