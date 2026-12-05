package com.kamalkavin96.backend.ssh.retry;

import com.kamalkavin96.backend.ssh.model.SshRetryConfig;

import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.util.concurrent.ThreadLocalRandom;

@Component
public class SshRetryPolicy {

    public Duration calculateDelay(
            SshRetryConfig config,
            int attempt) {

        if (attempt < 1) {
            throw new IllegalArgumentException(
                    "Retry attempt must be positive");
        }

        long delay = config.initialRetryDelayMs();
        long maximum = config.maxRetryDelayMs();

        if (delay <= 0 || maximum < delay) {
            throw new IllegalArgumentException(
                    "Invalid retry configuration");
        }

        for (int i = 1; i < attempt && delay < maximum; i++) {

            delay = delay > maximum / 2
                    ? maximum
                    : Math.min(delay * 2, maximum);
        }

        long jitterRange = delay / 5;

        long jitter = jitterRange == 0
                ? 0
                : ThreadLocalRandom.current()
                        .nextLong(jitterRange + 1);

        return Duration.ofMillis(delay - jitter);
    }

    public Instant nextRetryAt(
            SshRetryConfig config,
            int attempt) {

        return Instant.now().plus(
                calculateDelay(config, attempt));
    }
}