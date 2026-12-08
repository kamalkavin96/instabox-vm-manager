package com.kamalkavin96.backend.jobengine.scheduler;

import java.util.concurrent.atomic.AtomicBoolean;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.jobengine.processor.CentralJobProcessor;
import com.kamalkavin96.backend.jobengine.processor.JobDispatchSignal;
import com.kamalkavin96.backend.jobengine.processor.JobDispatcher;
import com.kamalkavin96.backend.jobengine.services.JobProcessorService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(prefix = "job-engine", name = "enabled", havingValue = "true")
public class JobDispatchScheduler {

    private final JobDispatcher dispatcher;

    private final JobDispatchSignal dispatchSignal;

    private final CentralJobProcessor centralProcessor;

    private final JobProcessorService processorService;

    private final AtomicBoolean dispatching = new AtomicBoolean(false);

    // *********************************************
    // Central Job Dispatch
    // *********************************************

    @Scheduled(fixedDelayString = "${job-engine.processor.dispatch-interval:1s}",

            initialDelayString = "3s")
    public void dispatchJobs() {

        if (!processorService.isReady()) {
            return;
        }

        if (!centralProcessor.isAcceptingJobs()) {
            return;
        }

        if (!dispatching.compareAndSet(false, true)) {
            return;
        }

        try {

            dispatchSignal.consumeSignal();

            dispatcher.dispatch();

        } finally {

            dispatching.set(false);
        }
    }
    // *********************************************
    // Active Job Lease Renewal
    // *********************************************

    @Scheduled(fixedDelayString = "${job-engine.processor.heartbeat-interval:10s}", initialDelayString = "5s")
    public void renewJobLeases() {

        if (!processorService.isReady()) {
            return;
        }

        centralProcessor.renewActiveLeases();
    }

    // *********************************************
    // Processor Heartbeat
    // *********************************************

    @Scheduled(fixedDelayString = "${job-engine.processor.heartbeat-interval:10s}", initialDelayString = "5s")
    public void processorHeartbeat() {

        if (!processorService.isReady()) {
            return;
        }

        try {

            processorService.heartbeat();

        } catch (Exception exception) {

            log.error(
                    "Processor heartbeat failed",
                    exception);
        }
    }

    @Scheduled(fixedDelayString = "${job-engine.processor.drain-check-interval:1s}",

            initialDelayString = "5s")
    public void checkProcessorDrain() {

        if (!processorService.isReady()) {
            return;
        }

        if (!centralProcessor.isDraining()) {
            return;
        }

        centralProcessor.checkDrainCompletion();
    }
}