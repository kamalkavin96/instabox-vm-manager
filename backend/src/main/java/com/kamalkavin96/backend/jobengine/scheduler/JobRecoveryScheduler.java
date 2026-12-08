package com.kamalkavin96.backend.jobengine.scheduler;

import com.kamalkavin96.backend.jobengine.recovery.JobRecoveryService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.util.concurrent.atomic.AtomicBoolean;

@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnExpression("${job-engine.enabled:true} && "
        + "${job-engine.recovery.enabled:true}")
public class JobRecoveryScheduler {

    private final JobRecoveryService recoveryService;

    private final AtomicBoolean recovering = new AtomicBoolean(false);

    @Scheduled(fixedDelayString = "${job-engine.recovery.interval:15s}", initialDelayString = "10s")
    public void recoverJobs() {

        if (!recovering.compareAndSet(false, true)) {
            return;
        }

        try {

            int recovered = recoveryService.recoverExpiredJobs();

            if (recovered > 0) {

                log.info(
                        "Recovered {} abandoned job executions",
                        recovered);
            }

        } catch (Exception exception) {

            log.error(
                    "Job recovery scan failed",
                    exception);

        } finally {

            recovering.set(false);
        }
    }
}