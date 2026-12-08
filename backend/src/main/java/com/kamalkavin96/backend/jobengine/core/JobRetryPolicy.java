package com.kamalkavin96.backend.jobengine.core;

import lombok.Builder;

import java.time.Duration;
import java.util.Objects;
import java.util.concurrent.ThreadLocalRandom;

@Builder
public record JobRetryPolicy(

        int maxAttempts,
        Duration initialDelay,
        Duration maxDelay,
        double multiplier,
        boolean jitter

) {

    public JobRetryPolicy {

        Objects.requireNonNull(initialDelay);
        Objects.requireNonNull(maxDelay);

        if (maxAttempts < 1) {
            throw new IllegalArgumentException(
                    "maxAttempts must be at least 1");
        }

        if (initialDelay.isNegative()
                || initialDelay.isZero()) {

            throw new IllegalArgumentException(
                    "initialDelay must be positive");
        }

        if (maxDelay.compareTo(initialDelay) < 0) {

            throw new IllegalArgumentException(
                    "maxDelay must be >= initialDelay");
        }

        if (!Double.isFinite(multiplier)
                || multiplier < 1.0) {

            throw new IllegalArgumentException(
                    "multiplier must be >= 1");
        }
    }

    public static JobRetryPolicy defaults() {

        return new JobRetryPolicy(
                3,
                Duration.ofSeconds(5),
                Duration.ofMinutes(5),
                2.0,
                true);
    }

    public static JobRetryPolicy noRetry() {

        return new JobRetryPolicy(
                1,
                Duration.ofSeconds(1),
                Duration.ofSeconds(1),
                1.0,
                false);
    }

    public static JobRetryPolicy fixedDelay(
            int maxAttempts,
            Duration delay) {

        return new JobRetryPolicy(
                maxAttempts,
                delay,
                delay,
                1.0,
                false);
    }

    public boolean canRetry(int attemptCount) {

        return attemptCount < maxAttempts;
    }

    public Duration calculateDelay(int attemptCount) {

        int exponent = Math.max(0, attemptCount - 1);

        double calculatedDelay = initialDelay.toMillis()
                * Math.pow(multiplier, exponent);

        long delay = (long) Math.min(
                calculatedDelay,
                maxDelay.toMillis());

        if (jitter && delay > 1) {

            double factor = ThreadLocalRandom.current()
                    .nextDouble(0.8, 1.2);

            delay = Math.max(
                    1,
                    Math.min(
                            maxDelay.toMillis(),
                            (long) (delay * factor)));
        }

        return Duration.ofMillis(delay);
    }
}