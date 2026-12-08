package com.kamalkavin96.backend.jobengine.processor;

import com.kamalkavin96.backend.jobengine.concurrency.ActiveJobExecution;
import com.kamalkavin96.backend.jobengine.services.JobRecoveryTransactionService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnExpression("${job-engine.enabled:true} && "
        + "${job-engine.recovery.enabled:true}")
public class JobTimeoutMonitor {

    private final CentralJobProcessor centralJobProcessor;

    private final JobRecoveryTransactionService recoveryService;

    private final JobDispatchSignal dispatchSignal;

    @Scheduled(fixedDelayString = "${job-engine.recovery.timeout-check-interval:2s}", initialDelayString = "5s")
    public void monitorTimeouts() {

        for (ActiveJobExecution execution : centralJobProcessor.getActiveJobs()) {

            if (!execution.isDeadlineExceeded()) {
                continue;
            }

            try {

                execution.interrupt();

                /*
                 * Revoke database ownership and apply
                 * the configured recovery strategy.
                 */
                boolean recovered = recoveryService.recoverTimedOutExecution(
                        execution.claim());

                if (recovered) {

                    log.warn(
                            "Timed-out job recovered: jobId={}, step={}",
                            execution.jobId(),
                            execution.stepName());

                    dispatchSignal.signal(execution.jobId());
                }

            } catch (Exception exception) {

                log.error(
                        "Job timeout recovery failed: jobId={}",
                        execution.jobId(),
                        exception);
            }
        }
    }
}