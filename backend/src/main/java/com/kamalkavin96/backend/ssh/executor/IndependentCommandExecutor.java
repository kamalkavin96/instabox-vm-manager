package com.kamalkavin96.backend.ssh.executor;

import com.kamalkavin96.backend.ssh.session.SshSession;
import com.kamalkavin96.backend.ssh.util.SshDeadline;

import lombok.RequiredArgsConstructor;

import net.schmizz.sshj.connection.channel.direct.Session;

import org.springframework.stereotype.Component;

import java.io.IOException;
import java.util.concurrent.*;

@Component
@RequiredArgsConstructor
public class IndependentCommandExecutor
        implements SshCommandExecutor {

    private final SshTaskExecutor executor;

    @Override
    public CommandExecution execute(
            SshSession transport,
            String command,
            int timeoutMs,
            int maxOutputBytes) throws IOException {

        SshDeadline deadline = new SshDeadline(timeoutMs);

        Future<CommandOutputReader.CapturedOutput> stdout = null;
        Future<CommandOutputReader.CapturedOutput> stderr = null;

        try (Session session = transport.openChannel()) {

            Session.Command remote = session.exec(command);

            stdout = executor.submit(() -> CommandOutputReader.read(
                    remote.getInputStream(),
                    maxOutputBytes));

            stderr = executor.submit(() -> CommandOutputReader.read(
                    remote.getErrorStream(),
                    maxOutputBytes));

            remote.join(
                    deadline.remainingMillis(),
                    TimeUnit.MILLISECONDS);

            if (remote.isOpen()) {

                return CommandExecution.timeout(
                        "Command execution timed out");
            }

            var out = stdout.get(
                    deadline.remainingNanos(),
                    TimeUnit.NANOSECONDS);

            var err = stderr.get(
                    deadline.remainingNanos(),
                    TimeUnit.NANOSECONDS);

            return new CommandExecution(
                    out.content(),
                    err.content(),
                    remote.getExitStatus(),
                    false,
                    out.truncated() || err.truncated());

        } catch (TimeoutException exception) {

            return CommandExecution.timeout(
                    "Command execution timed out");

        } catch (InterruptedException exception) {

            Thread.currentThread().interrupt();

            throw new IOException(
                    "Command execution interrupted",
                    exception);

        } catch (ExecutionException exception) {

            throw new IOException(
                    "Unable to read command output",
                    exception.getCause());

        } finally {

            cancel(stdout);
            cancel(stderr);
        }
    }

    private void cancel(Future<?> future) {

        if (future != null && !future.isDone()) {
            future.cancel(true);
        }
    }
}