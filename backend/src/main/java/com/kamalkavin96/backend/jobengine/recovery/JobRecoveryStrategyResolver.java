package com.kamalkavin96.backend.jobengine.recovery;

import com.kamalkavin96.backend.jobengine.entity.JobStepEntity;
import com.kamalkavin96.backend.jobengine.enums.JobRecoveryStrategy;
import com.kamalkavin96.backend.jobengine.properties.JobEngineProperties;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Component;

import java.time.Instant;

@Component
@RequiredArgsConstructor
public class JobRecoveryStrategyResolver {

    private final JobEngineProperties properties;

    public JobRecoveryDecision resolve(
            JobStepEntity step,
            String reason
    ) {

        int recoveryCount = step.getRecoveryCount() == null
                ? 0
                : step.getRecoveryCount();

        if (recoveryCount >= properties.getRecovery()
                .getMaxRecoveryAttempts()) {

            return JobRecoveryDecision.manual(
                    "RECOVERY_ATTEMPTS_EXHAUSTED",
                    "Maximum automatic recovery attempts exceeded"
            );
        }

        JobRecoveryStrategy strategy =
                step.getRecoveryStrategy();

        if (strategy == null) {
            strategy = JobRecoveryStrategy.MANUAL;
        }

        Instant nextExecutionAt = Instant.now()
                .plus(properties.getRecovery().getRecoveryDelay());

        /*
         * Once reconciliation is required, never fall back
         * to normal execution automatically.
         */
        if (Boolean.TRUE.equals(step.getRecoveryPending())) {

            if (strategy != JobRecoveryStrategy.RECONCILE) {
                return JobRecoveryDecision.manual(
                        "INVALID_RECOVERY_STATE",
                        "Unexpected pending reconciliation state"
                );
            }

            return JobRecoveryDecision.reconcile(
                    nextExecutionAt,
                    reason
            );
        }

        return switch (strategy) {

            case RETRY_SAFE -> JobRecoveryDecision.retry(
                    nextExecutionAt,
                    reason
            );

            case RECONCILE -> JobRecoveryDecision.reconcile(
                    nextExecutionAt,
                    reason
            );

            case MANUAL -> JobRecoveryDecision.manual(
                    "MANUAL_RECOVERY_REQUIRED",
                    reason
            );
        };
    }
}