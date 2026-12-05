package com.kamalkavin96.backend.ssh.retry;

import com.kamalkavin96.backend.ssh.model.SshRetryConfig;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class SshRetryPolicyTest {

    private final SshRetryPolicy policy =
            new SshRetryPolicy();

    private final SshRetryConfig config =
            new SshRetryConfig(
                    true,
                    -1,
                    5000,
                    60000
            );

    @Test
    void shouldCalculateInitialDelay() {

        long delay = policy
                .calculateDelay(config, 1)
                .toMillis();

        assertTrue(delay >= 4000);
        assertTrue(delay <= 5000);
    }

    @Test
    void shouldCalculateExponentialDelay() {

        long delay = policy
                .calculateDelay(config, 3)
                .toMillis();

        assertTrue(delay >= 16000);
        assertTrue(delay <= 20000);
    }

    @Test
    void shouldRespectMaximumDelay() {

        long delay = policy
                .calculateDelay(config, 100)
                .toMillis();

        assertTrue(delay >= 48000);
        assertTrue(delay <= 60000);
    }

    @Test
    void shouldSupportUnlimitedRetries() {

        assertTrue(config.canRetry(10000));
    }

    @Test
    void shouldRespectRetryLimit() {

        var limited = new SshRetryConfig(
                true,
                3,
                5000,
                60000
        );

        assertTrue(limited.canRetry(2));
        assertFalse(limited.canRetry(3));
    }

    @Test
    void shouldRespectDisabledRetry() {

        var disabled = new SshRetryConfig(
                false,
                -1,
                5000,
                60000
        );

        assertFalse(disabled.canRetry(0));
    }

    @Test
    void shouldRejectInvalidAttempt() {

        assertThrows(
                IllegalArgumentException.class,
                () -> policy.calculateDelay(config, 0)
        );
    }
}