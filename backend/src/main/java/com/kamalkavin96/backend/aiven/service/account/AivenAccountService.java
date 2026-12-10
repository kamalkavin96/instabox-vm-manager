package com.kamalkavin96.backend.aiven.service.account;

import com.kamalkavin96.backend.aiven.client.account.AivenAccountApiClient;

import com.kamalkavin96.backend.aiven.dto.api.account.request.AivenAccountRequest;
import com.kamalkavin96.backend.aiven.dto.api.account.response.AivenAccountDetailsResponse;
import com.kamalkavin96.backend.aiven.dto.api.account.response.AivenAccountAccessResponse;

import com.kamalkavin96.backend.aiven.dto.client.account.response.AivenAccountListResponse;
import com.kamalkavin96.backend.aiven.dto.client.account.response.AivenAccountResponse;

import com.kamalkavin96.backend.aiven.dto.common.AivenMessageResponse;

import com.kamalkavin96.backend.aiven.entity.account.AivenAccountEntity;
import com.kamalkavin96.backend.aiven.entity.credential.AivenCredentialEntity;

import com.kamalkavin96.backend.aiven.service.credential.AivenCredentialService;
import com.kamalkavin96.backend.aiven.service.credential.AivenCredentialPersistenceService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.function.Supplier;

@Slf4j
@Service
@RequiredArgsConstructor
public class AivenAccountService {

        private final AivenAccountApiClient accountApiClient;

        private final AivenAccountPersistenceService accountPersistenceService;

        private final AivenCredentialService credentialService;

        private final AivenCredentialPersistenceService credentialPersistenceService;

        public List<AivenAccountDetailsResponse> getAllAccounts() {

                return accountPersistenceService.findAll()
                                .stream()
                                .map(AivenAccountDetailsResponse::from)
                                .toList();
        }

        public List<AivenAccountDetailsResponse> getAccounts(
                        Long credentialId) {

                return syncAccounts(credentialId);
        }

        public AivenAccountDetailsResponse getAccount(
                        Long credentialId,
                        String accountId) {

                AivenCredentialEntity credential = credentialPersistenceService.findById(credentialId);

                String apiToken = credentialService.getApiToken(credential);

                AivenAccountResponse response = accountApiClient.getAccount(
                                apiToken,
                                accountId);

                return saveAccount(credential, response);
        }

        public AivenAccountDetailsResponse createAccount(
                        Long credentialId,
                        AivenAccountRequest request) {

                AivenCredentialEntity credential = credentialPersistenceService.findById(credentialId);

                String apiToken = credentialService.getApiToken(credential);

                log.info(
                                "Creating Aiven account using credential {}",
                                credentialId);

                AivenAccountResponse response = accountApiClient.createAccount(
                                apiToken,
                                request.toCreateRequest());

                return saveAccount(credential, response);
        }

        public AivenAccountDetailsResponse updateAccount(
                        Long credentialId,
                        String accountId,
                        AivenAccountRequest request) {

                if (request.parentAccountId() != null) {

                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "Parent account cannot be updated");
                }

                AivenCredentialEntity credential = credentialPersistenceService.findById(credentialId);

                String apiToken = credentialService.getApiToken(credential);

                log.info(
                                "Updating Aiven account {}",
                                accountId);

                AivenAccountResponse response = accountApiClient.updateAccount(
                                apiToken,
                                accountId,
                                request.toUpdateRequest());

                return saveAccount(credential, response);
        }

        public AivenMessageResponse deleteAccount(
                        Long credentialId,
                        String accountId) {

                AivenCredentialEntity credential = credentialPersistenceService.findById(credentialId);

                String apiToken = credentialService.getApiToken(credential);

                log.info(
                                "Deleting Aiven account {}",
                                accountId);

                AivenMessageResponse response = accountApiClient.deleteAccount(
                                apiToken,
                                accountId);

                executePersistence(() -> {

                        accountPersistenceService.deleteAccount(
                                        credentialId,
                                        credential.getVersion(),
                                        accountId);

                        return null;
                });

                return response;
        }

        public List<AivenAccountDetailsResponse> syncAccounts(
                        Long credentialId) {

                AivenCredentialEntity credential = credentialPersistenceService.findById(credentialId);

                String apiToken = credentialService.getApiToken(credential);

                AivenAccountListResponse response = accountApiClient.getAccounts(apiToken);

                List<AivenAccountEntity> accounts = executePersistence(() -> accountPersistenceService.syncAccounts(
                                credentialId,
                                credential.getVersion(),
                                response.accounts()));

                log.info(
                                "Successfully synchronized {} Aiven accounts for credential {}",
                                accounts.size(),
                                credentialId);

                return accounts.stream()
                                .map(AivenAccountDetailsResponse::from)
                                .toList();
        }

        private AivenAccountDetailsResponse saveAccount(
                        AivenCredentialEntity credential,
                        AivenAccountResponse response) {

                AivenAccountEntity account = executePersistence(() -> accountPersistenceService.saveAccount(
                                credential.getId(),
                                credential.getVersion(),
                                response.account()));

                return AivenAccountDetailsResponse.from(account);
        }

        private <T> T executePersistence(Supplier<T> operation) {

                try {

                        return operation.get();

                } catch (OptimisticLockingFailureException | DataIntegrityViolationException exception) {

                        throw new ResponseStatusException(
                                        HttpStatus.CONFLICT,
                                        "Account data changed concurrently or conflicts with existing data. Refresh and synchronize before retrying.");
                }
        }

        public List<AivenAccountAccessResponse> getAccountAccessDetails(
                        String accountId) {

                return accountPersistenceService.getAccountAccessDetails(accountId);
        }
}