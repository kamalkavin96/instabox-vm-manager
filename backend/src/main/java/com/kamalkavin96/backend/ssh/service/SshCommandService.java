package com.kamalkavin96.backend.ssh.service;

import com.kamalkavin96.backend.instabox.services.InstaboxSshReconciliationService;
import com.kamalkavin96.backend.ssh.connection.ManagedSshConnection;
import com.kamalkavin96.backend.ssh.dto.request.SshCommandRequest;
import com.kamalkavin96.backend.ssh.dto.response.SshCommandResult;
import com.kamalkavin96.backend.ssh.exception.VmBusyException;
import com.kamalkavin96.backend.ssh.executor.*;
import com.kamalkavin96.backend.ssh.properties.SshManagerProperties;
import com.kamalkavin96.backend.ssh.util.ShellCommandUtils;
import com.kamalkavin96.backend.ssh.validator.SshCommandValidator;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;

import java.io.IOException;
import java.time.Instant;
import java.util.concurrent.TimeUnit;

@Service
@RequiredArgsConstructor
public class SshCommandService {
    private final InstaboxSshReconciliationService resolver;
    private final SshOnDemandSessionService onDemand;
    private final SshTaskExecutor taskExecutor;
    private final IndependentCommandExecutor independentExecutor;
    private final PersistentCommandExecutor persistentExecutor;
    private final SshCommandValidator validator;
    private final SshManagerProperties properties;

    public SshCommandResult execute(String vmId, SshCommandRequest request) throws IOException {
        return execute(resolver.resolve(vmId), request);
    }

    public SshCommandResult execute(ManagedSshConnection connection, SshCommandRequest request) throws IOException {
        validator.validate(request);
        var config = connection.config();
        String vmId = config.vmId();
        validator.validateExecutionMode(request, config);
        boolean localPermit = false;
        boolean globalPermit = false;
        long started = System.nanoTime();
        try (var lease = onDemand.acquire(connection)) {
            localPermit =
                    connection
                            .commandPermits()
                            .tryAcquire(properties.getCommand().getQueueTimeoutMs(), TimeUnit.MILLISECONDS);
            if (!localPermit) {
                throw new VmBusyException("VM command limit reached");
            }
            globalPermit = taskExecutor.acquireCommand();
            if (!globalPermit) {
                throw new VmBusyException("Global command limit reached");
            }
            var session = lease.session();
            String command =
                    ShellCommandUtils.withWorkingDirectory(request.getCommand(), request.getWorkingDirectory());
            SshCommandExecutor executor = request.isPersistent() ? persistentExecutor : independentExecutor;
            var result =
                    executor.execute(
                            session,
                            command,
                            validator.resolveTimeout(request, config),
                            config.shell().maxOutputBytes());
            return SshCommandResult.builder()
                    .vmId(vmId)
                    .vmName(config.vmName())
                    .command(request.getCommand())
                    .stdout(result.stdout())
                    .stderr(result.stderr())
                    .exitCode(result.exitCode())
                    .success(result.success())
                    .timedOut(result.timedOut())
                    .outputTruncated(result.truncated())
                    .executionTimeMs(TimeUnit.NANOSECONDS.toMillis(System.nanoTime() - started))
                    .executedAt(Instant.now())
                    .build();
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new IOException("Command execution interrupted", exception);
        } finally {
            if (globalPermit) {
                taskExecutor.releaseCommand();
            }
            if (localPermit) {
                connection.commandPermits().release();
            }
        }
    }
}
