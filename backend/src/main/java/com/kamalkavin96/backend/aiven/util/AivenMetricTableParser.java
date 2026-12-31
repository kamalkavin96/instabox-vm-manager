package com.kamalkavin96.backend.aiven.util;

import com.kamalkavin96.backend.aiven.dto.response.AivenLiveMetricsResponse;
import com.kamalkavin96.backend.aiven.dto.response.AivenLiveMetricsResponse.Metric;
import com.kamalkavin96.backend.aiven.dto.response.AivenLiveMetricsResponse.Series;
import com.kamalkavin96.backend.aiven.dto.response.AivenLiveMetricsResponse.Point;
import tools.jackson.databind.JsonNode;

import java.time.*;
import java.util.*;
import java.util.regex.Pattern;

/**
 * Read Google-chart-compatible metrics. Only known numeric metrics, labels and timestamps
 * reach the browser. Never forward a full provider response or any credentials.
 */
public final class AivenMetricTableParser {
    public static final List<String> KEYS = List.of(
            "cpu_usage", "mem_usage", "disk_usage", "net_receive", "net_send",
            "disk_ioread", "disk_iowrites", "disk_iowrite", "load_average");
    private static final Set<String> PERCENT = Set.of("cpu_usage", "mem_usage", "disk_usage");
    private static final Pattern GOOGLE_DATE = Pattern.compile(
            "Date\\(\\s*(\\d{4})\\s*,\\s*(\\d{1,2})\\s*,\\s*(\\d{1,2})(?:\\s*,\\s*(\\d{1,2})(?:\\s*,\\s*(\\d{1,2})(?:\\s*,\\s*(\\d{1,2})(?:\\s*,\\s*(\\d{1,3}))?)?)?)?\\s*\\)");
    private AivenMetricTableParser() {}

    public static AivenLiveMetricsResponse parse(String period, JsonNode metrics, Instant fetchedAt) {
        List<Metric> parsed = new ArrayList<>();
        List<String> unreadable = new ArrayList<>();
        for (String key : KEYS) {
            JsonNode value = metrics.path(key);
            if (value.isMissingNode() || value.isNull()) continue;
            var table = value.path("data").isObject() ? value.path("data") : value;
            var cols = table.path("cols");
            var rows = table.path("rows");
            if (!cols.isArray() || !rows.isArray() || cols.size() < 2 || cols.size() > 256) {
                unreadable.add(key);
                continue;
            }

            List<Series> series = new ArrayList<>();
            int timeIndex = 0;
            for (int i = 0; i < cols.size(); i++) {
                String type = cols.path(i).path("type").asText();
                if ("date".equals(type) || "datetime".equals(type)) {
                    timeIndex = i;
                    break;
                }
            }
            // Keep each provider column separate; never average nodes or convert missing values to zero.
            for (int i = 0; i < cols.size(); i++) {
                if (i == timeIndex) continue;
                var col = cols.path(i);
                String type = col.path("type").asText();
                if (!"number".equals(type) && !type.isEmpty()) continue;
                if (!col.path("role").asText().isBlank()) continue;
                String label = col.path("label").asText();
                if (label.isBlank()) label = col.path("id").asText();
                if (label.isBlank()) label = "Series " + i;
                // Node names may contain spaces, punctuation and role suffixes, not URLs or credentials.
                if (!label.matches("[A-Za-z0-9._ ():/-]{1,180}") || label.contains("://")) label = "Series " + i;
                TreeMap<Long, Double> samples = new TreeMap<>();
                int accepted = 0;
                for (JsonNode row : rows) {
                    var cells = row.isArray() ? row : row.path("c");
                    if (!cells.isArray()) continue;
                    Long time = timestamp(cell(cells, timeIndex));
                    if (time == null || time < 946684800000L || time > fetchedAt.toEpochMilli() + 300000L) continue;
                    JsonNode v = cell(cells, i);
                    Double number = v.isNumber() ? v.doubleValue() : null;
                    if (number != null && (!Double.isFinite(number) || number < 0
                            || (PERCENT.contains(key) && number > 100))) number = null;
                    if (number != null) accepted++;
                    samples.put(time, number);
                }
                if (accepted > 0) {
                    // Aiven's standard ranges produce hundreds of samples, not millions.
                    var points = samples.entrySet().stream()
                            .skip(Math.max(0, samples.size() - 5000L))
                            .map(entry -> new Point(entry.getKey(), entry.getValue())).toList();
                    series.add(new Series(label, points));
                }
            }
            if (!series.isEmpty()) parsed.add(new Metric(key, List.copyOf(series)));
            else if (rows.size() > 0) unreadable.add(key);
        }
        return new AivenLiveMetricsResponse(period, fetchedAt, List.copyOf(parsed), List.copyOf(unreadable));
    }

    private static JsonNode cell(JsonNode cells, int index) {
        var value = cells.path(index);
        return value.isObject() ? value.path("v") : value;
    }

    static Long timestamp(JsonNode node) {
        if (node.isIntegralNumber()) {
            long value = node.longValue();
            // Unix seconds or milliseconds. A sane-time check is applied by caller.
            if (value > 0 && value < 10_000_000_000L) return value * 1000;
            return value;
        }
        if (!node.isTextual()) return null;
        String s = node.asText();
        try { return Instant.parse(s).toEpochMilli(); } catch (DateTimeException ignored) {}
        try { return OffsetDateTime.parse(s).toInstant().toEpochMilli(); } catch (DateTimeException ignored) {}
        var match = GOOGLE_DATE.matcher(s);
        if (match.matches()) {
            try {
                int year = Integer.parseInt(match.group(1));
                int month = Integer.parseInt(match.group(2)) + 1; // Google/JS month is zero-based
                return LocalDateTime.of(year, month, group(match, 3), group(match, 4),
                        group(match, 5), group(match, 6), group(match, 7) * 1_000_000)
                        .toInstant(ZoneOffset.UTC).toEpochMilli();
            } catch (DateTimeException | NumberFormatException ignored) { return null; }
        }
        return null;
    }

    private static int group(java.util.regex.Matcher m, int pos) {
        return m.group(pos) == null ? 0 : Integer.parseInt(m.group(pos));
    }
}
