package com.kamalkavin96.backend.instabox.ports.cleanup;

public record PortCleanupResult(String outcome, Integer status, String message, String reviewToken) {
    public static PortCleanupResult of(String outcome, Integer status, String message) {
        return new PortCleanupResult(outcome, status, message, null);
    }
}
