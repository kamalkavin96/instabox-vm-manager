package com.kamalkavin96.backend.aws.security;

import java.time.OffsetDateTime;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.aws.dto.request.account.AwsAccountRequest;
import com.kamalkavin96.backend.aws.entity.account.AwsAccountEntity;
import com.kamalkavin96.backend.aws.properties.AwsApiProperties;

import lombok.RequiredArgsConstructor;

import software.amazon.awssdk.auth.credentials.*;
import software.amazon.awssdk.http.urlconnection.UrlConnectionHttpClient;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.sts.StsClient;
import software.amazon.awssdk.services.sts.auth.StsAssumeRoleCredentialsProvider;
import software.amazon.awssdk.services.sts.model.AssumeRoleRequest;

@Service
@RequiredArgsConstructor
public class AwsAuthenticationService {

    private final AwsEncryptionService encryptionService;

    private final AwsApiProperties properties;

    public CredentialContext createContext(
            AwsAccountEntity account) {

        return createContext(
            new AwsAccountRequest(
                account.getAccountName(),
                account.getAuthenticationType(),
                account.getDefaultRegion(),
                encryptionService.decrypt(
                    account.getEncryptedAccessKeyId()
                ),
                encryptionService.decrypt(
                    account.getEncryptedSecretAccessKey()
                ),
                encryptionService.decrypt(
                    account.getEncryptedSessionToken()
                ),
                account.getRoleArn(),
                encryptionService.decrypt(
                    account.getEncryptedExternalId()
                ),
                account.getCredentialExpiresAt()
            )
        );
    }

    public CredentialContext createContext(
            AwsAccountRequest request) {

        validate(request);

        return switch (request.authenticationType()) {

            case ACCESS_KEY -> new CredentialContext(
                StaticCredentialsProvider.create(
                    AwsBasicCredentials.create(
                        request.accessKeyId(),
                        request.secretAccessKey()
                    )
                ),
                null,
                null
            );

            case TEMPORARY_CREDENTIALS -> new CredentialContext(
                StaticCredentialsProvider.create(
                    AwsSessionCredentials.create(
                        request.accessKeyId(),
                        request.secretAccessKey(),
                        request.sessionToken()
                    )
                ),
                null,
                null
            );

            case DEFAULT_CREDENTIALS -> {

                var provider = DefaultCredentialsProvider.builder()
                    .build();

                yield new CredentialContext(
                    provider,
                    null,
                    null
                );
            }

            case ASSUME_ROLE -> createAssumeRoleContext(request);
        };
    }

    private CredentialContext createAssumeRoleContext(
            AwsAccountRequest request) {

        AwsCredentialsProvider sourceProvider;

        if (hasText(request.accessKeyId())) {

            if (hasText(request.sessionToken())) {

                sourceProvider = StaticCredentialsProvider.create(
                    AwsSessionCredentials.create(
                        request.accessKeyId(),
                        request.secretAccessKey(),
                        request.sessionToken()
                    )
                );

            } else {

                sourceProvider = StaticCredentialsProvider.create(
                    AwsBasicCredentials.create(
                        request.accessKeyId(),
                        request.secretAccessKey()
                    )
                );
            }

        } else {

            sourceProvider = DefaultCredentialsProvider.builder()
                .build();
        }

        StsClient stsClient = null;

        try {

            stsClient = StsClient.builder()
                .region(Region.of(request.defaultRegion()))
                .credentialsProvider(sourceProvider)
                .httpClientBuilder(
                    UrlConnectionHttpClient.builder()
                        .connectionTimeout(
                            properties.getConnectTimeout()
                        )
                        .socketTimeout(
                            properties.getReadTimeout()
                        )
                )
                .build();

            var assumeRoleRequest = AssumeRoleRequest.builder()
                .roleArn(request.roleArn())
                .roleSessionName("cloud-manager")
                .durationSeconds(3600);

            if (hasText(request.externalId())) {

                assumeRoleRequest.externalId(
                    request.externalId()
                );
            }

            var provider =
                StsAssumeRoleCredentialsProvider.builder()
                    .stsClient(stsClient)
                    .refreshRequest(assumeRoleRequest.build())
                    .build();

            return new CredentialContext(
                provider,
                stsClient,
                sourceProvider
            );

        } catch (RuntimeException exception) {

            closeResource(stsClient);
            closeResource(sourceProvider);

            throw exception;
        }
    }

    private void validate(AwsAccountRequest request) {

        if (request.authenticationType() == null) {
            badRequest("Authentication type is required");
        }

        if (!hasText(request.defaultRegion())) {
            badRequest("AWS region is required");
        }

        if (request.credentialExpiresAt() != null
                && request.credentialExpiresAt()
                    .isBefore(OffsetDateTime.now())) {

            badRequest("AWS credentials have expired");
        }

        switch (request.authenticationType()) {

            case ACCESS_KEY -> {

                requireKeys(request);

                if (hasText(request.sessionToken())) {
                    badRequest(
                        "Use TEMPORARY_CREDENTIALS for session tokens"
                    );
                }
            }

            case TEMPORARY_CREDENTIALS -> {

                requireKeys(request);

                if (!hasText(request.sessionToken())) {
                    badRequest("Session token is required");
                }
            }

            case ASSUME_ROLE -> {

                if (!hasText(request.roleArn())) {
                    badRequest("Role ARN is required");
                }

                if (hasText(request.accessKeyId())
                        || hasText(request.secretAccessKey())
                        || hasText(request.sessionToken())) {

                    requireKeys(request);
                }
            }

            case DEFAULT_CREDENTIALS -> {

                if (hasText(request.accessKeyId())
                        || hasText(request.secretAccessKey())
                        || hasText(request.sessionToken())) {

                    badRequest(
                        "Explicit keys are not allowed for default credentials"
                    );
                }
            }
        }
    }

    private void requireKeys(AwsAccountRequest request) {

        if (!hasText(request.accessKeyId())
                || !hasText(request.secretAccessKey())) {

            badRequest(
                "Access key ID and secret access key are required"
            );
        }
    }

    private boolean hasText(String value) {

        return value != null && !value.isBlank();
    }

    private void badRequest(String message) {

        throw new ResponseStatusException(
            HttpStatus.BAD_REQUEST,
            message
        );
    }

    private static void closeResource(Object resource) {

        if (resource instanceof AutoCloseable closeable) {

            try {
                closeable.close();
            } catch (Exception ignored) {
                // Resource cleanup
            }
        }
    }

    public record CredentialContext(

        AwsCredentialsProvider provider,

        StsClient sourceStsClient,

        AwsCredentialsProvider sourceProvider

    ) implements AutoCloseable {

        @Override
        public void close() {

            closeResource(provider);
            closeResource(sourceStsClient);
            closeResource(sourceProvider);
        }
    }
}