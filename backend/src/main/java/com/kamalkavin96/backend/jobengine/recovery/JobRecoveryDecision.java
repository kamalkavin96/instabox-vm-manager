package com.kamalkavin96.backend.jobengine.recovery;

import java.time.Instant;

public record JobRecoveryDecision(
        boolean automaticallyRecoverable,
        boolean reconciliationRequired,
        Instant nextExecutionAt,
        String errorCode,
        String reason) {

    public static JobRecoveryDecision retry(
            Instant nextExecutionAt,
            String reason) {
        return new JobRecoveryDecision(
                true,
                false,
                nextExecutionAt,
                "JOB_RECOVERY_RETRY",
                reason);
    }

    public static JobRecoveryDecision reconcile(
            Instant nextExecutionAt,
            String reason) {
        return new JobRecoveryDecision(
                true,
                true,
                nextExecutionAt,
                "JOB_RECOVERY_RECONCILE",
                reason);
    }

    public static JobRecoveryDecision manual(
            String errorCode,
            String reason) {
        return new JobRecoveryDecision(
                false,
                false,
                null,
                errorCode,
                reason);
    }
}