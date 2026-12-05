package com.kamalkavin96.backend.ssh.connection;

import com.kamalkavin96.backend.ssh.executor.IndependentCommandExecutor;
import com.kamalkavin96.backend.ssh.retry.SshRetryPolicy;
import com.kamalkavin96.backend.ssh.session.SshSession;
import com.kamalkavin96.backend.ssh.util.SshResourceUtils;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.stereotype.Component;

import java.io.IOException;
import java.time.Instant;

@Slf4j
@Component
@RequiredArgsConstructor
public class SshConnectionAttempt {

    private final SshClientFactory clientFactory;

    private final SshRetryPolicy retryPolicy;

    private final IndependentCommandExecutor commandExecutor;

    public void execute(
            ManagedSshConnection connection,
            long attempt) {

        SshSession session = null;
        boolean published = false;

        var config = connection.config();

        try {

            log.debug(
                    "Starting SSH connection: vmId={}, attempt={}",
                    config.vmId(),
                    attempt
            );

            log.debug(
                    "Creating SSH client: vmId={}",
                    config.vmId()
            );

            var client = clientFactory.createClient(
                    config,
                    null
            );

            log.debug(
                    "SSH client authenticated successfully: vmId={}",
                    config.vmId()
            );

            session = new SshSession(client, config);

            log.debug(
                    "SSH session created: vmId={}",
                    config.vmId()
            );

            log.debug(
                    "Executing SSH readiness probe: vmId={}",
                    config.vmId()
            );

            var probe = commandExecutor.execute(
                    session,
                    "true",
                    config.timeout().connectTimeoutMs(),
                    1024
            );

            log.debug(
                    "SSH readiness probe completed: vmId={}, " +
                    "success={}, exitCode={}, timedOut={}",
                    config.vmId(),
                    probe.success(),
                    probe.exitCode(),
                    probe.timedOut()
            );

            if (!probe.success()) {

                throw new IOException(
                        "SSH readiness verification failed"
                );
            }

            published = connection.publish(
                    attempt,
                    session
            );

            if (!published) {

                log.warn(
                        "SSH connection could not be published: " +
                        "vmId={}, attempt={}",
                        config.vmId(),
                        attempt
                );

                connection.fail(
                        attempt,
                        "SSH connection attempt became unavailable",
                        retryAt(connection)
                );

            } else {

                log.info(
                        "SSH connection established: vmId={}, attempt={}",
                        config.vmId(),
                        attempt
                );
            }

        } catch (Exception exception) {

            String error = exception.getClass().getSimpleName();

            // Detailed exception logging for local debugging
            log.error(
                    "SSH connection failed: vmId={}, host={}, port={}, " +
                    "attempt={}, type={}, message={}",
                    config.vmId(),
                    config.host(),
                    config.port(),
                    attempt,
                    error,
                    exception.getMessage(),
                    exception
            );

            Instant nextRetryAt = retryAt(connection);

            connection.fail(
                    attempt,
                    error,
                    nextRetryAt
            );

            log.debug(
                    "SSH connection failure recorded: " +
                    "vmId={}, retryAttempts={}, nextRetryAt={}",
                    config.vmId(),
                    connection.retryAttempts(),
                    nextRetryAt
            );

        } finally {

            if (!published) {

                SshResourceUtils.closeQuietly(session);

                log.debug(
                        "Unpublished SSH session cleaned up: vmId={}",
                        config.vmId()
                );
            }
        }
    }

    private Instant retryAt(
            ManagedSshConnection connection) {

        var retry = connection.config().retry();

        int attempt = connection.retryAttempts();

        if (attempt < Integer.MAX_VALUE) {
            attempt++;
        }

        if (!retry.canRetry(attempt - 1)) {
            return null;
        }

        return retryPolicy.nextRetryAt(
                retry,
                attempt
        );
    }
}