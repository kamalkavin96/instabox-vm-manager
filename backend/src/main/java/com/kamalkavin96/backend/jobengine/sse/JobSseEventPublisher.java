package com.kamalkavin96.backend.jobengine.sse;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.jobengine.dto.internal.JobSseEvent;
import com.kamalkavin96.backend.jobengine.entity.JobEntity;
import com.kamalkavin96.backend.jobengine.entity.JobStepEntity;
import com.kamalkavin96.backend.jobengine.enums.JobSseEventType;
import com.kamalkavin96.backend.jobengine.properties.JobEngineProperties;
import com.kamalkavin96.backend.jobengine.properties.JobSseProperties;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
@RequiredArgsConstructor
public class JobSseEventPublisher {

    private final ApplicationEventPublisher eventPublisher;

    private final JobEngineProperties engineProperties;

    private final JobSseProperties sseProperties;

    // =====================================================
    // PUBLISH GENERIC EVENT
    // =====================================================

    public void publish(

            JobSseEventType eventType,

            String jobId,

            String provider,

            String stepName,

            String processorId,

            Object data) {

        if (!engineProperties.isEnabled()
                || !sseProperties.isEnabled()) {

            return;
        }

        if (eventType == JobSseEventType.JOB_LOG_CREATED
                && !sseProperties.isLogsEnabled()) {

            return;
        }

        JobSseEvent event = JobSseEvent.builder()

                .eventId(generateEventId())

                .eventType(eventType)

                .jobId(jobId)

                .provider(provider)

                .stepName(stepName)

                .processorId(processorId)

                .data(data)

                .timestamp(Instant.now())

                .build();

        try {

            eventPublisher.publishEvent(event);

        } catch (RuntimeException exception) {

            log.warn(

                    "Unable to publish SSE notification: eventType={}, jobId={}",

                    eventType,

                    jobId,

                    exception);
        }
    }

    // =====================================================
    // JOB EVENT
    // =====================================================

    public void publishJob(

            JobSseEventType eventType,

            JobEntity job) {

        Map<String, Object> data = new LinkedHashMap<>();

        data.put("jobId", job.getJobId());

        data.put("jobType", job.getJobType());

        data.put("jobVersion", job.getJobVersion());

        data.put("jobName", job.getJobName());

        data.put("provider", job.getProvider());

        data.put("resourceId", job.getResourceId());

        data.put("resourceName", job.getResourceName());

        data.put("status", job.getStatus());

        data.put("priority", job.getPriority());

        data.put("progress", job.getProgress());

        data.put("totalSteps", job.getTotalSteps());

        data.put("completedSteps", job.getCompletedSteps());

        data.put("currentStep", job.getCurrentStep());

        data.put("retryCount", job.getRetryCount());

        data.put("requestedAction", job.getRequestedAction());

        data.put("nextExecutionAt", job.getNextExecutionAt());

        data.put("startedAt", job.getStartedAt());

        data.put("completedAt", job.getCompletedAt());

        publish(

                eventType,

                job.getJobId(),

                job.getProvider(),

                job.getCurrentStep(),

                job.getProcessorId(),

                data);
    }

    // =====================================================
    // STEP EVENT
    // =====================================================

    public void publishStep(

            JobSseEventType eventType,

            JobEntity job,

            JobStepEntity step) {

        Map<String, Object> data = new LinkedHashMap<>();

        data.put("jobId", job.getJobId());

        data.put("stepName", step.getStepName());

        data.put("displayName", step.getDisplayName());

        data.put("stepOrder", step.getStepOrder());

        data.put("status", step.getStatus());

        data.put("attemptCount", step.getAttemptCount());

        data.put("retryCount", step.getRetryCount());

        data.put("recoveryPending", step.getRecoveryPending());

        data.put("startedAt", step.getStartedAt());

        data.put("completedAt", step.getCompletedAt());

        data.put("durationMs", step.getDurationMs());

        data.put("nextRetryAt", step.getNextRetryAt());

        publish(

                eventType,

                job.getJobId(),

                job.getProvider(),

                step.getStepName(),

                job.getProcessorId(),

                data);
    }

    // =====================================================
    // JOB STATE CHANGED
    // =====================================================

    public void publishJobState(JobEntity job) {

        JobSseEventType eventType = switch (job.getStatus()) {

            case COMPLETED ->
                    JobSseEventType.JOB_COMPLETED;

            case FAILED ->
                    JobSseEventType.JOB_FAILED;

            case PAUSED ->
                    JobSseEventType.JOB_PAUSED;

            case CANCELLED ->
                    JobSseEventType.JOB_CANCELLED;

            case RETRY_SCHEDULED ->
                    JobSseEventType.JOB_RETRY_SCHEDULED;

            case RECOVERY_REQUIRED ->
                    JobSseEventType.JOB_RECOVERY_REQUIRED;

            default ->
                    JobSseEventType.JOB_STATUS_CHANGED;
        };

        publishJob(eventType, job);
    }

    // =====================================================
    // QUEUE UPDATED
    // =====================================================

    public void publishQueueUpdated(JobEntity job) {

        publish(

                JobSseEventType.QUEUE_UPDATED,

                job.getJobId(),

                job.getProvider(),

                null,

                null,

                Map.of(

                        "refreshRequired", true));
    }

    // =====================================================
    // GLOBAL EVENT
    // =====================================================

    public void publishGlobal(

            JobSseEventType eventType,

            Object data) {

        publish(

                eventType,

                null,

                null,

                null,

                null,

                data);
    }

    // =====================================================
    // GENERATE EVENT ID
    // =====================================================

    private String generateEventId() {

        return "sse_evt_"
                + UUID.randomUUID().toString().replace("-", "");
    }
}