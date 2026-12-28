package com.kamalkavin96.backend.instabox.services.bulk;

import com.kamalkavin96.backend.instabox.dto.client.request.StartMachineRequest;
import com.kamalkavin96.backend.instabox.dto.client.request.StopMachineRequest;
import com.kamalkavin96.backend.instabox.dto.response.machine.InstaboxMachineResponse;
import com.kamalkavin96.backend.instabox.services.InstaboxLifecycleService;
import com.kamalkavin96.backend.instabox.services.InstaboxMachineService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Semaphore;
import java.util.function.Supplier;

/**
 * Request-scoped per-VM worker. Browser dispatches only a small number at once;
 * this service also bounds concurrent work across tabs on this backend instance.
 * No job threads, timers, SSH connections, or automatic mutation retries.
 */
@Service
@RequiredArgsConstructor
public class InstaboxBulkMachineService {
    public enum Outcome { ACCEPTED, SYNCED, SKIPPED }
    public record Result(Outcome outcome, String message, InstaboxMachineResponse machine) {}

    private final InstaboxMachineService machines;
    private final InstaboxLifecycleService lifecycle;
    // Match the ten browser workers; the limit remains shared across all clients.
    private static final int MAX_CONCURRENT_BULK_REQUESTS = 10;
    private final Semaphore capacity = new Semaphore(MAX_CONCURRENT_BULK_REQUESTS, true);
    private final Set<String> active = ConcurrentHashMap.newKeySet();

    public Result execute(String machineId, InstaboxBulkAction action) {
        if (action == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Action is required");
        return guarded(machineId, () -> {
            if (action == InstaboxBulkAction.SYNC) {
                return new Result(Outcome.SYNCED, "Machine details and ports synchronized.", machines.syncSelectedMachine(machineId));
            }
            return lifecycle.withMachineLifecycle(machineId, () -> executeLifecycle(machineId, action));
        });
    }

    private Result executeLifecycle(String machineId, InstaboxBulkAction action) {
            var live = machines.refreshMachineDetails(machineId);
            var machine = live.machine();
            var remote = live.remote();
            String skip = InstaboxBulkPolicy.skipReason(action, remote.state(), remote.desiredState(),
                    remote.cooldownUntil(), Instant.now());
            if (skip != null) return new Result(Outcome.SKIPPED, skip, machine);

            switch (action) {
                case START -> {
                    var spec = remote.spec();
                    // The individual start DTO defaults to 4 vCPU / 8 GiB and
                    // vault=true. Do not apply those defaults to an entire fleet.
                    if (spec == null || spec.vcpus() == null || spec.vcpus() <= 0
                            || spec.memMiB() == null || spec.memMiB() <= 0 || remote.vault() == null)
                        return new Result(Outcome.SKIPPED, "Live compute or vault settings unavailable; start individually.", machine);
                    lifecycle.startMachine(machineId, new StartMachineRequest(remote.vault(),
                            spec.vcpus(), spec.memMiB(), false, false));
                }
                case STOP -> lifecycle.stopMachine(machineId, new StopMachineRequest(30, false));
                case SUSPEND -> lifecycle.suspendMachine(machineId);
                case RESUME -> {
                    if (remote.vault() == null)
                        return new Result(Outcome.SKIPPED, "Live vault setting unavailable; resume individually.", machine);
                    lifecycle.resumeMachine(machineId, remote.vault());
                }
                case SYNC -> throw new IllegalStateException();
            }
            return new Result(Outcome.ACCEPTED, "Provider accepted the request; awaiting state confirmation.", machine);
    }

    public InstaboxMachineResponse refresh(String machineId) {
        return guarded(machineId, () -> machines.refreshMachineDetails(machineId).machine());
    }

    private <T> T guarded(String machineId, Supplier<T> operation) {
        if (machineId == null || !machineId.matches("m_[a-z2-7]{26}"))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid Instabox machine ID");
        if (!capacity.tryAcquire())
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Bulk machine capacity reached; retry shortly");
        boolean acquired = false;
        try {
            acquired = active.add(machineId);
            if (!acquired)
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Another bulk request is active for this machine");
            return operation.get();
        } finally {
            if (acquired) active.remove(machineId);
            capacity.release();
        }
    }
}
