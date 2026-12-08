package com.kamalkavin96.backend.jobengine.scheduler;

import com.kamalkavin96.backend.jobengine.services.JobProcessorService;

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
public class JobProcessorRecoveryScheduler {

    private final JobProcessorService processorService;

    @Scheduled(fixedDelayString = "${job-engine.recovery.processor-check-interval:30s}", initialDelayString = "15s")
    public void detectOfflineProcessors() {

        try {

            for (String processorId : processorService.findOfflineProcessorCandidates()) {

                if (processorService.markProcessorOffline(processorId)) {

                    log.warn(
                            "Job processor marked OFFLINE: processorId={}",
                            processorId);
                }
            }

        } catch (Exception exception) {

            log.error(
                    "Processor recovery scan failed",
                    exception);
        }
    }
}