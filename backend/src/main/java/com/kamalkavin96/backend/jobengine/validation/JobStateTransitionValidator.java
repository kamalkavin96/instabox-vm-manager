package com.kamalkavin96.backend.jobengine.validation;

import com.kamalkavin96.backend.jobengine.entity.JobEntity;
import com.kamalkavin96.backend.jobengine.enums.JobControlAction;
import com.kamalkavin96.backend.jobengine.enums.JobStatus;
import com.kamalkavin96.backend.jobengine.exception.JobEngineException;

import org.springframework.stereotype.Component;

import java.util.Set;

@Component
public class JobStateTransitionValidator {

    private static final Set<JobStatus> PAUSABLE_STATUSES = Set.of(
            JobStatus.QUEUED,
            JobStatus.RUNNING,
            JobStatus.WAITING,
            JobStatus.RETRY_SCHEDULED,
            JobStatus.PAUSED
    );

    private static final Set<JobStatus> CANCELLABLE_STATUSES = Set.of(
            JobStatus.QUEUED,
            JobStatus.RUNNING,
            JobStatus.WAITING,
            JobStatus.RETRY_SCHEDULED,
            JobStatus.PAUSED,
            JobStatus.CANCELLED
    );

    public void validatePause(JobEntity job) {

        validateStatus(
                job,
                JobControlAction.PAUSE,
                PAUSABLE_STATUSES
        );

        if (job.getRequestedAction() == JobControlAction.CANCEL) {

            throw new JobEngineException(
                    "JOB_ACTION_CONFLICT",
                    "Cancellation has already been requested"
            );
        }
    }

    public void validateResume(JobEntity job) {

        validateStatus(
                job,
                JobControlAction.RESUME,
                Set.of(JobStatus.PAUSED)
        );
    }

    public void validateCancel(JobEntity job) {

        validateStatus(
                job,
                JobControlAction.CANCEL,
                CANCELLABLE_STATUSES
        );
    }

    public void validateRetry(JobEntity job) {

        validateStatus(
                job,
                JobControlAction.RETRY,
                Set.of(JobStatus.FAILED)
        );
    }

    public void validateRecover(JobEntity job) {

        validateStatus(
                job,
                JobControlAction.RECOVER,
                Set.of(JobStatus.RECOVERY_REQUIRED)
        );
    }

    public void validatePriorityUpdate(JobEntity job) {

        if (job.getStatus().isTerminal()) {

            throw new JobEngineException(
                    "INVALID_JOB_STATE_TRANSITION",
                    "Cannot update priority of a terminal job"
            );
        }
    }

    private void validateStatus(
            JobEntity job,
            JobControlAction action,
            Set<JobStatus> allowedStatuses) {

        if (!allowedStatuses.contains(job.getStatus())) {

            throw new JobEngineException(
                    "INVALID_JOB_STATE_TRANSITION",

                    "Cannot perform action "
                            + action
                            + " on job "
                            + job.getJobId()
                            + " with status "
                            + job.getStatus()
            );
        }
    }
}