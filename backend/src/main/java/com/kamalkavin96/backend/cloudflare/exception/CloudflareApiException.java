package com.kamalkavin96.backend.cloudflare.exception;

import lombok.Getter;

@Getter
public class CloudflareApiException extends RuntimeException {

    private final int statusCode;

    private final String responseBody;

    public CloudflareApiException(
            int statusCode,
            String responseBody) {

        super("Cloudflare API request failed: " + statusCode);

        this.statusCode = statusCode;
        this.responseBody = responseBody;
    }
}