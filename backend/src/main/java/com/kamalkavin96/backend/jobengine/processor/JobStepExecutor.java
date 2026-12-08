package com.kamalkavin96.backend.jobengine.processor;

import com.kamalkavin96.backend.jobengine.core.JobContext;
import com.kamalkavin96.backend.jobengine.core.JobDefinition;
import com.kamalkavin96.backend.jobengine.core.JobStepDefinition;
import com.kamalkavin96.backend.jobengine.core.JobStepResult;
import com.kamalkavin96.backend.jobengine.dto.internal.JobExecutionClaim;
import com.kamalkavin96.backend.jobengine.enums.JobRecoveryStrategy;
import com.kamalkavin96.backend.jobengine.exception.NonRetryableJobException;
import com.kamalkavin96.backend.jobengine.exception.RetryableJobException;
import com.kamalkavin96.backend.jobengine.registry.JobHandlerRegistry;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.stereotype.Component;

import java.time.Instant;

@Slf4j
@Component
@RequiredArgsConstructor
public class JobStepExecutor {

        private final JobHandlerRegistry handlerRegistry;
        private final JobContextFactory contextFactory;

        // =========================================================
        // EXECUTE STEP
        // =========================================================

        public JobStepResult execute(
                        JobExecutionClaim claim) {

                try {

                        if (isInterruptedOrExpired(claim)) {

                                return JobStepResult.recoveryRequired(
                                                "Execution interrupted or deadline exceeded");
                        }

                        JobDefinition definition = handlerRegistry
                                        .getDefinition(
                                                        claim.jobType(),
                                                        claim.jobVersion());

                        JobStepDefinition stepDefinition = definition.getStep(claim.stepName());

                        JobContext context = contextFactory.create(claim);

                        JobStepResult result;

                        if (claim.recovering()) {

                                log.info(
                                                "Executing recovery handler: "
                                                                + "jobId={}, step={}, attempt={}",
                                                claim.jobId(),
                                                claim.stepName(),
                                                claim.attemptNumber());

                                context.logger().info(
                                                "Starting recovery execution");

                                result = stepDefinition.handler()
                                                .recover(context);

                        } else {

                                log.debug(
                                                "Executing normal handler: "
                                                                + "jobId={}, step={}, attempt={}",
                                                claim.jobId(),
                                                claim.stepName(),
                                                claim.attemptNumber());

                                result = stepDefinition.handler()
                                                .execute(context);
                        }

                        if (result == null) {

                                return JobStepResult.recoveryRequired(
                                                "Job handler returned a null result");
                        }

                        if (isInterruptedOrExpired(claim)) {

                                /*
                                 * Preserve external operation information
                                 * returned by the handler.
                                 */

                                return JobStepResult.builder()
                                                .outcome(
                                                                com.kamalkavin96.backend.jobengine.enums.JobStepOutcome.RECOVERY_REQUIRED)
                                                .output(result.output())
                                                .stateUpdates(result.stateUpdates())
                                                .externalOperationId(
                                                                result.externalOperationId())
                                                .errorCode("EXECUTION_TIMEOUT")
                                                .message(
                                                                "Handler completed after its deadline "
                                                                                + "or was interrupted")
                                                .build();
                        }

                        return result;

                } catch (InterruptedException exception) {

                        Thread.currentThread().interrupt();

                        log.warn(
                                        "Job execution interrupted: jobId={}, step={}",
                                        claim.jobId(),
                                        claim.stepName());

                        return JobStepResult.recoveryRequired(
                                        "Job execution was interrupted");

                } catch (RetryableJobException exception) {

                        return handleRetryableException(
                                        claim,
                                        exception);

                } catch (NonRetryableJobException exception) {

                        return handleNonRetryableException(
                                        claim,
                                        exception);

                } catch (Exception exception) {

                        return handleUnexpectedException(
                                        claim,
                                        exception);
                }
        }

        // =========================================================
        // RETRYABLE EXCEPTION
        // =========================================================

        private JobStepResult handleRetryableException(
                        JobExecutionClaim claim,
                        RetryableJobException exception) {

                log.warn(
                                "Retryable execution error: "
                                                + "jobId={}, step={}, message={}",
                                claim.jobId(),
                                claim.stepName(),
                                exception.getMessage());

                if (isInterruptedOrExpired(claim)) {

                        return JobStepResult.recoveryRequired(
                                        "Retryable error occurred after execution timeout");
                }

                /*
                 * A recovery retry must invoke recover() again.
                 * It must not revert to normal execute().
                 */

                if (claim.recovering()
                                || claim.recoveryStrategy() == JobRecoveryStrategy.RETRY_SAFE) {

                        if (exception.getRetryAfter() != null) {

                                return JobStepResult.retry(
                                                exception.getRetryAfter(),
                                                safeMessage(exception));
                        }

                        return JobStepResult.retry(
                                        safeMessage(exception));
                }

                return JobStepResult.recoveryRequired(
                                safeMessage(exception));
        }

        // =========================================================
        // NON-RETRYABLE EXCEPTION
        // =========================================================

        private JobStepResult handleNonRetryableException(
                        JobExecutionClaim claim,
                        NonRetryableJobException exception) {

                log.warn(
                                "Non-retryable execution error: "
                                                + "jobId={}, step={}, message={}",
                                claim.jobId(),
                                claim.stepName(),
                                exception.getMessage());

                if (isInterruptedOrExpired(claim)
                                || claim.recovering()
                                || claim.recoveryStrategy() != JobRecoveryStrategy.RETRY_SAFE) {

                        return JobStepResult.recoveryRequired(
                                        safeMessage(exception));
                }

                /*
                 * Handler contract:
                 * NonRetryableJobException must indicate a known,
                 * definitive failure with no uncertain external effect.
                 */

                return JobStepResult.failure(
                                exception.getErrorCode(),
                                safeMessage(exception));
        }

        // =========================================================
        // UNEXPECTED EXCEPTION
        // =========================================================

        private JobStepResult handleUnexpectedException(
                        JobExecutionClaim claim,
                        Exception exception) {

                log.error(
                                "Unexpected execution error: "
                                                + "jobId={}, step={}, attempt={}",
                                claim.jobId(),
                                claim.stepName(),
                                claim.attemptNumber(),
                                exception);

                if (isInterruptedOrExpired(claim)) {

                        return JobStepResult.recoveryRequired(
                                        safeMessage(exception));
                }

                if (claim.recovering()) {

                        return JobStepResult.retry(
                                        safeMessage(exception));
                }

                if (claim.recoveryStrategy() == JobRecoveryStrategy.RETRY_SAFE) {

                        return JobStepResult.retry(
                                        safeMessage(exception));
                }

                return JobStepResult.recoveryRequired(
                                safeMessage(exception));
        }

        // =========================================================
        // UTILITIES
        // =========================================================

        private boolean isInterruptedOrExpired(
                        JobExecutionClaim claim) {

                return Thread.currentThread().isInterrupted()
                                || (claim.deadline() != null
                                                && !Instant.now()
                                                                .isBefore(claim.deadline()));
        }

        private String safeMessage(Throwable exception) {

                String message = exception.getMessage();

                if (message == null || message.isBlank()) {

                        return exception.getClass().getSimpleName();
                }

                return message.length() > 4000
                                ? message.substring(0, 4000)
                                : message;
        }
}