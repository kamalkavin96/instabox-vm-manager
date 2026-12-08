package com.kamalkavin96.backend.jobengine.processor;

import org.springframework.stereotype.Service;

import com.kamalkavin96.backend.jobengine.core.JobStepResult;
import com.kamalkavin96.backend.jobengine.dto.internal.JobExecutionClaim;
import com.kamalkavin96.backend.jobengine.services.JobExecutionTransactionService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class JobExecutionService {

    private final JobStepExecutor stepExecutor;

    private final JobExecutionTransactionService transactionService;

    public boolean execute(
            JobExecutionClaim claim) {

        log.info(
                "Executing job step: jobId={}, step={}, attempt={}",
                claim.jobId(),
                claim.stepName(),
                claim.attemptNumber());

        // No database transaction during external execution.
        JobStepResult result = stepExecutor.execute(claim);

        // Clear the interrupt temporarily so that the result
        // can be persisted after cooperative cancellation.
        boolean interrupted = Thread.interrupted();

        try {

            boolean persisted = transactionService.complete(
                    claim,
                    result);

            if (!persisted) {

                log.warn(
                        "Execution result not persisted: jobId={}",
                        claim.jobId());

                return false;
            }

            log.info(
                    "Step result persisted: jobId={}, step={}, outcome={}",
                    claim.jobId(),
                    claim.stepName(),
                    result.outcome());

            return switch (result.outcome()) {

                case SUCCESS, SKIPPED, WAITING -> true;

                case RETRY, FAILURE, RECOVERY_REQUIRED -> false;
            };

        } finally {

            if (interrupted) {

                Thread.currentThread().interrupt();
            }
        }
    }
}