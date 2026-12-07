package com.kamalkavin96.backend.aws.services.account;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Objects;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.aws.dto.request.account.AwsAccountRequest;
import com.kamalkavin96.backend.aws.dto.response.account.AwsIdentityResponse;
import com.kamalkavin96.backend.aws.entity.account.AwsAccountEntity;
import com.kamalkavin96.backend.aws.repository.account.AwsAccountRepository;
import com.kamalkavin96.backend.aws.repository.dynamodb.AwsDynamoDbTableRepository;
import com.kamalkavin96.backend.aws.security.AwsEncryptionService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AwsAccountPersistenceService {

    private final AwsAccountRepository repository;

    private final AwsEncryptionService encryptionService;
    private final AwsDynamoDbTableRepository dynamoDbTableRepository;

    @Transactional
    public AwsAccountEntity register(
            AwsAccountRequest request,
            AwsIdentityResponse identity) {

        if (repository.existsByAccountNumber(
                identity.accountNumber())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "AWS account is already registered");
        }

        var account = new AwsAccountEntity();

        account.setAccountNumber(identity.accountNumber());

        account.setCreatedAt(now());

        applyCredentials(account, request);

        applyIdentity(account, identity);

        return repository.saveAndFlush(account);
    }

    @Transactional
    public AwsAccountEntity update(
            Long id,
            Long expectedVersion,
            AwsAccountRequest request,
            AwsIdentityResponse identity) {

        var account = lockAccount(id);

        validateVersion(account, expectedVersion);

        validateIdentity(account, identity);

        applyCredentials(account, request);

        applyIdentity(account, identity);

        return repository.saveAndFlush(account);
    }

    @Transactional
    public AwsAccountEntity synchronize(
            Long id,
            Long expectedVersion,
            AwsIdentityResponse identity) {

        var account = lockAccount(id);

        validateVersion(account, expectedVersion);

        validateIdentity(account, identity);

        applyIdentity(account, identity);

        return repository.saveAndFlush(account);
    }

    @Transactional
    public void markUnverified(
            Long id,
            Long expectedVersion) {

        repository.findByIdForUpdate(id)
                .filter(account -> Objects.equals(
                        account.getVersion(),
                        expectedVersion))
                .ifPresent(account -> {

                    account.setCredentialsVerified(false);

                    account.setUpdatedAt(now());

                    repository.save(account);
                });
    }

    @Transactional
    public void delete(Long id) {

        AwsAccountEntity account = repository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "AWS account not found"));

        dynamoDbTableRepository.deleteByAccountId(id);

        repository.delete(account);
    }

    private void applyCredentials(
            AwsAccountEntity account,
            AwsAccountRequest request) {

        account.setAccountName(
                request.accountName().trim());

        account.setAuthenticationType(
                request.authenticationType());

        account.setDefaultRegion(
                request.defaultRegion().trim());

        account.setEncryptedAccessKeyId(
                encryptionService.encrypt(request.accessKeyId()));

        account.setEncryptedSecretAccessKey(
                encryptionService.encrypt(request.secretAccessKey()));

        account.setEncryptedSessionToken(
                encryptionService.encrypt(request.sessionToken()));

        account.setRoleArn(request.roleArn());

        account.setEncryptedExternalId(
                encryptionService.encrypt(request.externalId()));

        account.setCredentialExpiresAt(
                request.credentialExpiresAt());
    }

    private void applyIdentity(
            AwsAccountEntity account,
            AwsIdentityResponse identity) {

        account.setPrincipalArn(identity.arn());

        account.setPrincipalId(identity.userId());

        account.setCredentialsVerified(true);

        account.setVerifiedAt(now());

        account.setSyncedAt(now());

        account.setUpdatedAt(now());
    }

    private AwsAccountEntity lockAccount(Long id) {

        return repository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "AWS account not found"));
    }

    private void validateVersion(
            AwsAccountEntity account,
            Long expectedVersion) {

        if (!Objects.equals(
                account.getVersion(),
                expectedVersion)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "AWS account changed. Please retry.");
        }
    }

    private void validateIdentity(
            AwsAccountEntity account,
            AwsIdentityResponse identity) {

        if (!Objects.equals(
                account.getAccountNumber(),
                identity.accountNumber())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Credentials belong to a different AWS account");
        }
    }

    private OffsetDateTime now() {

        return OffsetDateTime.now(ZoneOffset.UTC);
    }
}