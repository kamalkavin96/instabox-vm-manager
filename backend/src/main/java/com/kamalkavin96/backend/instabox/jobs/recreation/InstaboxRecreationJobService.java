package com.kamalkavin96.backend.instabox.jobs.recreation;

import java.util.HashMap;
import java.util.Map;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.instabox.dto.request.machine.InstaboxMachineRecreationRequest;
import com.kamalkavin96.backend.instabox.entity.InstaboxMachineEntity;
import com.kamalkavin96.backend.instabox.repository.InstaboxMachineRepository;

import com.kamalkavin96.backend.jobengine.core.JobSubmission;
import com.kamalkavin96.backend.jobengine.dto.response.JobSubmissionResponse;
import com.kamalkavin96.backend.jobengine.enums.JobPriority;
import com.kamalkavin96.backend.jobengine.services.JobSubmissionService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@ConditionalOnProperty(
        prefix = "job-engine",
        name = "enabled",
        havingValue = "true")
public class InstaboxRecreationJobService {

    private final InstaboxMachineRepository machineRepository;

    private final JobSubmissionService jobSubmissionService;

    // =====================================================
    // SUBMIT RECREATION JOB
    // =====================================================

    public JobSubmissionResponse submit(
            Long internalMachineId,
            InstaboxMachineRecreationRequest request,
            String idempotencyKey,
            String createdBy) {

        if (!Boolean.TRUE.equals(
                request.confirmDeletion())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Machine deletion must be confirmed");
        }

        InstaboxMachineEntity machine =
                machineRepository.findById(internalMachineId)

                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Machine not found: "
                                                + internalMachineId));

        String organizationId =
                machine.getOrganizationId();

        if (organizationId == null
                || organizationId.isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Machine organization is unavailable");
        }

        Map<String, Object> input = new HashMap<>();

        input.put(
                InstaboxRecreationConstants.INTERNAL_MACHINE_ID,
                machine.getId());

        input.put(
                InstaboxRecreationConstants.ORGANIZATION_ID,
                organizationId);

        input.put(
                "confirmDeletion",
                request.confirmDeletion());

        input.put(
                "restorePorts",
                request.restorePorts());

        input.put(
                "configureSsh",
                request.configureSsh());

        input.put(
                InstaboxRecreationConstants.PACKAGES,
                request.packages());

        String resourceLockKey =
                InstaboxRecreationConstants.resourceLockKey(
                        organizationId,
                        machine.getId());

        JobSubmission submission = JobSubmission.builder()

                .jobType(
                        InstaboxRecreationConstants.JOB_TYPE)

                .jobVersion(
                        InstaboxRecreationConstants.JOB_VERSION)

                .jobName(
                        InstaboxRecreationConstants.JOB_NAME)

                .description(
                        "Recreate InstaBox machine")

                .provider(
                        InstaboxRecreationConstants.PROVIDER)

                .accountId(organizationId)

                .resourceId(
                        machine.getId().toString())

                .resourceName(
                        machine.getName())

                .resourceLockKey(resourceLockKey)

                .priority(JobPriority.NORMAL)

                .createdBy(createdBy)

                .submissionKey(idempotencyKey)

                .input(input)

                .build();

        return jobSubmissionService.submit(submission);
    }
}