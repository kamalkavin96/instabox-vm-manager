package com.kamalkavin96.backend.mongodb.atlas.exception;

import lombok.Getter;

import org.springframework.http.HttpStatus;

@Getter
public class AtlasApiException extends AtlasException {

    private final int upstreamStatus;

    private final String retryAfter;

    public AtlasApiException(

            int upstreamStatus,

            String message) {

        this(
                upstreamStatus,
                message,
                null,
                null);
    }

    public AtlasApiException(

            int upstreamStatus,

            String message,

            Throwable cause) {

        this(
                upstreamStatus,
                message,
                null,
                cause);
    }

    public AtlasApiException(

            int upstreamStatus,

            String message,

            String retryAfter,

            Throwable cause) {

        super(

                "ATLAS_API_ERROR",

                message,

                resolveHttpStatus(upstreamStatus),

                cause);

        this.upstreamStatus = upstreamStatus;

        this.retryAfter = retryAfter;
    }

    // Resolve Cloud Manager HTTP Status

    private static HttpStatus resolveHttpStatus(
            int upstreamStatus) {

        return switch (upstreamStatus) {

            case 400 -> HttpStatus.BAD_REQUEST;

            case 401, 403 -> HttpStatus.FORBIDDEN;

            case 404 -> HttpStatus.NOT_FOUND;

            case 409 -> HttpStatus.CONFLICT;

            case 422 -> HttpStatus.UNPROCESSABLE_ENTITY;

            case 429 -> HttpStatus.TOO_MANY_REQUESTS;

            case 503 -> HttpStatus.SERVICE_UNAVAILABLE;

            case 504 -> HttpStatus.GATEWAY_TIMEOUT;

            default -> HttpStatus.BAD_GATEWAY;
        };
    }
}