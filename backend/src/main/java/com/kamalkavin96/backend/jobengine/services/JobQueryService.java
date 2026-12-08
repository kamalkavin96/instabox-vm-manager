package com.kamalkavin96.backend.jobengine.services;

import java.util.List;
import java.util.Locale;
import java.util.Set;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import com.kamalkavin96.backend.jobengine.dto.request.JobFilterRequest;
import com.kamalkavin96.backend.jobengine.dto.response.*;
import com.kamalkavin96.backend.jobengine.entity.*;
import com.kamalkavin96.backend.jobengine.enums.JobAttemptStatus;
import com.kamalkavin96.backend.jobengine.enums.JobLogLevel;
import com.kamalkavin96.backend.jobengine.exception.JobEngineException;
import com.kamalkavin96.backend.jobengine.exception.JobNotFoundException;
import com.kamalkavin96.backend.jobengine.mapper.JobQueryMapper;
import com.kamalkavin96.backend.jobengine.repository.*;
import com.kamalkavin96.backend.jobengine.specification.JobSpecification;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class JobQueryService {

    private static final int MAX_PAGE_SIZE = 100;

    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of(

            "id",
            "jobId",
            "jobName",
            "jobType",
            "provider",
            "status",
            "priorityWeight",
            "progress",
            "createdAt",
            "updatedAt",
            "startedAt",
            "completedAt",
            "nextExecutionAt",
            "retryCount"
    );

    private final JobRepository jobRepository;
    private final JobStepRepository jobStepRepository;
    private final JobAttemptRepository jobAttemptRepository;
    private final JobLogRepository jobLogRepository;

    private final JobQueryMapper jobQueryMapper;

    // =====================================================
    // JOB LIST
    // =====================================================

    public PageResponse<JobSummaryResponse> getJobs(
            JobFilterRequest filter
    ) {

        validateFilter(filter);

        Pageable pageable = createJobPageable(filter);

        Page<JobSummaryResponse> result = jobRepository
                .findAll(
                        JobSpecification.filter(filter),
                        pageable
                )
                .map(jobQueryMapper::toSummary);

        return PageResponse.from(result);
    }

    // =====================================================
    // JOB DETAILS
    // =====================================================

    public JobDetailsResponse getJob(String jobId) {

        return jobQueryMapper.toDetails(
                findJob(jobId)
        );
    }

    // =====================================================
    // JOB STEPS
    // =====================================================

    public List<JobStepResponse> getJobSteps(String jobId) {

        validateJobExists(jobId);

        return jobStepRepository
                .findAllByJobIdOrderByStepOrderAsc(jobId)
                .stream()
                .map(jobQueryMapper::toStep)
                .toList();
    }

    // =====================================================
    // INDIVIDUAL STEP
    // =====================================================

    public JobStepResponse getJobStep(
            String jobId,
            String stepName
    ) {

        validateJobExists(jobId);

        JobStepEntity step = jobStepRepository
                .findByJobIdAndStepName(jobId, stepName)
                .orElseThrow(() -> new JobEngineException(
                        "JOB_STEP_NOT_FOUND",
                        "Job step not found: " + stepName
                ));

        return jobQueryMapper.toStep(step);
    }

    // =====================================================
    // JOB ATTEMPTS
    // =====================================================

    public PageResponse<JobAttemptResponse> getJobAttempts(

            String jobId,
            String stepName,
            JobAttemptStatus status,

            int page,
            int size

    ) {

        validateJobExists(jobId);

        Pageable pageable = createPageable(
                page,
                size,
                Sort.by(
                        Sort.Order.desc("startedAt"),
                        Sort.Order.desc("id")
                )
        );

        boolean hasStep = StringUtils.hasText(stepName);

        Page<JobAttemptEntity> result;

        if (hasStep && status != null) {

            result = jobAttemptRepository
                    .findByJobIdAndStepNameAndStatus(
                            jobId,
                            stepName,
                            status,
                            pageable
                    );

        } else if (hasStep) {

            result = jobAttemptRepository
                    .findByJobIdAndStepName(
                            jobId,
                            stepName,
                            pageable
                    );

        } else if (status != null) {

            result = jobAttemptRepository
                    .findByJobIdAndStatus(
                            jobId,
                            status,
                            pageable
                    );

        } else {

            result = jobAttemptRepository
                    .findByJobId(jobId, pageable);
        }

        return PageResponse.from(
                result.map(jobQueryMapper::toAttempt)
        );
    }

    // =====================================================
    // JOB LOGS
    // =====================================================

    public PageResponse<JobLogResponse> getJobLogs(

            String jobId,
            String stepName,
            JobLogLevel logLevel,
            Long afterId,

            int page,
            int size

    ) {

        validateJobExists(jobId);

        if (afterId != null && afterId < 0) {

            throw new JobEngineException(
                    "INVALID_AFTER_ID",
                    "afterId must be greater than or equal to zero"
            );
        }

        if (afterId != null && page != 0) {

            throw new JobEngineException(
                    "INVALID_LOG_PAGINATION",
                    "Use page=0 when polling logs with afterId"
            );
        }

        Pageable pageable = createPageable(
                page,
                size,
                Sort.unsorted()
        );

        boolean hasStep = StringUtils.hasText(stepName);

        Page<JobLogEntity> result;

        if (afterId != null) {

            result = findLogsAfterId(
                    jobId,
                    stepName,
                    logLevel,
                    afterId,
                    pageable
            );

        } else if (hasStep && logLevel != null) {

            result = jobLogRepository
                    .findByJobIdAndStepNameAndLogLevelOrderByIdAsc(
                            jobId,
                            stepName,
                            logLevel,
                            pageable
                    );

        } else if (hasStep) {

            result = jobLogRepository
                    .findByJobIdAndStepNameOrderByIdAsc(
                            jobId,
                            stepName,
                            pageable
                    );

        } else if (logLevel != null) {

            result = jobLogRepository
                    .findByJobIdAndLogLevelOrderByIdAsc(
                            jobId,
                            logLevel,
                            pageable
                    );

        } else {

            result = jobLogRepository
                    .findByJobIdOrderByIdAsc(
                            jobId,
                            pageable
                    );
        }

        return PageResponse.from(
                result.map(jobQueryMapper::toLog)
        );
    }

    // =====================================================
    // INCREMENTAL LOG QUERY
    // =====================================================

    private Page<JobLogEntity> findLogsAfterId(

            String jobId,
            String stepName,
            JobLogLevel logLevel,
            Long afterId,
            Pageable pageable

    ) {

        boolean hasStep = StringUtils.hasText(stepName);

        if (hasStep && logLevel != null) {

            return jobLogRepository
                    .findByJobIdAndIdGreaterThanAndStepNameAndLogLevelOrderByIdAsc(
                            jobId,
                            afterId,
                            stepName,
                            logLevel,
                            pageable
                    );
        }

        if (hasStep) {

            return jobLogRepository
                    .findByJobIdAndIdGreaterThanAndStepNameOrderByIdAsc(
                            jobId,
                            afterId,
                            stepName,
                            pageable
                    );
        }

        if (logLevel != null) {

            return jobLogRepository
                    .findByJobIdAndIdGreaterThanAndLogLevelOrderByIdAsc(
                            jobId,
                            afterId,
                            logLevel,
                            pageable
                    );
        }

        return jobLogRepository
                .findByJobIdAndIdGreaterThanOrderByIdAsc(
                        jobId,
                        afterId,
                        pageable
                );
    }

    // =====================================================
    // PAGINATION
    // =====================================================

    private Pageable createJobPageable(
            JobFilterRequest filter
    ) {

        String sortBy = StringUtils.hasText(filter.getSortBy())
                ? filter.getSortBy().trim()
                : "createdAt";

        if (!ALLOWED_SORT_FIELDS.contains(sortBy)) {

            throw new JobEngineException(
                    "INVALID_SORT_FIELD",
                    "Unsupported sort field: " + sortBy
            );
        }

        String directionValue =
                StringUtils.hasText(filter.getSortDirection())
                        ? filter.getSortDirection()
                                .trim()
                                .toUpperCase(Locale.ROOT)
                        : "DESC";

        Sort.Direction direction;

        try {

            direction = Sort.Direction.valueOf(directionValue);

        } catch (IllegalArgumentException exception) {

            throw new JobEngineException(
                    "INVALID_SORT_DIRECTION",
                    "Sort direction must be ASC or DESC"
            );
        }

        Sort sort = Sort.by(direction, sortBy);

        // Stable sorting when multiple records have
        // the same primary sort value.

        if (!"id".equals(sortBy)) {

            sort = sort.and(
                    Sort.by(direction, "id")
            );
        }

        return createPageable(
                filter.getPage(),
                filter.getSize(),
                sort
        );
    }

    private Pageable createPageable(

            int page,
            int size,
            Sort sort

    ) {

        if (page < 0) {

            throw new JobEngineException(
                    "INVALID_PAGE",
                    "Page must be greater than or equal to zero"
            );
        }

        if (size < 1 || size > MAX_PAGE_SIZE) {

            throw new JobEngineException(
                    "INVALID_PAGE_SIZE",
                    "Page size must be between 1 and "
                            + MAX_PAGE_SIZE
            );
        }

        return PageRequest.of(
                page,
                size,
                sort
        );
    }

    // =====================================================
    // VALIDATION
    // =====================================================

    private void validateFilter(JobFilterRequest filter) {

        if (filter.getCreatedFrom() != null
                && filter.getCreatedTo() != null
                && filter.getCreatedFrom()
                        .isAfter(filter.getCreatedTo())) {

            throw new JobEngineException(
                    "INVALID_DATE_RANGE",
                    "createdFrom must not be after createdTo"
            );
        }
    }

    private JobEntity findJob(String jobId) {

        return jobRepository
                .findByJobId(jobId)
                .orElseThrow(
                        () -> new JobNotFoundException(jobId)
                );
    }

    private void validateJobExists(String jobId) {

        if (!jobRepository.existsByJobId(jobId)) {

            throw new JobNotFoundException(jobId);
        }
    }
}