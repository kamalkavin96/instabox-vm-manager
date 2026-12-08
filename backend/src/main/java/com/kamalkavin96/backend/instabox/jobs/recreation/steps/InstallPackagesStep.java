package com.kamalkavin96.backend.instabox.jobs.recreation.steps;

import java.io.IOException;
import java.time.Duration;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.instabox.enums.InstaboxRecreationStatus;
import com.kamalkavin96.backend.instabox.jobs.recreation.InstaboxPackageInstallationService;
import com.kamalkavin96.backend.instabox.jobs.recreation.InstaboxRecreationSshService;
import com.kamalkavin96.backend.instabox.jobs.recreation.InstaboxRecreationStateService;

import com.kamalkavin96.backend.jobengine.core.JobContext;
import com.kamalkavin96.backend.jobengine.core.JobStepHandler;
import com.kamalkavin96.backend.jobengine.core.JobStepResult;
import com.kamalkavin96.backend.jobengine.exception.JobEngineException;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class InstallPackagesStep implements JobStepHandler {

    private final InstaboxRecreationStateService stateService;

    private final InstaboxRecreationSshService sshService;

    private final InstaboxPackageInstallationService packageService;

    // =====================================================
    // EXECUTE
    // =====================================================

    @Override
    public JobStepResult execute(JobContext context) {

        try {

            return install(context);

        } catch (JobEngineException exception) {

            context.logger().warn(
                    "Package installation error: "
                            + exception.getErrorCode());

            return JobStepResult.recoveryRequired(
                    "Package installation requires attention: "
                            + exception.getErrorCode());

        } catch (IOException exception) {

            context.logger().warn(
                    "Package installation outcome requires verification");

            return JobStepResult.recoveryRequired(
                    "SSH package installation was interrupted "
                            + "or could not be verified");
        }
    }

    // =====================================================
    // RECOVERY
    // =====================================================

    @Override
    public JobStepResult recover(JobContext context) {

        context.logger().info(
                "Reconciling Linux package installation");

        return execute(context);
    }

    // =====================================================
    // INSTALLATION WORKFLOW
    // =====================================================

    private JobStepResult install(
            JobContext context) throws IOException {

        List<String> packages =
                packageService.getRequestedPackages(context);

        // =================================================
        // NO PACKAGES REQUESTED
        // =================================================

        if (packages.isEmpty()) {

            return JobStepResult.skipped(
                    "No Linux packages were requested");
        }

        // =================================================
        // VALIDATE MACHINE READINESS
        // =================================================

        if (!Boolean.TRUE.equals(
                context.state().get("machineReady"))) {

            return JobStepResult.recoveryRequired(
                    "Replacement machine is not ready");
        }

        // =================================================
        // VALIDATE SSH PREREQUISITES
        // =================================================

        if (!context.getInputBoolean(
                "configureSsh",
                true)) {

            return JobStepResult.recoveryRequired(
                    "Package installation requires SSH configuration");
        }

        if (!Boolean.TRUE.equals(
                context.state().get("sshVerified"))) {

            return JobStepResult.recoveryRequired(
                    "SSH connection has not been verified");
        }

        stateService.updateStatus(

                context,

                InstaboxRecreationStatus.INSTALLING_PACKAGES);

        // =================================================
        // ESTABLISH SSH CONNECTION
        // =================================================

        var connection =
                sshService.ensureConnection(context);

        if (!connection.connected()) {

            return JobStepResult.waiting(

                    Duration.ofSeconds(10),

                    "Waiting for SSH connection before package installation");
        }

        // =================================================
        // VERIFY SSH CONNECTION
        // =================================================

        if (!sshService.verifyConnection(context)) {

            return JobStepResult.waiting(

                    Duration.ofSeconds(10),

                    "Waiting for SSH command verification");
        }

        // =================================================
        // VERIFY OPERATING SYSTEM
        // =================================================

        if (!packageService.isSupportedOperatingSystem(
                context)) {

            return JobStepResult.recoveryRequired(
                    "Package installation supports Debian "
                            + "and Ubuntu machines only");
        }

        // =================================================
        // VERIFY SUDO ACCESS
        // =================================================

        if (!packageService.hasSudoAccess(context)) {

            return JobStepResult.recoveryRequired(
                    "Non-interactive sudo access is required");
        }

        // =================================================
        // VERIFY PACKAGE DATABASE
        // =================================================

        if (!packageService.isPackageDatabaseHealthy(
                context)) {

            return JobStepResult.recoveryRequired(
                    "Package database requires repair before "
                            + "installation can continue");
        }

        // =================================================
        // FIND MISSING PACKAGES
        // =================================================

        List<String> missingPackages =
                packageService.findMissingPackages(

                        context,

                        packages);

        if (missingPackages.isEmpty()) {

            context.logger().info(
                    "All requested packages are already installed");

            return completed(packages);
        }

        context.logger().info(
                "Requested package count: "
                        + packages.size());

        context.logger().info(
                "Missing package count: "
                        + missingPackages.size());

        context.logger().info(
                "Missing packages: "
                        + missingPackages);

        // =================================================
        // UPDATE APT PACKAGE INDEX
        // =================================================

        context.logger().info(
                "Updating APT package index");

        var updateResult =
                packageService.updatePackageIndex(context);

        if (!packageService.isSuccessful(updateResult)) {

            context.logger().warn(
                    "APT package index update failed");

            return JobStepResult.recoveryRequired(
                    "APT package index update did not complete");
        }

        // =================================================
        // INSTALL MISSING PACKAGES
        // =================================================

        context.logger().info(
                "Installing packages: "
                        + missingPackages);

        var installResult =
                packageService.installPackages(

                        context,

                        missingPackages);

        if (!packageService.isSuccessful(installResult)) {

            context.logger().warn(
                    "Package installation outcome is uncertain");

            return JobStepResult.recoveryRequired(
                    "Package installation outcome requires reconciliation");
        }

        // =================================================
        // VERIFY PACKAGE DATABASE AFTER INSTALLATION
        // =================================================

        if (!packageService.isPackageDatabaseHealthy(
                context)) {

            return JobStepResult.recoveryRequired(
                    "Package database is not healthy after installation");
        }

        // =================================================
        // VERIFY INSTALLED PACKAGES
        // =================================================

        List<String> remainingPackages =
                packageService.findMissingPackages(

                        context,

                        packages);

        if (!remainingPackages.isEmpty()) {

            context.logger().warn(
                    "Some requested packages are not installed: "
                            + remainingPackages);

            return JobStepResult.recoveryRequired(
                    "Package installation verification failed");
        }

        // =================================================
        // INSTALLATION COMPLETED
        // =================================================

        context.logger().info(
                "Linux package installation completed successfully");

        context.logger().info(
                "Installed packages: "
                        + packages);

        return completed(packages);
    }

    // =====================================================
    // SUCCESS RESULT
    // =====================================================

    private JobStepResult completed(
            List<String> packages) {

        Map<String, Object> state = Map.of(

                "packagesInstalled", true,

                "installedPackages", packages,

                "installedPackageCount", packages.size()
        );

        return JobStepResult.success(

                state,

                state);
    }
}