package com.kamalkavin96.backend.ssh.service;

import com.kamalkavin96.backend.ssh.connection.SshConnectionRegistry;
import com.kamalkavin96.backend.ssh.dto.request.SshCommandRequest;
import com.kamalkavin96.backend.ssh.dto.response.SshCommandResult;
import com.kamalkavin96.backend.ssh.executor.SshTaskExecutor;
import com.kamalkavin96.backend.ssh.validator.SshCommandValidator;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.*;
import java.util.concurrent.*;

@Service
@RequiredArgsConstructor
public class SshBulkCommandService {

    private final SshCommandService commandService;
    private final SshConnectionRegistry registry;
    private final SshTaskExecutor executor;
    private final SshCommandValidator validator;

    public Map<String, SshCommandResult> executeOnAll(
            SshCommandRequest request,
            Collection<String> vmIds) {

        validator.validate(request);

        List<String> targets = resolveTargets(vmIds);

        Map<String, Future<SshCommandResult>> tasks =
                new LinkedHashMap<>();

        Map<String, SshCommandResult> results =
                new LinkedHashMap<>();

        for (String vmId : targets) {

            try {

                tasks.put(
                        vmId,
                        executor.submit(() ->
                                executeSafely(vmId, request)
                        )
                );

            } catch (RejectedExecutionException exception) {

                results.put(
                        vmId,
                        failure(vmId, request, "Task rejected")
                );
            }
        }

        try {

            for (var entry : tasks.entrySet()) {

                try {

                    results.put(
                            entry.getKey(),
                            entry.getValue().get()
                    );

                } catch (ExecutionException exception) {

                    results.put(
                            entry.getKey(),
                            failure(
                                    entry.getKey(),
                                    request,
                                    "Command execution failed"
                            )
                    );
                }
            }

        } catch (InterruptedException exception) {

            tasks.values().forEach(task -> task.cancel(true));

            Thread.currentThread().interrupt();

            targets.forEach(vmId ->
                    results.putIfAbsent(
                            vmId,
                            failure(
                                    vmId,
                                    request,
                                    "Bulk execution interrupted"
                            )
                    )
            );
        }

        return results;
    }

    private List<String> resolveTargets(
            Collection<String> vmIds) {

        if (vmIds == null || vmIds.isEmpty()) {

            return registry.findAll().stream()

                    .map(connection ->
                            connection.config().vmId()
                    )

                    .toList();
        }

        return vmIds.stream()

                .filter(Objects::nonNull)

                .distinct()

                .toList();
    }

    private SshCommandResult executeSafely(
            String vmId,
            SshCommandRequest request) {

        try {

            return commandService.execute(vmId, request);

        } catch (Exception exception) {

            return failure(
                    vmId,
                    request,
                    exception.getClass().getSimpleName()
            );
        }
    }

    private SshCommandResult failure(
            String vmId,
            SshCommandRequest request,
            String error) {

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