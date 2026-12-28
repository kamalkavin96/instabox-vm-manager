package com.kamalkavin96.backend.jobs.service;

import java.time.Instant;
import java.util.Map;
import java.util.List;
import java.util.function.BooleanSupplier;

/** Add another Spring bean to register a new provider or another job for the same provider. */
public interface ProviderJobProcessor {
    String provider();
    String jobKey();
    Map<String, Object> defaults();
    default String id() { return provider() + ":" + jobKey(); }

    /** Declarative form fields. Only declared, non-secret configuration is returned to clients. */
    enum FieldType { TEXT, INTEGER, BOOLEAN, DURATION_MINUTES, DURATION_SECONDS }
    record Field(String key, String label, String description, FieldType type, Integer min, Integer max) {}
    record Definition(String name, String description, boolean configurable, String targetPanel, List<Field> fields) {
        public Definition { fields = List.copyOf(fields); }
    }

    default Definition definition() {
        return new Definition(jobKey(), "Configuration is not registered for this job.", false, null, List.of());
    }

    /** Convert persisted configuration to its current schema; do not expose credentials. */
    default Map<String, Object> effectiveConfig(Map<String, Object> stored) { return Map.copyOf(stored); }

    /** Each configurable processor must validate and normalize its own request. */
    default Map<String, Object> validateConfig(Map<String, Object> requested) {
        throw new IllegalArgumentException("Configuration is not registered for this job");
    }

    /** Called in the committed configuration transaction, after the job row is locked. */
    default void configurationChanged(boolean enabled) {}

    /** active() renews and checks the durable lease and configuration revision.
     * Check before each remote mutation; never hold a transaction across an entire batch.
     */
    Result run(Context context);
    record Context(String jobId, long configRevision, Map<String, Object> config, BooleanSupplier lease) {
        public boolean active() { return lease.getAsBoolean(); }
    }
    record Result(Instant nextRunAt, int processedCount) {}
}
