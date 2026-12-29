package com.kamalkavin96.schedular.jobs.service;

import java.time.Instant;
import java.util.Map;
import java.util.function.BooleanSupplier;

/** Runtime extension, registered only in the scheduler service. */
public interface ProviderJobProcessor extends ProviderJobDefinition {
    /** active() renews and checks the durable lease and configuration revision.
     * Check before each remote mutation; never hold a transaction across an entire batch.
     */
    Result run(Context context);
    record Context(String jobId, long configRevision, Map<String, Object> config, BooleanSupplier lease) {
        public boolean active() { return lease.getAsBoolean(); }
    }
    record Result(Instant nextRunAt, int processedCount) {}
}
