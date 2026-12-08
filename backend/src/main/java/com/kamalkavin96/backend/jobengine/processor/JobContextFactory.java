package com.kamalkavin96.backend.jobengine.processor;

import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.jobengine.core.JobContext;
import com.kamalkavin96.backend.jobengine.dto.internal.JobExecutionClaim;
import com.kamalkavin96.backend.jobengine.services.JobLogService;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class JobContextFactory {

    private final JobLogService logService;

    public JobContext create(
            JobExecutionClaim claim
    ) {

        return JobContext.builder()
                .jobId(claim.jobId())
                .jobType(claim.jobType())
                .jobVersion(claim.jobVersion())
                .provider(claim.provider())
                .accountId(claim.accountId())
                .resourceId(claim.resourceId())
                .resourceName(claim.resourceName())
                .stepName(claim.stepName())
                .attemptNumber(claim.attemptNumber())
                .processorId(claim.processorId())
                .fencingToken(claim.fencingToken())
                .idempotencyKey(claim.idempotencyKey())
                .externalOperationId(
                        claim.externalOperationId()
                )
                .recovering(claim.recovering())
                .deadline(claim.deadline())
                .input(claim.input())
                .state(claim.state())
                .previousStepOutput(
                        claim.previousStepOutput()
                )
                .logger(
                        logService.createLogger(
                                claim.jobId(),
                                claim.stepName(),
                                claim.processorId(),
                                claim.attemptNumber()
                        )
                )
                .build();
    }
}