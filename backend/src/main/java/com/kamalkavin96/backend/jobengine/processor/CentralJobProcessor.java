package com.kamalkavin96.backend.jobengine.processor;

import com.kamalkavin96.backend.jobengine.concurrency.ActiveJobExecution;
import com.kamalkavin96.backend.jobengine.concurrency.JobConcurrencyManager;
import com.kamalkavin96.backend.jobengine.concurrency.JobExecutionPermit;
import com.kamalkavin96.backend.jobengine.configuration.JobRuntimeConfiguration;
import com.kamalkavin96.backend.jobengine.dto.internal.JobExecutionClaim;
import com.kamalkavin96.backend.jobengine.enums.JobLeaseStatus;
import com.kamalkavin96.backend.jobengine.enums.JobProcessorStatus;
import com.kamalkavin96.backend.jobengine.properties.JobEngineProperties;
import com.kamalkavin96.backend.jobengine.services.JobExecutionLeaseService;
import com.kamalkavin96.backend.jobengine.services.JobProcessorService;
import com.kamalkavin96.backend.jobengine.services.JobRecoveryTransactionService;

import com.kamalkavin96.backend.jobengine.concurrency.JobConcurrencyManager;
import com.kamalkavin96.backend.jobengine.enums.JobProcessorStatus;
import com.kamalkavin96.backend.jobengine.exception.JobEngineException;

import jakarta.annotation.PreDestroy;

import lombok.extern.slf4j.Slf4j;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;

@Slf4j
@Component
@ConditionalOnProperty(prefix = "job-engine", name = "enabled", havingValue = "true", matchIfMissing = true)
public class CentralJobProcessor {

        private final ExecutorService executorService;

        private final JobExecutionService executionService;

        private final JobProcessorService processorService;

        private final JobExecutionLeaseService leaseService;

        private final JobRecoveryTransactionService recoveryService;

        private final JobDispatchSignal dispatchSignal;

        private final JobEngineProperties properties;

        private final AtomicBoolean acceptingJobs = new AtomicBoolean(true);

        private final AtomicBoolean shuttingDown = new AtomicBoolean(false);

        private final Map<String, ActiveJobExecution> activeJobs = new ConcurrentHashMap<>();

        private final JobConcurrencyManager concurrencyManager;

        private final Object lifecycleMonitor = new Object();

        private final AtomicBoolean draining = new AtomicBoolean(false);

        private final JobRuntimeConfiguration runtimeConfiguration;

        public CentralJobProcessor(
                        @Qualifier("centralJobExecutor") ExecutorService executorService,
                        JobExecutionService executionService,
                        JobProcessorService processorService,
                        JobExecutionLeaseService leaseService,
                        JobRecoveryTransactionService recoveryService,
                        JobDispatchSignal dispatchSignal,
                        JobEngineProperties properties,
                        JobConcurrencyManager jobConcurrencyManager,
                        JobRuntimeConfiguration runtimeConfiguration) {

                this.executorService = executorService;
                this.executionService = executionService;
                this.processorService = processorService;
                this.leaseService = leaseService;
                this.recoveryService = recoveryService;
                this.dispatchSignal = dispatchSignal;
                this.properties = properties;
                this.concurrencyManager = jobConcurrencyManager;
                this.runtimeConfiguration = runtimeConfiguration;
        }

        // =========================================================
        // JOB SUBMISSION
        // =========================================================

        public boolean submit(
                        JobExecutionClaim claim,
                        JobExecutionPermit permit) {

                synchronized (lifecycleMonitor) {

                        if (!isAcceptingJobs()) {

                                requeueRejectedExecution(claim, permit);

                                return false;
                        }

                        try {

                                executorService.submit(
                                                () -> execute(claim, permit));

                                return true;

                        } catch (RejectedExecutionException exception) {

                                log.warn(

                                                "Job execution rejected: jobId={}, step={}",

                                                claim.jobId(),

                                                claim.stepName());

                                requeueRejectedExecution(claim, permit);

                                return false;
                        }
                }
        }
        // =========================================================
        // JOB EXECUTION
        // =========================================================

        private void execute(
                        JobExecutionClaim claim,
                        JobExecutionPermit permit) {

                ActiveJobExecution execution = new ActiveJobExecution(
                                claim,
                                Thread.currentThread(),
                                Instant.now());

                boolean registered = false;

                try (permit) {

                        ActiveJobExecution existingExecution = activeJobs.putIfAbsent(
                                        claim.jobId(),
                                        execution);

                        if (existingExecution != null) {

                                log.warn(
                                                "Duplicate local execution prevented: "
                                                                + "jobId={}, step={}",
                                                claim.jobId(),
                                                claim.stepName());

                                /*
                                 * Requeue only if this is a different claim.
                                 * Never revoke the ownership of an identical
                                 * claim that is already executing.
                                 */
                                if (!existingExecution.claim().fencingToken()
                                                .equals(claim.fencingToken())) {

                                        requeueUnstartedExecution(claim);
                                }

                                return;
                        }

                        registered = true;

                        // Validate ownership before invoking the handler.

                        JobLeaseStatus leaseStatus = leaseService.renewLease(claim);

                        if (leaseStatus != JobLeaseStatus.RENEWED) {

                                log.warn(
                                                "Execution rejected because lease is invalid: "
                                                                + "jobId={}, step={}, leaseStatus={}",
                                                claim.jobId(),
                                                claim.stepName(),
                                                leaseStatus);

                                return;
                        }

                        // Check deadline before starting execution.

                        if (execution.isDeadlineExceeded()) {

                                log.warn(
                                                "Execution deadline exceeded before handler "
                                                                + "started: jobId={}, step={}",
                                                claim.jobId(),
                                                claim.stepName());

                                requeueUnstartedExecution(claim);

                                return;
                        }

                        if (Thread.currentThread().isInterrupted()) {

                                log.warn(
                                                "Execution interrupted before handler started: "
                                                                + "jobId={}",
                                                claim.jobId());

                                requeueUnstartedExecution(claim);

                                return;
                        }

                        log.debug(
                                        "Starting job execution: jobId={}, step={}, "
                                                        + "attempt={}, recovering={}, "
                                                        + "activeExecutions={}",
                                        claim.jobId(),
                                        claim.stepName(),
                                        claim.attemptNumber(),
                                        claim.recovering(),
                                        activeJobs.size());

                        /*
                         * External operations execute outside
                         * the database transaction.
                         */

                        boolean successful = executionService.execute(claim);

                        recordExecutionResult(successful);

                        log.debug(
                                        "Job execution finished: jobId={}, step={}, "
                                                        + "successful={}",
                                        claim.jobId(),
                                        claim.stepName(),
                                        successful);

                } catch (Exception exception) {

                        log.error(
                                        "Unexpected job execution error: "
                                                        + "jobId={}, step={}, attempt={}",
                                        claim.jobId(),
                                        claim.stepName(),
                                        claim.attemptNumber(),
                                        exception);

                        /*
                         * Do not blindly requeue here.
                         *
                         * The handler may have already performed an
                         * external operation.
                         *
                         * Expired lease recovery will determine whether
                         * retry, reconciliation or manual recovery is safe.
                         */

                } finally {

                        if (registered) {

                                activeJobs.remove(
                                                claim.jobId(),
                                                execution);
                        }

                        dispatchSignal.signal(claim.jobId());

                        log.trace(
                                        "Execution cleanup completed: "
                                                        + "jobId={}, activeExecutions={}",
                                        claim.jobId(),
                                        activeJobs.size());
                }
        }

        // =========================================================
        // EXECUTION STATISTICS
        // =========================================================

        private void recordExecutionResult(boolean successful) {

                /*
                 * Statistics persistence must not change the outcome
                 * of an already completed job step.
                 */

                boolean interrupted = Thread.interrupted();

                try {

                        processorService.recordExecution(successful);

                } catch (Exception exception) {

                        log.error(
                                        "Unable to update processor execution statistics",
                                        exception);

                } finally {

                        if (interrupted) {

                                Thread.currentThread().interrupt();
                        }
                }
        }

        // =========================================================
        // EXECUTOR REJECTION RECOVERY
        // =========================================================

        private void requeueRejectedExecution(
                        JobExecutionClaim claim,
                        JobExecutionPermit permit) {

                try {

                        requeueUnstartedExecution(claim);

                } finally {

                        permit.close();

                        dispatchSignal.signal(claim.jobId());
                }
        }

        private void requeueUnstartedExecution(
                        JobExecutionClaim claim) {

                /*
                 * Clear interruption temporarily so that the recovery
                 * transaction can acquire a database connection.
                 */

                boolean interrupted = Thread.interrupted();

                try {

                        boolean requeued = recoveryService.requeueUnstartedExecution(
                                        claim);

                        if (requeued) {

                                log.info(
                                                "Unstarted execution recovered: "
                                                                + "jobId={}, step={}, attempt={}",
                                                claim.jobId(),
                                                claim.stepName(),
                                                claim.attemptNumber());
                        }

                } catch (Exception exception) {

                        log.error(
                                        "Unable to requeue unstarted execution: "
                                                        + "jobId={}, step={}",
                                        claim.jobId(),
                                        claim.stepName(),
                                        exception);

                        /*
                         * Expired lease recovery remains the fallback
                         * if the database is temporarily unavailable.
                         */

                } finally {

                        if (interrupted) {

                                Thread.currentThread().interrupt();
                        }
                }
        }

        // =========================================================
        // LEASE MANAGEMENT
        // =========================================================

        public void renewActiveLeases() {

                for (ActiveJobExecution execution : activeJobs.values()) {

                        /*
                         * Ensure the execution is still registered.
                         */

                        if (activeJobs.get(execution.jobId()) != execution) {

                                continue;
                        }

                        /*
                         * Never renew the lease of an execution
                         * whose deadline has already expired.
                         */

                        if (execution.isDeadlineExceeded()) {

                                interruptIfActive(execution);

                                continue;
                        }

                        try {

                                JobLeaseStatus leaseStatus = leaseService.renewLease(
                                                execution.claim());

                                handleLeaseStatus(
                                                execution,
                                                leaseStatus);

                        } catch (Exception exception) {

                                log.error(
                                                "Unable to renew job lease: "
                                                                + "jobId={}, step={}",
                                                execution.jobId(),
                                                execution.stepName(),
                                                exception);

                                /*
                                 * Conservative behavior when database
                                 * ownership cannot be verified.
                                 */

                                interruptIfActive(execution);
                        }
                }
        }

        private void handleLeaseStatus(
                        ActiveJobExecution execution,
                        JobLeaseStatus leaseStatus) {

                switch (leaseStatus) {

                        case RENEWED -> log.trace(
                                        "Job lease renewed: jobId={}, step={}",
                                        execution.jobId(),
                                        execution.stepName());

                        case RELEASED -> log.debug(
                                        "Job lease already released: "
                                                        + "jobId={}, step={}",
                                        execution.jobId(),
                                        execution.stepName());

                        case EXPIRED,
                                        OWNERSHIP_LOST,
                                        JOB_NOT_FOUND -> {

                                if (activeJobs.get(execution.jobId()) == execution) {

                                        log.warn(
                                                        "Job execution ownership lost: "
                                                                        + "jobId={}, step={}, "
                                                                        + "leaseStatus={}",
                                                        execution.jobId(),
                                                        execution.stepName(),
                                                        leaseStatus);

                                        interruptIfActive(execution);
                                }
                        }
                }
        }

        private void interruptIfActive(
                        ActiveJobExecution execution) {

                if (activeJobs.get(execution.jobId()) == execution) {

                        execution.interrupt();
                }
        }

        // =========================================================
        // PROCESSOR STATUS
        // =========================================================

        public boolean isAcceptingJobs() {

                return acceptingJobs.get()

                                && !draining.get()

                                && !shuttingDown.get()

                                && !executorService.isShutdown()

                                && properties.isEnabled()

                                && runtimeConfiguration.isProcessorEnabled()

                                && processorService.isReady();
        }

        public boolean isShuttingDown() {

                return shuttingDown.get();
        }

        public boolean isActive(String jobId) {

                return activeJobs.containsKey(jobId);
        }

        public int getActiveJobCount() {

                return activeJobs.size();
        }

        public List<ActiveJobExecution> getActiveJobs() {

                return List.copyOf(activeJobs.values());
        }

        // =========================================================
        // GRACEFUL SHUTDOWN
        // =========================================================

        @PreDestroy
        public void shutdown() {

                if (!shuttingDown.compareAndSet(false, true)) {

                        return;
                }

                acceptingJobs.set(false);

                long shutdownTimeout = Math.max(
                                1L,
                                properties.getProcessor()
                                                .getShutdownTimeout()
                                                .toMillis());

                log.info(
                                "Central job processor shutdown initiated: "
                                                + "activeExecutions={}, timeoutMs={}",
                                activeJobs.size(),
                                shutdownTimeout);

                updateProcessorStatus(
                                JobProcessorStatus.STOPPING);

                executorService.shutdown();

                boolean terminated = false;
                boolean interrupted = false;

                try {

                        terminated = executorService.awaitTermination(
                                        shutdownTimeout,
                                        TimeUnit.MILLISECONDS);

                        if (!terminated) {

                                log.warn(
                                                "Graceful shutdown timeout exceeded: "
                                                                + "activeExecutions={}",
                                                activeJobs.size());

                                interruptActiveExecutions();

                                executorService.shutdownNow();

                                terminated = executorService.awaitTermination(
                                                5000,
                                                TimeUnit.MILLISECONDS);
                        }

                } catch (InterruptedException exception) {

                        interrupted = true;

                        log.warn(
                                        "Processor shutdown interrupted");

                        interruptActiveExecutions();

                        executorService.shutdownNow();

                } finally {

                        terminated = terminated
                                        || executorService.isTerminated();

                        if (terminated) {

                                updateProcessorStatus(
                                                JobProcessorStatus.STOPPED);

                                log.info(
                                                "Central job processor stopped successfully");

                        } else {

                                /*
                                 * Keep STOPPING status.
                                 *
                                 * The processor recovery scheduler will mark
                                 * this processor OFFLINE when its heartbeat
                                 * expires.
                                 *
                                 * Abandoned jobs will be recovered when
                                 * their execution leases expire.
                                 */

                                log.warn(
                                                "Processor stopped waiting for executions: "
                                                                + "remainingExecutions={}",
                                                activeJobs.size());
                        }

                        if (interrupted) {

                                Thread.currentThread().interrupt();
                        }
                }
        }

        private void interruptActiveExecutions() {

                for (ActiveJobExecution execution : activeJobs.values()) {

                        log.warn(
                                        "Interrupting active execution: "
                                                        + "jobId={}, step={}",
                                        execution.jobId(),
                                        execution.stepName());

                        interruptIfActive(execution);
                }
        }

        private void updateProcessorStatus(
                        JobProcessorStatus status) {

                try {

                        if (processorService.isReady()) {

                                processorService.updateStatus(status);
                        }

                } catch (Exception exception) {

                        log.error(
                                        "Unable to update processor status: status={}",
                                        status,
                                        exception);
                }
        }

        public JobProcessorStatus pause() {

                synchronized (lifecycleMonitor) {

                        validateProcessorControl();

                        JobProcessorStatus previousStatus = processorService.getCurrentStatus();

                        if (previousStatus == JobProcessorStatus.PAUSED) {
                                return previousStatus;
                        }

                        if (previousStatus != JobProcessorStatus.RUNNING
                                        && previousStatus != JobProcessorStatus.DRAINING) {

                                throw new JobEngineException(

                                                "INVALID_PROCESSOR_STATE",

                                                "Cannot pause processor in state: "
                                                                + previousStatus);
                        }

                        boolean previouslyAccepting = acceptingJobs.get();

                        boolean previouslyDraining = draining.get();

                        acceptingJobs.set(false);
                        draining.set(false);

                        try {

                                processorService.updateStatus(
                                                JobProcessorStatus.PAUSED);

                        } catch (RuntimeException exception) {

                                acceptingJobs.set(previouslyAccepting);
                                draining.set(previouslyDraining);

                                throw exception;
                        }

                        log.info(
                                        "Job processor paused: processorId={}",
                                        processorService.getProcessorId());

                        return previousStatus;
                }
        }

        public JobProcessorStatus resume() {

                synchronized (lifecycleMonitor) {

                        validateProcessorControl();

                        if (!properties.isEnabled()
                                        || !runtimeConfiguration.isProcessorEnabled()) {

                                throw new JobEngineException(

                                                "JOB_ENGINE_DISABLED",

                                                "Job processor is disabled by runtime configuration");
                        }

                        JobProcessorStatus previousStatus = processorService.getCurrentStatus();

                        if (previousStatus != JobProcessorStatus.RUNNING
                                        && previousStatus != JobProcessorStatus.PAUSED
                                        && previousStatus != JobProcessorStatus.DRAINING) {

                                throw new JobEngineException(

                                                "INVALID_PROCESSOR_STATE",

                                                "Cannot resume processor in state: "
                                                                + previousStatus);
                        }

                        processorService.updateStatus(
                                        JobProcessorStatus.RUNNING);

                        draining.set(false);

                        acceptingJobs.set(true);

                        dispatchSignal.signal();

                        log.info(
                                        "Job processor resumed: processorId={}",
                                        processorService.getProcessorId());

                        return previousStatus;
                }
        }

        public JobProcessorStatus drain() {

                synchronized (lifecycleMonitor) {

                        validateProcessorControl();

                        JobProcessorStatus previousStatus = processorService.getCurrentStatus();

                        if (previousStatus == JobProcessorStatus.PAUSED
                                        || previousStatus == JobProcessorStatus.DRAINING) {

                                return previousStatus;
                        }

                        if (previousStatus != JobProcessorStatus.RUNNING) {

                                throw new JobEngineException(

                                                "INVALID_PROCESSOR_STATE",

                                                "Cannot drain processor in state: "
                                                                + previousStatus);
                        }

                        boolean previouslyAccepting = acceptingJobs.get();

                        acceptingJobs.set(false);

                        draining.set(true);

                        try {

                                processorService.updateStatus(
                                                JobProcessorStatus.DRAINING);

                        } catch (RuntimeException exception) {

                                acceptingJobs.set(previouslyAccepting);
                                draining.set(false);

                                throw exception;
                        }

                        log.info(

                                        "Job processor draining: "
                                                        + "processorId={}, activeExecutions={}",

                                        processorService.getProcessorId(),

                                        concurrencyManager.getActiveExecutions());

                        checkDrainCompletion();

                        return previousStatus;
                }
        }

        public void checkDrainCompletion() {

                synchronized (lifecycleMonitor) {

                        if (!draining.get()
                                        || shuttingDown.get()) {

                                return;
                        }

                        if (concurrencyManager.getActiveExecutions() > 0
                                        || !activeJobs.isEmpty()) {

                                return;
                        }

                        processorService.updateStatus(
                                        JobProcessorStatus.PAUSED);

                        draining.set(false);

                        acceptingJobs.set(false);

                        log.info(

                                        "Job processor drain completed: processorId={}",

                                        processorService.getProcessorId());
                }
        }

        private void validateProcessorControl() {

                if (!processorService.isReady()) {

                        throw new JobEngineException(

                                        "PROCESSOR_NOT_READY",

                                        "Job processor registration is incomplete");
                }

                if (shuttingDown.get()
                                || executorService.isShutdown()) {

                        throw new JobEngineException(

                                        "PROCESSOR_SHUTTING_DOWN",

                                        "Job processor is shutting down");
                }
        }

        public boolean isDraining() {

                return draining.get();
        }

        public boolean isPaused() {

                return processorService.isReady()
                                && processorService.getCurrentStatus() == JobProcessorStatus.PAUSED;
        }

}