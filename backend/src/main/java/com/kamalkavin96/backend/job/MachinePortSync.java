package com.kamalkavin96.backend.job;

import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.Executors;
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;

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

    @Value("${instabox.ports.sync.max-concurrency:50}")
    private int maxConcurrency;

    private final InstaboxMachineService instaboxMachineService;
    private final MachinePortsRepository machinePortsRepository;
    private final InstaboxService instaboxService;
    private final ObjectMapper objectMapper;

    private final AtomicBoolean running = new AtomicBoolean(false);

    private static final TypeReference<List<MachinePorts>> PORT_LIST_TYPE =
            new TypeReference<>() {};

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
        AtomicInteger savedPortsCount = new AtomicInteger();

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
                        .map(machineId -> CompletableFuture.runAsync(() -> {
                            boolean acquired = false;
                            try {
                                semaphore.acquire();
                                acquired = true;
                                int savedPorts = syncPorts(machineId);
                                savedPortsCount.addAndGet(savedPorts);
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
                    New Ports Saved     : {}
                    Execution Time      : {} ms
                    """,
                    successCount.get(), failureCount.get(),
                    savedPortsCount.get(), executionTime
            );
        }
    }

    private int syncPorts(String machineId) {
        JsonNode portList = instaboxService.getMachinePorts(machineId);
        if (portList == null || portList.isNull()) {
            throw new IllegalStateException("Empty port response for machine: " + machineId);
        }
        List<MachinePorts> machinePorts = objectMapper.convertValue(portList, PORT_LIST_TYPE);
        List<MachinePorts> newPorts = machinePorts.stream()
                .filter(port ->
                        !machinePortsRepository.existsByMachineIdAndPortId(
                                machineId, port.getPortId()
                        )
                )
                .toList();

        if (!newPorts.isEmpty()) {
            machinePortsRepository.saveAll(newPorts);
        }

        log.info(
                "Machine: {}, Total Ports: {}, New Ports: {}, Virtual Thread: {}",
                machineId, machinePorts.size(),
                newPorts.size(), Thread.currentThread().isVirtual()
        );

        return newPorts.size();
    }
}