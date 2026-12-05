package com.kamalkavin96.backend.ssh.executor;

import com.kamalkavin96.backend.ssh.exception.VmBusyException;
import com.kamalkavin96.backend.ssh.session.SshSession;
import com.kamalkavin96.backend.ssh.util.ShellCommandProtocol;
import com.kamalkavin96.backend.ssh.util.SshDeadline;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.*;

@Component
@RequiredArgsConstructor
public class PersistentCommandExecutor
        implements SshCommandExecutor {

    private final SshTaskExecutor executor;

    @Override
    public CommandExecution execute(
            SshSession transport,
            String command,
            int timeoutMs,
            int maxOutputBytes) throws IOException {

        var shell = transport.persistentShell();

        var deadline = new SshDeadline(timeoutMs);

        boolean acquired = false;

        long generation = -1;

        Future<CommandExecution> future = null;

        try {

            acquired = shell.acquire(
                    deadline.remainingMillis()
            );

            if (!acquired) {

                throw new VmBusyException(
                        "Persistent shell is busy"
                );
            }

            generation = shell.generation();

            final long expectedGeneration = generation;

            var protocol = ShellCommandProtocol.create(command);

            future = executor.submit(() -> {

                var channel = shell.getOrOpen(
                        expectedGeneration
                );

                channel.output().write(
                        protocol.payload()
                                .getBytes(StandardCharsets.UTF_8)
                );

                channel.output().flush();

                return ShellOutputReader.read(
                        channel.input(),
                        protocol.marker(),
                        maxOutputBytes
                );
            });

            return future.get(
                    deadline.remainingNanos(),
                    TimeUnit.NANOSECONDS
            );

        } catch (TimeoutException exception) {

            if (generation >= 0) {
                shell.reset(generation);
            }

            return CommandExecution.timeout(
                    "Command timed out; persistent shell reset"
            );

        } catch (InterruptedException exception) {

            if (generation >= 0) {
                shell.reset(generation);
            }

            Thread.currentThread().interrupt();

            throw new IOException(
                    "Persistent execution interrupted",
                    exception
            );

        } catch (ExecutionException exception) {

            if (generation >= 0) {
                shell.reset(generation);
            }

            throw new IOException(
                    "Persistent execution failed",
                    exception.getCause()
            );

        } finally {

            if (future != null && !future.isDone()) {
                future.cancel(true);
            }

            if (acquired) {
                shell.release();
            }
        }
    }
}