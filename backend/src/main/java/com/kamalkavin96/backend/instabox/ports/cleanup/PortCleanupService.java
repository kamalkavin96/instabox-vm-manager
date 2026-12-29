package com.kamalkavin96.backend.instabox.ports.cleanup;

import com.kamalkavin96.backend.instabox.repository.InstaboxMachineRepository;
import com.kamalkavin96.backend.instabox.repository.InstaboxPortsRepository;
import com.kamalkavin96.backend.instabox.services.InstaboxPortService;
import org.springframework.stereotype.Service;

import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Semaphore;

@Service
public class PortCleanupService {
    private final InstaboxMachineRepository machines;
    private final InstaboxPortsRepository ports;
    private final InstaboxPortService portService;
    private final UnusedPortProbe probe;
    private final PortCleanupReview reviews;
    private final Semaphore scans = new Semaphore(16, true);
    private final Semaphore removals = new Semaphore(8, true);
    private final Set<String> activeMachines = ConcurrentHashMap.newKeySet();

    public PortCleanupService(InstaboxMachineRepository machines, InstaboxPortsRepository ports,
                              InstaboxPortService portService, UnusedPortProbe probe, PortCleanupReview reviews) {
        this.machines = machines;
        this.ports = ports;
        this.portService = portService;
        this.probe = probe;
        this.reviews = reviews;
    }

    public PortCleanupResult scan(String machineId, String portId) {
        if (!validId(machineId) || !validId(portId))
            return PortCleanupResult.of("SKIPPED", null, "Missing or invalid inventory identity.");
        if (!scans.tryAcquire()) return PortCleanupResult.of("ERROR", null, "Scan capacity is busy. Scan again later.");
        try {
            var machine = machines.findByMachineId(machineId).orElse(null);
            if (machine == null || !PortCleanupPolicy.ready(machine.getState(), machine.getDesiredState(), machine.getRuntimeReady()))
                return PortCleanupResult.of("SKIPPED", null, "Machine is not known to be running and ready. Retained.");
            var item = ports.findAllByMachineId(machineId).stream().filter(p -> portId.equals(p.getPortId())).findFirst().orElse(null);
            if (item == null) return PortCleanupResult.of("SKIPPED", null, "Port is no longer in inventory.");
            var identity = PortCleanupIdentities.local(item);
            var result = probe.check(identity);
            return new PortCleanupResult(result.outcome(), result.status(), result.message(),
                    result.candidate() ? reviews.issue(identity) : null);
        } catch (RuntimeException e) {
            return PortCleanupResult.of("ERROR", null, "Could not verify the port. Retained.");
        } finally { scans.release(); }
    }

    public PortCleanupResult remove(String machineId, String portId, String token, boolean confirmed) {
        if (!confirmed || !validId(machineId) || !validId(portId) || token == null)
            return PortCleanupResult.of("SKIPPED", null, "A confirmed scan receipt is required.");
        if (!removals.tryAcquire()) return PortCleanupResult.of("SKIPPED", null, "Cleanup capacity is busy. Scan again later.");
        boolean acquired = false;
        try {
            acquired = activeMachines.add(machineId);
            if (!acquired) return PortCleanupResult.of("SKIPPED", null, "Another cleanup is active for this VM.");
            // Call the existing Spring service bean so its @Transactional
            // per-machine lock covers the provider check, probe and deletion.
            return portService.deleteUnusedPort(machineId, portId, token);
        } catch (RuntimeException e) {
            // A network failure may occur after the provider accepts DELETE.
            // Never auto-retry, or claim that it definitely was not deleted.
            return PortCleanupResult.of("UNKNOWN", null, "Cleanup did not complete normally. Sync the VM to verify before retrying.");
        } finally {
            if (acquired) activeMachines.remove(machineId);
            removals.release();
        }
    }

    private static boolean validId(String id) {
        return id != null && !id.isBlank() && id.length() <= 200 && id.codePoints().noneMatch(Character::isISOControl);
    }
}
