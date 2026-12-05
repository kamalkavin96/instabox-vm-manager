package com.kamalkavin96.backend.ssh.validator;

import com.kamalkavin96.backend.ssh.dto.request.SshConnectionDto;
import com.kamalkavin96.backend.ssh.properties.SshManagerProperties;

import jakarta.validation.ConstraintViolationException;
import jakarta.validation.Validator;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

@Component
@RequiredArgsConstructor
public class SshConfigurationValidator {

    private final Validator validator;
    private final SshManagerProperties properties;

    public void validate(SshConnectionDto dto) {

        if (dto == null) {
            throw new IllegalArgumentException(
                    "SSH configuration is required"
            );
        }

        var violations = validator.validate(dto);

        if (!violations.isEmpty()) {
            throw new ConstraintViolationException(violations);
        }

        validateAuthentication(dto);
        validateHostKey(dto);
        validateRetry(dto);
        validateLimits(dto);
    }

    private void validateAuthentication(SshConnectionDto dto) {

        switch (dto.getAuthType()) {

            case NONE -> {
            }

            case PASSWORD, KEYBOARD_INTERACTIVE ->
                    requireText(dto.getPassword(),
                            "SSH password is required");

            case PUBLIC_KEY -> {

                if (!StringUtils.hasText(dto.getPrivateKeyPath())
                        && !StringUtils.hasText(dto.getPrivateKeyContent())) {

                    throw new IllegalArgumentException(
                            "Private key path or content is required"
                    );
                }
            }
        }
    }

    private void validateHostKey(SshConnectionDto dto) {

        switch (dto.getHostKeyVerification()) {

            case KNOWN_HOSTS -> {
            }

            case FINGERPRINT ->
                    requireText(dto.getHostKeyFingerprint(),
                            "Host key fingerprint is required");

            case INSECURE -> {

                if (!properties.isAllowInsecureHostKey()) {
                    throw new IllegalArgumentException(
                            "Insecure host verification is disabled"
                    );
                }
            }
        }
    }

    private void validateRetry(SshConnectionDto dto) {

        if (dto.getMaxRetryDelayMs()
                < dto.getInitialRetryDelayMs()) {

            throw new IllegalArgumentException(
                    "Maximum retry delay must not be less than initial delay"
            );
        }
    }

    private void validateLimits(SshConnectionDto dto) {

        if (dto.getCommandTimeoutMs()
                > properties.getCommand().getMaxTimeoutMs()) {

            throw new IllegalArgumentException(
                    "Command timeout exceeds maximum limit"
            );
        }

        if (dto.getMaxOutputBytes()
                > properties.getCommand().getMaxOutputBytes()) {

            throw new IllegalArgumentException(
                    "Output size exceeds maximum limit"
            );
        }
    }

    private void requireText(String value, String message) {

        if (!StringUtils.hasText(value)) {
            throw new IllegalArgumentException(message);
        }
    }
}