package com.kamalkavin96.backend.instabox.jobs.recreation.steps;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.instabox.enums.InstaboxRecreationStatus;
import com.kamalkavin96.backend.instabox.jobs.recreation.InstaboxRecreationBackupService;
import com.kamalkavin96.backend.instabox.jobs.recreation.InstaboxRecreationConstants;
import com.kamalkavin96.backend.instabox.jobs.recreation.InstaboxRecreationStateService;

import com.kamalkavin96.backend.jobengine.core.JobContext;
import com.kamalkavin96.backend.jobengine.core.JobStepHandler;
import com.kamalkavin96.backend.jobengine.core.JobStepResult;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class BackupConfigurationStep implements JobStepHandler {

    private final InstaboxRecreationStateService stateService;

    private final InstaboxRecreationBackupService backupService;

    @Override
    public JobStepResult execute(JobContext context) {

        if (!Boolean.TRUE.equals(
                context.state().get("machineValidated"))) {

            return JobStepResult.failure(
                    "MACHINE_NOT_VALIDATED",
                    "Machine validation must complete first");
        }

        stateService.updateStatus(
                context,
                InstaboxRecreationStatus.BACKING_UP);

        context.logger().info(
                "Creating machine configuration backup");

        // =================================================
        // REUSE EXISTING BACKUP
        // =================================================

        if (Boolean.TRUE.equals(
                context.state().get("backupCompleted"))

                && context.state().get(
                        InstaboxRecreationConstants
                                .MACHINE_CONFIGURATION)
                        instanceof Map<?, ?>) {

            return JobStepResult.success(
                    Map.of(
                            "backupCompleted", true,
                            "backupReused", true));
        }

        // =================================================
        // CREATE CONFIGURATION SNAPSHOT
        // =================================================

        Map<String, Object> backup =
                backupService.createBackup(context);

        Map<String, Object> state =
                new HashMap<>(backup);

        state.put("backupCompleted", true);

        Object ports = backup.get(
                InstaboxRecreationConstants.PORT_CONFIGURATION);

        int portCount = ports instanceof List<?> list
                ? list.size()
                : 0;

        context.logger().info(
                "Configuration backup completed",
                Map.of("portCount", portCount));

        return JobStepResult.success(

                Map.of(
                        "backupCompleted", true,
                        "portCount", portCount),

                state
        );
    }

    @Override
    public JobStepResult recover(JobContext context) {

        return execute(context);
    }
}