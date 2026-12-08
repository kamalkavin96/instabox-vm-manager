package com.kamalkavin96.backend.jobengine.jobs.demo;


import com.kamalkavin96.backend.jobengine.core.*;
import com.kamalkavin96.backend.jobengine.enums.JobExecutionType;
import com.kamalkavin96.backend.jobengine.enums.JobRecoveryStrategy;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.util.List;
import java.util.Map;

@Component
@ConditionalOnProperty(
        prefix = "job-engine.demo",
        name = "enabled",
        havingValue = "true"
)
public class DemoJob implements JobHandler {


    @Override
    public JobDefinition getDefinition() {

        return JobDefinition.builder()

                .jobType("system.demo.execute")

                .version(1)

                .displayName("Demo Background Job")

                .description(
                        "Tests centralized job engine execution"
                )

                .provider("system")

                .category("TESTING")

                .enabled(true)

                .resourceLockRequired(false)

                .executionType(
                        JobExecutionType.SEQUENTIAL
                )

                .steps(List.of(

                        JobStepDefinition.builder()

                                .stepName("VALIDATE_INPUT")

                                .displayName("Validate Input")

                                .progressWeight(10)

                                .timeout(Duration.ofSeconds(10))

                                .retryPolicy(
                                        JobRetryPolicy.noRetry()
                                )

                                .recoveryStrategy(
                                        JobRecoveryStrategy.RETRY_SAFE
                                )

                                .handler(this::validateInput)

                                .build(),


                        JobStepDefinition.builder()

                                .stepName("PROCESS_DATA")

                                .displayName("Process Data")

                                .progressWeight(70)

                                .timeout(Duration.ofSeconds(30))

                                .retryPolicy(
                                        JobRetryPolicy.defaults()
                                )

                                .recoveryStrategy(
                                        JobRecoveryStrategy.RETRY_SAFE
                                )

                                .handler(this::processData)

                                .build(),


                        JobStepDefinition.builder()

                                .stepName("GENERATE_RESULT")

                                .displayName("Generate Result")

                                .progressWeight(20)

                                .timeout(Duration.ofSeconds(10))

                                .retryPolicy(
                                        JobRetryPolicy.defaults()
                                )

                                .recoveryStrategy(
                                        JobRecoveryStrategy.RETRY_SAFE
                                )

                                .handler(this::generateResult)

                                .build()
                ))

                .build();
    }


    private JobStepResult validateInput(
            JobContext context
    ) {

        context.logger().info("Validating job input");

        String name = context.getInputString("name");

        if (name == null || name.isBlank()) {

            return JobStepResult.failure(
                    "INVALID_INPUT",
                    "Name is required"
            );
        }

        return JobStepResult.success(

                Map.of("validated", true),

                Map.of("validatedName", name)
        );
    }


    private JobStepResult processData(
            JobContext context
    ) {

        context.logger().info("Processing job data");

        String name = context.requireStateString(
                "validatedName"
        );

        String message = "Hello " + name;

        return JobStepResult.success(

                Map.of("message", message),

                Map.of("processedMessage", message)
        );
    }


    private JobStepResult generateResult(
            JobContext context
    ) {

        context.logger().info("Generating final result");

        String message = context.requireStateString(
                "processedMessage"
        );

        return JobStepResult.success(

                Map.of(
                        "message", message,
                        "status", "SUCCESS"
                )
        );
    }
}