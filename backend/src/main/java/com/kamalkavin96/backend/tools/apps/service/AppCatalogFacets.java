package com.kamalkavin96.backend.tools.apps.service;

import com.kamalkavin96.backend.tools.apps.dto.AppFilterOption;
import java.util.*;

/** Aggregates DB grouped rows, not paginated apps or full entities. */
public final class AppCatalogFacets {
    private AppCatalogFacets() {}

    private static final class Count {
        String label;
        long count;
        Count(String label) { this.label = label; }
        void add(String spelling, long amount) {
            if (spelling.compareTo(label) < 0) label = spelling;
            count += amount;
        }
    }

    private static String key(String value) {
        return value.toLowerCase(Locale.ROOT);
    }

    private static void add(Map<String, Count> counts, String value, long amount) {
        if (value.isBlank()) return;
        counts.computeIfAbsent(key(value), ignored -> new Count(value)).add(value, amount);
    }

    public static List<AppFilterOption> values(List<Object[]> rows) {
        Map<String, Count> counts = new TreeMap<>();
        for (Object[] row : rows) {
            if (row[0] instanceof String value) add(counts, value, ((Number)row[1]).longValue());
        }
        return options(counts);
    }

    public static List<AppFilterOption> tags(List<Object[]> rows) {
        Map<String, Count> counts = new TreeMap<>();
        for (Object[] row : rows) {
            if (!(row[0] instanceof String csv)) continue;
            long amount = ((Number)row[1]).longValue();
            // A single app can contain legacy case variants (e.g. Git and git).
            // Count the app once per normalized tag, not once per spelling.
            Map<String, String> distinct = new TreeMap<>();
            for (String tag : csv.split(",", -1)) {
                if (!tag.isBlank()) distinct.merge(key(tag), tag,
                    (a, b) -> a.compareTo(b) <= 0 ? a : b);
            }
            distinct.values().forEach(tag -> add(counts, tag, amount));
        }
        return options(counts);
    }

    private static List<AppFilterOption> options(Map<String, Count> counts) {
        return counts.entrySet().stream().map(e ->
            new AppFilterOption(e.getKey(), e.getValue().label, e.getValue().count)).toList();
    }

    public static String exactValue(String input, int max, String label) {
        return key(ToolAppValidation.text(input, max, label, false));
    }

    /** SQL LIKE pattern matching a whole comma-delimited tag, with literal wildcards. */
    public static String tagPattern(String input) {
        String value = ToolAppValidation.text(input, 48, "Tag", false);
        if (value.contains(",") || value.contains("\n") || value.contains("\r")) {
            throw new IllegalArgumentException("Choose one tag at a time.");
        }
        if (value.isEmpty()) return "";
        return "%," + key(value).replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + ",%";
    }
}
