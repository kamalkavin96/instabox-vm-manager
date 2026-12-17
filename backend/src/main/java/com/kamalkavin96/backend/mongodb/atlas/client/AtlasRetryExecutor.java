package com.kamalkavin96.backend.mongodb.atlas.client;

import com.kamalkavin96.backend.mongodb.atlas.auth.AtlasCredentials;
import com.kamalkavin96.backend.mongodb.atlas.config.AtlasProperties;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasApiException;

import lombok.extern.slf4j.Slf4j;

import org.springframework.http.HttpMethod;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.time.ZonedDateTime;

import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;

import java.util.concurrent.ThreadLocalRandom;

import java.util.function.Supplier;

@Slf4j
@Component
public class AtlasRetryExecutor {

    private static final Duration MAX_RETRY_DELAY = Duration.ofSeconds(60);

    private static final int MAX_ALLOWED_RETRIES = 10;

    private final int maxRetries;

    private final Duration initialDelay;

    public AtlasRetryExecutor(
            AtlasProperties properties) {

        this.maxRetries = properties.getSync().getMaxRetries();

        this.initialDelay = properties.getSync().getRetryDelay();

        if (maxRetries < 0

                || maxRetries > MAX_ALLOWED_RETRIES

                || initialDelay == null

                || initialDelay.isNegative()

                || initialDelay.isZero()

                || initialDelay.compareTo(
                        MAX_RETRY_DELAY) > 0) {

            throw new IllegalStateException(
                    "Invalid Atlas retry configuration");
        }
    }

    // Execute With Retry

    public <T> T execute(

            AtlasCredentials credentials,

            HttpMethod method,

            Supplier<T> operation) {

        if (!HttpMethod.GET.equals(method)) {

            return operation.get();
        }

        int retries = 0;

        boolean oauthRetried = false;

        while (true) {

            try {

                return operation.get();

            } catch (AtlasApiException exception) {

                int status = exception.getUpstreamStatus();

                // The authentication interceptor has already
                // invalidated the rejected OAuth token.

                if (status == 401

                        && credentials.isServiceAccount()

                        && !oauthRetried

                        && retries < maxRetries) {

                    oauthRetried = true;

                    retries++;

                    log.debug(
                            "Retrying Atlas GET with renewed OAuth token");

                    continue;
                }

                if (!isRetryableStatus(status)

                        || retries >= maxRetries) {

                    throw exception;
                }

                retries++;

                Duration delay = calculateDelay(
                        retries,
                        exception);

                // Do not retry earlier than the upstream
                // Retry-After requirement.

                if (delay.compareTo(
                        MAX_RETRY_DELAY) > 0) {

                    throw exception;
                }

                log.warn(

                        "Retrying Atlas GET: status={}, retry={}/{}, delayMs={}",

                        status,

                        retries,

                        maxRetries,

                        delay.toMillis());

                waitBeforeRetry(delay);
            }
        }
    }

    // Retryable HTTP Status

    private boolean isRetryableStatus(int status) {

        return switch (status) {

            case 429, 500, 502, 503, 504 -> true;

            default -> false;
        };
    }

    // Calculate Retry Delay

    private Duration calculateDelay(

            int retryNumber,

            AtlasApiException exception) {

        Duration retryAfter = parseRetryAfter(
                exception.getRetryAfter());

        long multiplier = 1L << Math.min(retryNumber - 1, 10);

        long backoffMillis = Math.min(

                initialDelay.toMillis() * multiplier,

                MAX_RETRY_DELAY.toMillis());

        long jitter = ThreadLocalRandom.current()

                .nextLong(
                        Math.max(1, backoffMillis / 4 + 1));

        Duration backoff = Duration.ofMillis(

                Math.min(

                        backoffMillis + jitter,

                        MAX_RETRY_DELAY.toMillis()));

        if (retryAfter != null

                && retryAfter.compareTo(backoff) > 0) {

            return retryAfter;
        }

        return backoff;
    }

    // Parse Retry-After Header

    private Duration parseRetryAfter(
            String retryAfter) {

        if (retryAfter == null

                || retryAfter.isBlank()) {

            return null;
        }

        String value = retryAfter.trim();

        // Format 1: Number of seconds

        try {

            long seconds = Long.parseLong(value);

            return Duration.ofSeconds(
                    Math.max(0, seconds));

        } catch (NumberFormatException ignored) {

            // Try HTTP date format.
        }

        // Format 2: HTTP date

        try {

            Instant retryAt = ZonedDateTime.parse(

                    value,

                    DateTimeFormatter.RFC_1123_DATE_TIME

            ).toInstant();

            Duration delay = Duration.between(

                    Instant.now(),

                    retryAt);

            return delay.isNegative()

                    ? Duration.ZERO

                    : delay;

        } catch (DateTimeParseException ignored) {

            return null;
        }
    }

    // Wait Before Retrying

    private void waitBeforeRetry(Duration delay) {

        try {

            Thread.sleep(delay);

        } catch (InterruptedException exception) {

            Thread.currentThread().interrupt();

            throw new AtlasApiException(

                    503,

                    "Atlas API retry was interrupted");
        }
    }
}