package com.kamalkavin96.backend.aiven.service.kafka;

import com.kamalkavin96.backend.aiven.client.kafka.AivenKafkaUserApiClient;

import com.kamalkavin96.backend.aiven.dto.api.kafka.response.AivenKafkaUserResponse;

import com.kamalkavin96.backend.aiven.dto.client.kafka.request.AivenKafkaUserCreateRequest;
import com.kamalkavin96.backend.aiven.dto.client.kafka.response.AivenKafkaUserDto;

import com.kamalkavin96.backend.aiven.dto.common.AivenMessageResponse;

import com.kamalkavin96.backend.aiven.service.credential.AivenCredentialService;
import com.kamalkavin96.backend.aiven.service.credential.AivenCredentialPersistenceService;
import com.kamalkavin96.backend.aiven.service.service.AivenServicePersistenceService;

import jakarta.validation.Validator;

import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Value;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class AivenKafkaUserService {

    private final AivenKafkaUserApiClient userApiClient;

    private final AivenKafkaUserPersistenceService persistenceService;

    private final AivenServicePersistenceService servicePersistenceService;

    private final AivenCredentialService credentialService;

    private final AivenCredentialPersistenceService credentialPersistenceService;

    private final Validator validator;

    @Value("${aiven.kafka.users.mutations-enabled:false}")
    private boolean mutationsEnabled;

    @Value("${aiven.kafka.users.live-details-enabled:false}")
    private boolean liveDetailsEnabled;

    private static final Set<String> PROTECTED_USERS = Set.of(
            "avnadmin",
            "admin",
            "aiven");

    /**
     * Retrieve local Kafka users.
     */
    public List<AivenKafkaUserResponse> getUsers(
            Long serviceId,
            boolean includeMissing) {

        return persistenceService.findUsers(
                serviceId,
                includeMissing);
    }

    /**
     * Retrieve individual local user.
     */
    public AivenKafkaUserResponse getLocalUser(
            Long serviceId,
            String username) {

        validateUsername(username);

        return persistenceService.findUser(
                serviceId,
                username);
    }

    /**
     * Synchronize Kafka users from Aiven.
     */
    public List<AivenKafkaUserResponse> syncUsers(
            Long credentialId,
            Long serviceId) {

        OperationContext context = prepareOperation(
                credentialId,
                serviceId);

        var users = userApiClient.getUsers(

                context.apiToken(),

                context.projectId(),

                context.serviceName());

        try {

            return persistenceService.syncUsers(

                    credentialId,

                    context.credentialVersion(),

                    serviceId,

                    users);

        } catch (OptimisticLockingFailureException
                | DataIntegrityViolationException exception) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Concurrent Kafka user synchronization detected");
        }
    }

    /**
     * Retrieve live user metadata.
     */
    public AivenKafkaUserDto getUser(
            Long credentialId,
            Long serviceId,
            String username) {

        if (!liveDetailsEnabled) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Live Kafka user details are disabled");
        }

        validateUsername(username);

        OperationContext context = prepareOperation(
                credentialId,
                serviceId);

        return userApiClient.getUser(

                context.apiToken(),

                context.projectId(),

                context.serviceName(),

                username);
    }

    /**
     * Create Kafka service user.
     */
    public AivenKafkaUserDto createUser(
            Long credentialId,
            Long serviceId,
            AivenKafkaUserCreateRequest request) {

        requireMutationsEnabled();

        if (request == null
                || !validator.validate(request).isEmpty()) {

            throw badRequest(
                    "Invalid Kafka user creation request");
        }

        validateMutableUsername(request.username());

        OperationContext context = prepareOperation(
                credentialId,
                serviceId);

        return userApiClient.createUser(

                context.apiToken(),

                context.projectId(),

                context.serviceName(),

                request);
    }

    /**
     * Delete Kafka service user.
     */
    public AivenMessageResponse deleteUser(
            Long credentialId,
            Long serviceId,
            String username,
            String confirmation) {

        requireMutationsEnabled();

        validateMutableUsername(username);

        if (!username.equals(confirmation)) {

            throw badRequest(
                    "Confirmation must match the username");
        }

        OperationContext context = prepareOperation(
                credentialId,
                serviceId);

        AivenKafkaUserDto current = userApiClient.getUser(

                context.apiToken(),

                context.projectId(),

                context.serviceName(),

                username);

        if (!"normal".equalsIgnoreCase(current.type())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only confirmed normal Kafka users can be deleted");
        }

        AivenMessageResponse response = userApiClient.deleteUser(

                context.apiToken(),

                context.projectId(),

                context.serviceName(),

                username);

        try {

            persistenceService.markUserDeleted(

                    credentialId,

                    context.credentialVersion(),

                    serviceId,

                    username);

        } catch (OptimisticLockingFailureException
                | DataIntegrityViolationException
                | ResponseStatusException exception) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Remote deletion succeeded but local inventory update failed. Synchronize and verify the user state.");
        }

        return response;
    }

    private OperationContext prepareOperation(
            Long credentialId,
            Long serviceId) {

        var service = servicePersistenceService.findById(
                serviceId);

        if (!"kafka".equals(service.getServiceType())) {

            throw badRequest(
                    "The selected service is not Kafka");
        }

        var credential = credentialPersistenceService.findById(
                credentialId);

        return new OperationContext(

                credentialService.getApiToken(credential),

                credential.getVersion(),

                service.getProject().getProjectId(),

                service.getServiceName());
    }

    private void validateUsername(String username) {

        if (username == null
                || username.isBlank()
                || username.length() > 64
                || username.chars().anyMatch(
                        Character::isISOControl)) {

            throw badRequest("Invalid Kafka username");
        }
    }

    private void validateMutableUsername(String username) {

        validateUsername(username);

        // Restricted application naming policy.
        if (!username.matches("[A-Za-z0-9_-]+")) {

            throw badRequest(
                    "Username must contain only letters, numbers, underscores or hyphens");
        }

        if (PROTECTED_USERS.stream()
                .anyMatch(name -> name.equalsIgnoreCase(username))) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Protected Kafka user cannot be modified");
        }
    }

    private void requireMutationsEnabled() {

        if (!mutationsEnabled) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Kafka user mutations are disabled");
        }
    }

    private ResponseStatusException badRequest(
            String message) {

        return new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                message);
    }

    private record OperationContext(

            String apiToken,

            Long credentialVersion,

            String projectId,

            String serviceName

    ) {

        @Override
        public String toString() {

            return "OperationContext[REDACTED]";
        }
    }
}