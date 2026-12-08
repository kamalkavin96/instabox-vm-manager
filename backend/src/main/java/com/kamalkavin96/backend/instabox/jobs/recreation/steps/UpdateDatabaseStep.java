package com.kamalkavin96.backend.instabox.jobs.recreation.steps;

import java.time.Instant;
import java.util.Map;

import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.instabox.jobs.recreation.InstaboxRecreationConstants;
import com.kamalkavin96.backend.instabox.jobs.recreation.InstaboxRecreationDatabaseService;
import com.kamalkavin96.backend.instabox.jobs.recreation.InstaboxRecreationVerificationService;

import com.kamalkavin96.backend.jobengine.core.JobContext;
import com.kamalkavin96.backend.jobengine.core.JobStepHandler;
import com.kamalkavin96.backend.jobengine.core.JobStepResult;
import com.kamalkavin96.backend.jobengine.exception.JobEngineException;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class UpdateDatabaseStep implements JobStepHandler {

    private final InstaboxRecreationDatabaseService databaseService;

    private final InstaboxRecreationVerificationService verificationService;

    // =====================================================
    // EXECUTE
    // =====================================================

    @Override
    public JobStepResult execute(JobContext context) {

        try {

            return updateDatabase(context);

        } catch (JobEngineException exception) {

            context.logger().warn(

                    "Database replacement requires attention: "

                            + exception.getErrorCode());

            return JobStepResult.recoveryRequired(

                    "Database replacement requires attention: "

                            + exception.getErrorCode());
        }
    }

    // =====================================================
    // DATABASE REPLACEMENT
    // =====================================================

    private JobStepResult updateDatabase(
            JobContext context) {

        context.logger().info(
                "Preparing replacement machine database update");

        verificationService.verifyCompletedPrerequisites(
                context);

        // External API calls outside database transaction.

        var replacement =
                verificationService.getReplacementMachine(
                        context);

        var replacementPorts =
                verificationService.getReplacementPorts(
                        context);

        verificationService.verifyRestoredPorts(

                context,

                replacementPorts);

        // Transactional database replacement.

        Long generation =
                databaseService.replaceMachine(

                        context,

                        replacement,

                        replacementPorts);

        context.logger().info(

                "Machine database updated. Generation: "

                        + generation);

        Map<String, Object> state = Map.of(

                InstaboxRecreationConstants.DATABASE_UPDATED,

                true,

                InstaboxRecreationConstants.DATABASE_UPDATED_AT,

                Instant.now().toString(),

                InstaboxRecreationConstants.MACHINE_GENERATION,

                generation,

                "databasePortCount",

                replacementPorts.size(),

                InstaboxRecreationConstants.OLD_SSH_CONFIG_REMOVED,

                true,

                InstaboxRecreationConstants.OLD_SFTP_CONFIG_REMOVED,

                true
        );

        return JobStepResult.success(

                state,

                state);
    }

    // =====================================================
    // RECOVERY
    // =====================================================

    @Override
    public JobStepResult recover(JobContext context) {

        context.logger().info(
                "Reconciling machine database replacement");

        return execute(context);
    }
}