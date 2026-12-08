package com.kamalkavin96.backend.instabox.jobs.recreation;

import java.io.IOException;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.regex.Pattern;

import org.springframework.stereotype.Service;

import com.kamalkavin96.backend.jobengine.core.JobContext;
import com.kamalkavin96.backend.jobengine.exception.JobEngineException;
import com.kamalkavin96.backend.ssh.dto.response.SshCommandResult;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class InstaboxPackageInstallationService {

    private static final Pattern PACKAGE_NAME_PATTERN =
            Pattern.compile(
                    "^[a-z0-9][a-z0-9.+-]{0,99}$");

    private final InstaboxRecreationSshService sshService;

    private final InstaboxRecreationSshProperties properties;

    // =====================================================
    // VALIDATE REQUESTED PACKAGES
    // =====================================================

    public List<String> getRequestedPackages(
            JobContext context) {

        Object value = context.input().get("packages");

        if (value == null) {

            return List.of();
        }

        if (!(value instanceof List<?> requested)) {

            throw new JobEngineException(
                    "INVALID_PACKAGE_LIST",
                    "Packages must be provided as a list");
        }

        if (requested.size() > 100) {

            throw new JobEngineException(
                    "PACKAGE_LIMIT_EXCEEDED",
                    "A maximum of 100 packages is supported");
        }

        Set<String> packages =
                new LinkedHashSet<>();

        for (Object item : requested) {

            if (!(item instanceof String packageName)) {

                throw new JobEngineException(
                        "INVALID_PACKAGE_NAME",
                        "Package name must be a string");
            }

            if (!PACKAGE_NAME_PATTERN
                    .matcher(packageName)
                    .matches()) {

                throw new JobEngineException(
                        "INVALID_PACKAGE_NAME",
                        "Invalid Linux package name");
            }

            if (!properties.getAllowedPackages()
                    .contains(packageName)) {

                throw new JobEngineException(
                        "PACKAGE_NOT_ALLOWED",
                        "Requested package is not approved");
            }

            packages.add(packageName);
        }

        return List.copyOf(packages);
    }

    // =====================================================
    // VALIDATE OPERATING SYSTEM
    // =====================================================

    public boolean isSupportedOperatingSystem(
            JobContext context) throws IOException {

        String command = """
                test -r /etc/os-release &&
                . /etc/os-release &&
                case "$ID" in
                    debian|ubuntu)
                        command -v apt-get >/dev/null &&
                        command -v dpkg-query >/dev/null
                        ;;
                    *)
                        exit 1
                        ;;
                esac
                """;

        SshCommandResult result = sshService.execute(

                context,

                command,

                properties.getVerificationTimeoutMs());

        assertCommandCompleted(result);

        return sshService.isSuccessful(result);
    }

    // =====================================================
    // VALIDATE SUDO ACCESS
    // =====================================================

    public boolean hasSudoAccess(
            JobContext context) throws IOException {

        SshCommandResult result = sshService.execute(

                context,

                "sudo -n true",

                properties.getVerificationTimeoutMs());

        assertCommandCompleted(result);

        return sshService.isSuccessful(result);
    }

    // =====================================================
    // FIND MISSING PACKAGES
    // =====================================================

    public List<String> findMissingPackages(
            JobContext context,
            List<String> packages) throws IOException {

        if (packages.isEmpty()) {

            return List.of();
        }

        validatePackages(packages);

        String command = """
                command -v dpkg-query >/dev/null || exit 2

                for pkg in %s; do
                    status=$(dpkg-query -W \
                -f='${Status}' "$pkg" 2>/dev/null) || status=''

                    if [ "$status" != "install ok installed" ]; then
                        printf '%%s\\n' "$pkg"
                    fi
                done
                """.formatted(
                        shellArguments(packages));

        SshCommandResult result = sshService.execute(

                context,

                command,

                properties.getVerificationTimeoutMs());

        if (!sshService.isSuccessful(result)
                || result.outputTruncated()) {

            throw new IOException(
                    "Unable to verify installed packages");
        }

        String output = result.stdout();

        if (output == null || output.isBlank()) {

            return List.of();
        }

        Set<String> requested =
                new LinkedHashSet<>(packages);

        List<String> missing =
                new ArrayList<>();

        for (String line : output.split("\\R")) {

            String packageName = line.trim();

            if (packageName.isBlank()) {

                continue;
            }

            if (!requested.contains(packageName)) {

                throw new IOException(
                        "Unexpected package verification response");
            }

            missing.add(packageName);
        }

        return missing.stream()
                .distinct()
                .toList();
    }

    // =====================================================
    // CHECK DPKG HEALTH
    // =====================================================

    public boolean isPackageDatabaseHealthy(
            JobContext context) throws IOException {

        SshCommandResult result = sshService.execute(

                context,

                "sudo -n dpkg --audit",

                properties.getVerificationTimeoutMs());

        if (!sshService.isSuccessful(result)
                || result.outputTruncated()) {

            throw new IOException(
                    "Unable to inspect package database");
        }

        return result.stdout() == null
                || result.stdout().isBlank();
    }

    // =====================================================
    // UPDATE APT PACKAGE INDEX
    // =====================================================

    public SshCommandResult updatePackageIndex(
            JobContext context) throws IOException {

        String command = """
                sudo -n env DEBIAN_FRONTEND=noninteractive \
                apt-get \
                -o DPkg::Lock::Timeout=30 \
                -o Acquire::Retries=2 \
                -o Acquire::http::Timeout=20 \
                -o Acquire::https::Timeout=20 \
                -o APT::Update::Error-Mode=any \
                update
                """;

        return sshService.execute(

                context,

                command,

                properties.getPackageUpdateTimeoutMs());
    }

    // =====================================================
    // INSTALL PACKAGES
    // =====================================================

    public SshCommandResult installPackages(
            JobContext context,
            List<String> packages) throws IOException {

        if (packages.isEmpty()) {

            throw new IllegalArgumentException(
                    "No packages to install");
        }

        validatePackages(packages);

        String command = """
                sudo -n env DEBIAN_FRONTEND=noninteractive \
                apt-get \
                -o DPkg::Lock::Timeout=30 \
                -o Acquire::Retries=2 \
                -o Acquire::http::Timeout=20 \
                -o Acquire::https::Timeout=20 \
                -y \
                --no-install-recommends \
                install -- %s
                """.formatted(
                        shellArguments(packages));

        return sshService.execute(

                context,

                command,

                properties.getPackageInstallTimeoutMs());
    }

    // =====================================================
    // COMMAND RESULT
    // =====================================================

    public boolean isSuccessful(
            SshCommandResult result) {

        return sshService.isSuccessful(result);
    }

    private void assertCommandCompleted(
            SshCommandResult result) throws IOException {

        if (result == null
                || result.timedOut()
                || result.exitCode() == null) {

            throw new IOException(
                    "Remote command outcome is uncertain");
        }
    }

    // =====================================================
    // DEFENSIVE PACKAGE VALIDATION
    // =====================================================

    private void validatePackages(
            List<String> packages) {

        for (String packageName : packages) {

            if (packageName == null

                    || !PACKAGE_NAME_PATTERN
                            .matcher(packageName)
                            .matches()

                    || !properties.getAllowedPackages()
                            .contains(packageName)) {

                throw new JobEngineException(
                        "PACKAGE_NOT_ALLOWED",
                        "Invalid or unapproved package");
            }
        }
    }

    // =====================================================
    // SAFE SHELL ARGUMENTS
    // =====================================================

    private String shellArguments(
            List<String> packages) {

        validatePackages(packages);

        return packages.stream()

                .map(name -> "'" + name + "'")

                .collect(
                        java.util.stream.Collectors.joining(" "));
    }
}