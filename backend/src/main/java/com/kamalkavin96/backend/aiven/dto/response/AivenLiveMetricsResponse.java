package com.kamalkavin96.backend.aiven.dto.response;

import java.time.Instant;
import java.util.List;

public record AivenLiveMetricsResponse(
        String period, Instant fetchedAt, List<Metric> metrics, List<String> unreadableMetrics) {
    public record Metric(String key, List<Series> series) {}
    public record Series(String label, List<Point> points) {}
    // Epoch milliseconds for precise and portable chart rendering.
    public record Point(long timestamp, Double value) {}
}
