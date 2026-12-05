package com.kamalkavin96.backend.ssh.validator;

import com.kamalkavin96.backend.ssh.dto.request.SshCommandRequest;
import com.kamalkavin96.backend.ssh.model.SshConnectionConfig;
import com.kamalkavin96.backend.ssh.properties.SshManagerProperties;

import jakarta.validation.ConstraintViolationException;
import jakarta.validation.Validator;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class SshCommandValidator {

    private final Validator validator;

    private final SshManagerProperties properties;

    public void validate(SshCommandRequest request) {

        if (request == null) {

            throw new IllegalArgumentException(
                    "Command request is required"
            );
        }

        var violations = validator.validate(request);

        if (!violations.isEmpty()) {

            throw new ConstraintViolationException(
                    violations
            );
        }

        if (request.getTimeoutMs() != null
                && request.getTimeoutMs()
                    > properties.getCommand().getMaxTimeoutMs()) {

            throw new IllegalArgumentException(
                    "Command timeout exceeds maximum limit"
            );
        }
    }

    public int resolveTimeout(
            SshCommandRequest request,
            SshConnectionConfig config) {

        return request.getTimeoutMs() == null

                ? config.timeout().commandTimeoutMs()

                : request.getTimeoutMs();
    }

    public void validateExecutionMode(
            SshCommandRequest request,
            SshConnectionConfig config) {

        if (request.isPersistent()
                && !config.shell().persistentShell()) {

            throw new IllegalArgumentException(
                    "Persistent execution is disabled"
            );
        }
    }
}