package com.kamalkavin96.backend.ssh.service;

import com.kamalkavin96.backend.ssh.connection.SshConnectionRegistry;
import com.kamalkavin96.backend.instabox.services.InstaboxSshReconciliationService;
import com.kamalkavin96.backend.ssh.dto.request.SshCommandRequest;
import com.kamalkavin96.backend.ssh.dto.response.SshCommandResult;
import com.kamalkavin96.backend.ssh.executor.SshTaskExecutor;
import com.kamalkavin96.backend.ssh.validator.SshCommandValidator;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;
import com.kamalkavin96.backend.ssh.properties.SshManagerProperties;

@Service
@RequiredArgsConstructor
public class SshBulkCommandService {
    private final SshCommandService commandService;
    private final SshConnectionRegistry registry;
    private final SshTaskExecutor executor;
    private final SshCommandValidator validator;
    private final InstaboxSshReconciliationService resolver;
    private final SshManagerProperties properties;

    public Map<String, SshCommandResult> executeOnAll(SshCommandRequest request, Collection<String> vmIds) {
        validator.validate(request);
        List<String> targets = resolveTargets(vmIds);
        List<Future<?>> tasks = new ArrayList<>();
        Map<String, SshCommandResult> completed = new ConcurrentHashMap<>();
        AtomicInteger next = new AtomicInteger();
        int workers = Math.min(targets.size(), properties.getMaxConcurrentCommands());
        for (int i = 0; i < workers; i++) {
            try {
                tasks.add(executor.submit(() -> {
                    while (!Thread.currentThread().isInterrupted()) {
                        int index = next.getAndIncrement();
                        if (index >= targets.size()) break;
                        String vmId = targets.get(index);
                        completed.put(vmId, executeSafely(vmId, request));
                    }
                }));
            } catch (RejectedExecutionException exception) {
                break;
            }
        }
        String unfinished = "Command execution failed or task rejected";
        try {
            for (var task : tasks) {
                try { task.get(); }
                catch (ExecutionException ignored) { /* unfinished targets reported below */ }
            }
        } catch (InterruptedException exception) {
            tasks.forEach(task -> task.cancel(true));
            Thread.currentThread().interrupt();
            unfinished = "Bulk execution interrupted";
        }
        Map<String, SshCommandResult> results = new LinkedHashMap<>();
        for (String vmId : targets)
            results.put(vmId, completed.getOrDefault(vmId, failure(vmId, request, unfinished)));
        return results;
    }

    private List<String> resolveTargets(Collection<String> vmIds) {
        if (vmIds == null || vmIds.isEmpty()) {
            resolver.refreshAll();
            return registry.findAll().stream().map(connection -> connection.config().vmId()).toList();
        }
        return vmIds.stream().filter(Objects::nonNull).distinct().toList();
    }

    private SshCommandResult executeSafely(String vmId, SshCommandRequest request) {
        try {
            return commandService.execute(vmId, request);
        } catch (Exception exception) {
            return failure(vmId, request, exception.getClass().getSimpleName());
        }
    }

    private SshCommandResult failure(String vmId, SshCommandRequest request, String error) {
        return SshCommandResult.builder()
                .vmId(vmId)
                .command(request.getCommand())
                .stdout("")
                .stderr(error)
                .success(false)
                .timedOut(false)
                .executedAt(Instant.now())
                .build();
    }
}
