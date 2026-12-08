package com.kamalkavin96.backend.jobengine.mapper;

import com.kamalkavin96.backend.jobengine.core.JobDefinition;
import com.kamalkavin96.backend.jobengine.core.JobStepDefinition;
import com.kamalkavin96.backend.jobengine.dto.response.JobHandlerResponse;
import com.kamalkavin96.backend.jobengine.dto.response.JobStepDefinitionResponse;

import org.springframework.stereotype.Component;

import java.util.List;
import java.util.stream.IntStream;

@Component
public class JobHandlerMapper {

    public JobHandlerResponse toResponse(
            JobDefinition definition) {

        List<JobStepDefinitionResponse> steps = IntStream.range(
                0,
                definition.steps().size())

                .mapToObj(index -> toStepResponse(
                        definition.steps().get(index),
                        index + 1))

                .toList();

        return JobHandlerResponse.builder()

                .jobType(definition.jobType())

                .version(definition.version())

                .displayName(definition.displayName())

                .description(definition.description())

                .provider(definition.provider())

                .category(definition.category())

                .executionType(definition.executionType())

                .resourceLockRequired(
                        definition.resourceLockRequired())

                .enabled(definition.enabled())

                .supported(
                        definition.isSupportedExecutionType())

                .totalSteps(definition.totalSteps())

                .steps(steps)

                .build();
    }

    private JobStepDefinitionResponse toStepResponse(
            JobStepDefinition step,
            int order) {

        return JobStepDefinitionResponse.builder()

                .stepName(step.stepName())

                .displayName(step.displayName())

                .description(step.description())

                .stepOrder(order)

                .progressWeight(step.progressWeight())

                .timeoutSeconds(
                        step.timeout().toSeconds())

                .maxWaitingSeconds(
                        step.maxWaitingDuration().toSeconds())

                .maxAttempts(
                        step.retryPolicy().maxAttempts())

                .recoveryStrategy(
                        step.recoveryStrategy())

                .build();
    }
}